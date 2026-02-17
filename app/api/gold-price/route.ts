// app/api/gold-price/route.ts
import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { GoldPrice, GoldPriceData } from "@/types/gold";

const uri = process.env.MONGODB_URI!;

let cachedClient: MongoClient | null = null;
async function getMongoClient() {
  if (cachedClient) return cachedClient;
  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;
  return client;
}

const defaultPrices: GoldPrice[] = [
  { id: 1, name: "SJC 9999", buy: 82500000, sell: 83500000 },
  { id: 2, name: "SJC 980", buy: 80200000, sell: 82200000 },
  { id: 3, name: "PNJ 9999", buy: 82400000, sell: 83400000 },
];

// GET: Lấy dữ liệu theo tenantId
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');

    if (!tenantId) {
      return NextResponse.json(
        { error: "TenantId is required" },
        { status: 400 }
      );
    }

    const client = await getMongoClient();
    const db = client.db(tenantId); // Mỗi tenant có 1 database riêng
    const collection = db.collection<GoldPrice>("prices");

    let pricesWithId = await collection.find({}).toArray();

    if (pricesWithId.length === 0) {
      await collection.insertMany(defaultPrices);
      pricesWithId = await collection.find({}).toArray();
    }

    const prices: GoldPrice[] = pricesWithId.map(({ _id, ...rest }) => rest);

    const response: GoldPriceData = {
      data: prices,
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("GET Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch gold prices" },
      { status: 500 }
    );
  }
}

// PUT: Cập nhật dữ liệu (chỉ admin của tenant đó)
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user?.tenantId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    if (!body.data || !Array.isArray(body.data)) {
      return NextResponse.json(
        { error: "Invalid data format" },
        { status: 400 }
      );
    }

    const client = await getMongoClient();
    const db = client.db(session.user.tenantId);
    const collection = db.collection<GoldPrice>("prices");

    await collection.deleteMany({});
    await collection.insertMany(body.data);

    const response: GoldPriceData = {
      data: body.data,
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error("PUT Error:", error);
    return NextResponse.json(
      { error: "Failed to update gold prices" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";


