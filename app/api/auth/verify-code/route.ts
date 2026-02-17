// app/api/auth/verify-code/route.ts
import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import type { VerificationCode } from "@/types/verification";

const uri = process.env.MONGODB_URI!;

let cachedClient: MongoClient | null = null;
async function getMongoClient() {
  if (cachedClient) return cachedClient;
  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;
  return client;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, code, type } = body;

    if (!email || !code || !type) {
      return NextResponse.json(
        { error: "Email, mã xác thực và loại là bắt buộc" },
        { status: 400 }
      );
    }

    const client = await getMongoClient();
    const db = client.db("gold_system_main");
    const codesCollection = db.collection<VerificationCode>("verification_codes");

    // Find the code
    const verificationCode = await codesCollection.findOne({
      email,
      code,
      type,
      used: false,
    });

    if (!verificationCode) {
      return NextResponse.json(
        { error: "Mã xác thực không hợp lệ" },
        { status: 400 }
      );
    }

    // Check if expired
    if (new Date() > verificationCode.expiresAt) {
      return NextResponse.json(
        { error: "Mã xác thực đã hết hạn" },
        { status: 400 }
      );
    }

    // Mark as used
    await codesCollection.updateOne(
      { _id: verificationCode._id },
      { $set: { used: true } }
    );

    return NextResponse.json({
      success: true,
      message: "Xác thực thành công",
    });
  } catch (error) {
    console.error("Verify code error:", error);
    return NextResponse.json(
      { error: "Đã có lỗi xảy ra" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
