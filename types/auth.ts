// types/auth.ts
export interface User {
  _id?: string;
  email: string;
  name: string;
  password?: string; // Hashed password (nếu dùng credentials)
  tenantId: string; // Link tới tenant
  role: 'admin' | 'viewer';
  createdAt: Date;
  emailVerified?: Date;
}

export interface Tenant {
  _id?: string;
  tenantId: string; // Unique ID: "tenant_001", "tenant_002"
  shopName: string;
  shopAddress: string;
  shopHotline: string;
  ownerId: string; // User ID của chủ cửa hàng
  createdAt: Date;
  isActive: boolean;
}

