// lib/auth.ts
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
import type { User } from "@/types/auth";

declare module 'next-auth' {
  interface User {
    tenantId: string;
    role: string;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      tenantId: string;
      role: string;
    };
  }
}

interface JWT {
  id: string;
  tenantId: string;
  role: string;
}

const uri = process.env.MONGODB_URI!;

let cachedClient: MongoClient | null = null;
async function getMongoClient() {
  if (cachedClient) return cachedClient;
  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;
  return client;
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            throw new Error("Email và mật khẩu là bắt buộc");
          }

          const client = await getMongoClient();
          const db = client.db("gold_system_main"); // Main DB chứa users
          const usersCollection = db.collection<User>("users");

          const user = await usersCollection.findOne({
            email: credentials.email,
          });

          if (!user || !user.password) {
            throw new Error("Email hoặc mật khẩu không đúng");
          }

          const isValid = await bcrypt.compare(credentials.password, user.password);

          if (!isValid) {
            throw new Error("Email hoặc mật khẩu không đúng");
          }

          return {
            id: user._id!.toString(),
            email: user.email,
            name: user.name,
            tenantId: user.tenantId,
            role: user.role,
          };
        } catch (error) {
          console.error("Authorization error:", error);
          throw error instanceof Error ? error : new Error("Authentication failed");
        }
      },
    }),
  ],
  
  callbacks: {
    async signIn({ user, account }) {
      try {
        if (account?.provider === "google") {
          const client = await getMongoClient();
          const db = client.db("gold_system_main");
          const usersCollection = db.collection<User>("users");

          let existingUser = await usersCollection.findOne({
            email: user.email!,
          });

          if (!existingUser) {
            // Check if tenant creation is enabled (configurable)
            const enableAutoTenant = process.env.ENABLE_AUTO_TENANT_FOR_GOOGLE !== 'false'; // default true

            if (enableAutoTenant) {
              // Tạo tenant mới cho user đăng ký qua Google
              const tenantId = `tenant_${Date.now()}`;

              const newUser: User = {
                email: user.email!,
                name: user.name || "Unknown",
                tenantId,
                role: "admin",
                createdAt: new Date(),
                emailVerified: new Date(),
              };

              await usersCollection.insertOne(newUser);

              // Tạo tenant
              const tenantsCollection = db.collection("tenants");
              await tenantsCollection.insertOne({
                tenantId,
                shopName: `Cửa hàng của ${user.name}`,
                shopAddress: "Chưa cập nhật",
                shopHotline: "Chưa cập nhật",
                ownerId: newUser.email,
                createdAt: new Date(),
                isActive: true,
              });

              existingUser = await usersCollection.findOne({ email: user.email! });

              // Log audit event
              console.log(`[AUDIT] New Google user registered: ${user.email}, tenant: ${tenantId}`);
            } else {
              console.error(`[AUDIT] Google sign-in blocked for ${user.email}: auto tenant creation disabled`);
              return false; // Deny sign-in if no tenant exists and auto-create disabled
            }
          } else {
            // Log audit event
            console.log(`[AUDIT] Google user signed in: ${user.email}`);
          }

          // Gắn tenantId vào user object
          user.tenantId = existingUser!.tenantId;
          user.role = existingUser!.role;
        }
        return true;
      } catch (error) {
        console.error("Sign-in callback error:", error);
        return false;
      }
    },

    async jwt({ token, user }) {
      if (user) {
        token.tenantId = user.tenantId;
        token.role = user.role;
        token.id = user.id;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.tenantId = token.tenantId as string;
        session.user.role = token.role as string;
        session.user.id = token.id as string;
      }
      return session;
    },
  },

  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },

  session: {
    strategy: "jwt",
    maxAge: 100 * 365 * 24 * 60 * 60, 
  },

  secret: process.env.NEXTAUTH_SECRET,
};