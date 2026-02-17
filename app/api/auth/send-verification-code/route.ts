// app/api/auth/send-verification-code/route.ts
import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { sendVerificationCode } from "@/lib/mail";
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

function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, type } = body;

    if (!email || !type) {
      return NextResponse.json(
        { error: "Email và loại xác thực là bắt buộc" },
        { status: 400 }
      );
    }

    if (type !== 'registration' && type !== 'password_reset') {
      return NextResponse.json(
        { error: "Loại xác thực không hợp lệ" },
        { status: 400 }
      );
    }

    // For password reset, check if user exists
    if (type === 'password_reset') {
      const client = await getMongoClient();
      const db = client.db("gold_system_main");
      const usersCollection = db.collection("users");
      
      const user = await usersCollection.findOne({ email });
      if (!user) {
        return NextResponse.json(
          { error: "Email không tồn tại trong hệ thống" },
          { status: 404 }
        );
      }
    }

    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const client = await getMongoClient();
    const db = client.db("gold_system_main");
    const codesCollection = db.collection<VerificationCode>("verification_codes");

    // Delete any existing unused codes for this email and type
    await codesCollection.deleteMany({ email, type, used: false });

    // Insert new code
    const verificationCode: VerificationCode = {
      email,
      code,
      type,
      expiresAt,
      createdAt: new Date(),
      used: false,
    };

    await codesCollection.insertOne(verificationCode);

    // Send email
    // Send email in background (Fire-and-Forget)
    sendVerificationCode({ to: email, code, type }).catch(emailError => {
      console.error("Failed to send verification email (background):", emailError);
    });

    return NextResponse.json({
      success: true,
      message: "Mã xác thực đã được gửi đến email của bạn",
    });
  } catch (error) {
    console.error("Send verification code error:", error);
    return NextResponse.json(
      { error: "Đã có lỗi xảy ra" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
