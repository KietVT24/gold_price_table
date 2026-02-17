// app/api/shop-settings/route.ts
import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { ShopSettings } from "@/types/gold";

const uri = process.env.MONGODB_URI!;

let cachedClient: MongoClient | null = null;
async function getMongoClient() {
  if (cachedClient) return cachedClient;
  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;
  return client;
}

const defaultSettings: ShopSettings = {
  shopName: "Hiệu vàng",
  shopAddress: "Chưa cập nhật",
  shopHotline: "Chưa cập nhật",
  shopNameFontSize: 48,
  shopAddressFontSize: 16,
  shopHotlineFontSize: 16,
};

// GET: Lấy cấu hình theo tenantId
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
    const db = client.db(tenantId);
    const collection = db.collection<ShopSettings>("shop_settings");

    let settings = await collection.findOne({});

    if (!settings) {
      await collection.insertOne(defaultSettings);
      settings = await collection.findOne({});
    }

    const { _id, ...rest } = settings || defaultSettings;

    return NextResponse.json(rest);
  } catch (error) {
    console.error("GET Settings Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch shop settings" },
      { status: 500 }
    );
  }
}

// PUT: Cập nhật cấu hình (chỉ admin)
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
    
    if (!body) {
      return NextResponse.json(
        { error: "Invalid data format" },
        { status: 400 }
      );
    }

    const client = await getMongoClient();
    const db = client.db(session.user.tenantId);
    const collection = db.collection<ShopSettings>("shop_settings");

    await collection.updateOne({}, { $set: body }, { upsert: true });

    return NextResponse.json({ success: true, data: body });
  } catch (error) {
    console.error("PUT Settings Error:", error);
    return NextResponse.json(
      { error: "Failed to update shop settings" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";