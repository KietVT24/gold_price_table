// app/api/auth/register/route.ts
import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
import type { PendingRegistration } from "@/types/verification";
import { sendVerificationCode } from "@/lib/mail";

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
    const { name, email, password, shopName } = body;

    if (!name || !email || !password || !shopName) {
      return NextResponse.json(
        { error: "Vui lòng điền đầy đủ thông tin" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu phải có ít nhất 6 ký tự" },
        { status: 400 }
      );
    }

    const client = await getMongoClient();
    const db = client.db("gold_system_main");
    const usersCollection = db.collection("users");

    // Check if email already exists
    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: "Email đã được sử dụng" },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Store pending registration
    const pendingCollection = db.collection<PendingRegistration>("pending_registrations");
    
    // Delete any existing pending registration for this email
    await pendingCollection.deleteMany({ email });

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    const pendingReg: PendingRegistration = {
      email,
      name,
      password: hashedPassword,
      shopName,
      createdAt: new Date(),
      expiresAt,
    };

    await pendingCollection.insertOne(pendingReg);

    // Generate and send verification code
    const code = generateCode();
    const codeExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const codesCollection = db.collection("verification_codes");
    
    // Delete any existing codes for this email
    await codesCollection.deleteMany({ email, type: 'registration' });

    await codesCollection.insertOne({
      email,
      code,
      type: 'registration',
      expiresAt: codeExpiresAt,
      createdAt: new Date(),
      used: false,
    });

    // Send verification email
    try {
      await sendVerificationCode({ to: email, code, type: 'registration' });
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
      return NextResponse.json(
        { error: "Không thể gửi email xác thực. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mã xác thực đã được gửi đến email của bạn",
      email, // Return email for verification page
    });
  } catch (error) {
    console.error("Register Error:", error);
    return NextResponse.json(
      { error: "Đã có lỗi xảy ra" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
