// app/api/auth/reset-password/route.ts
import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
import type { VerificationCode } from "@/types/verification";
import type { User } from "@/types/auth";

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
    const { email, code, newPassword } = body;

    if (!email || !code || !newPassword) {
      return NextResponse.json(
        { error: "Email, mã xác thực và mật khẩu mới là bắt buộc" },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu phải có ít nhất 6 ký tự" },
        { status: 400 }
      );
    }

    const client = await getMongoClient();
    const db = client.db("gold_system_main");
    const codesCollection = db.collection<VerificationCode>("verification_codes");
    const usersCollection = db.collection<User>("users");

    // Verify code
    const verificationCode = await codesCollection.findOne({
      email,
      code,
      type: 'password_reset',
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

    // Check if user exists
    const user = await usersCollection.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { error: "Người dùng không tồn tại" },
        { status: 404 }
      );
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await usersCollection.updateOne(
      { email },
      { $set: { password: hashedPassword } }
    );

    // Mark code as used
    await codesCollection.updateOne(
      { _id: verificationCode._id },
      { $set: { used: true } }
    );

    return NextResponse.json({
      success: true,
      message: "Mật khẩu đã được đặt lại thành công",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Đã có lỗi xảy ra" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
