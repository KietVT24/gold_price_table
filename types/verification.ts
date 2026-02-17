// types/verification.ts
import { ObjectId } from 'mongodb';

export interface VerificationCode {
  _id?: ObjectId;
  email: string;
  code: string;
  type: 'registration' | 'password_reset';
  expiresAt: Date;
  createdAt: Date;
  used: boolean;
}

export interface PendingRegistration {
  _id?: ObjectId;
  email: string;
  name: string;
  password: string; // hashed
  shopName: string;
  createdAt: Date;
  expiresAt: Date;
}
