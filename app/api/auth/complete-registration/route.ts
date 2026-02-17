// app/api/auth/complete-registration/route.ts
import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import type { User, Tenant } from "@/types/auth";
import type { PendingRegistration, VerificationCode } from "@/types/verification";
import { sendRegistrationEmail } from "@/lib/mail";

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
    const { email, code } = body;

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email và mã xác thực là bắt buộc" },
        { status: 400 }
      );
    }

    const client = await getMongoClient();
    const db = client.db("gold_system_main");
    
    // Verify code
    const codesCollection = db.collection<VerificationCode>("verification_codes");
    const verificationCode = await codesCollection.findOne({
      email,
      code,
      type: 'registration',
      used: false,
    });

    if (!verificationCode) {
      return NextResponse.json(
        { error: "Mã xác thực không hợp lệ" },
        { status: 400 }
      );
    }

    if (new Date() > verificationCode.expiresAt) {
      return NextResponse.json(
        { error: "Mã xác thực đã hết hạn" },
        { status: 400 }
      );
    }

    // Get pending registration
    const pendingCollection = db.collection<PendingRegistration>("pending_registrations");
    const pendingReg = await pendingCollection.findOne({ email });

    if (!pendingReg) {
      return NextResponse.json(
        { error: "Không tìm thấy thông tin đăng ký" },
        { status: 404 }
      );
    }

    if (new Date() > pendingReg.expiresAt) {
      return NextResponse.json(
        { error: "Thông tin đăng ký đã hết hạn. Vui lòng đăng ký lại." },
        { status: 400 }
      );
    }

    // Create user account
    const usersCollection = db.collection<User>("users");
    
    // Double check email doesn't exist
    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: "Email đã được sử dụng" },
        { status: 400 }
      );
    }

    const tenantId = `tenant_${Date.now()}`;

    const newUser: User = {
      email: pendingReg.email,
      name: pendingReg.name,
      password: pendingReg.password, // Already hashed
      tenantId,
      role: "admin",
      createdAt: new Date(),
      emailVerified: new Date(),
    };

    await usersCollection.insertOne(newUser);

    // Create tenant
    const tenantsCollection = db.collection<Tenant>("tenants");
    const newTenant: Tenant = {
      tenantId,
      shopName: pendingReg.shopName,
      shopAddress: "Chưa cập nhật",
      shopHotline: "Chưa cập nhật",
      ownerId: email,
      createdAt: new Date(),
      isActive: true,
    };

    await tenantsCollection.insertOne(newTenant);

    // Create tenant database with default data
    const tenantDb = client.db(tenantId);
    
    const pricesCollection = tenantDb.collection("prices");
    await pricesCollection.insertMany([
      { id: 1, name: "SJC 9999", buy: 82500000, sell: 83500000 },
      { id: 2, name: "SJC 980", buy: 80200000, sell: 82200000 },
      { id: 3, name: "PNJ 9999", buy: 82400000, sell: 83400000 },
    ]);

    const settingsCollection = tenantDb.collection("shop_settings");
    await settingsCollection.insertOne({
      shopName: pendingReg.shopName,
      shopAddress: "Chưa cập nhật",
      shopHotline: "Chưa cập nhật",
      shopNameFontSize: 48,
      shopAddressFontSize: 16,
      shopHotlineFontSize: 16,
    });

    // Mark code as used
    await codesCollection.updateOne(
      { _id: verificationCode._id },
      { $set: { used: true } }
    );

    // Delete pending registration
    await pendingCollection.deleteOne({ email });

    // Send welcome email
    // Send welcome email in background (Fire-and-Forget)
    sendRegistrationEmail({ 
      to: email, 
      name: pendingReg.name, 
      shopName: pendingReg.shopName 
    }).catch(emailError => {
      console.error("Failed to send welcome email (background):", emailError);
    });

    return NextResponse.json({
      success: true,
      message: "Đăng ký thành công! Vui lòng đăng nhập.",
    });
  } catch (error) {
    console.error("Complete registration error:", error);
    return NextResponse.json(
      { error: "Đã có lỗi xảy ra" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
