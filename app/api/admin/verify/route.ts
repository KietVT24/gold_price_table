// app/api/admin/verify/route.ts
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '$2a$10$hashedDefaultPassword'; // Hash of a default password
const MAX_ATTEMPTS = 3;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// Simple in-memory rate limiting (in production, use Redis or similar)
const attempts = new Map<string, { count: number; resetTime: number }>();

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded ? forwarded.split(',')[0].trim() : 'unknown';
}

function sanitizeInput(input: string): string {
  // Basic sanitization: remove potential script tags and escape
  return input.replace(/[<>\"']/g, '').trim();
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIP(request);
    const now = Date.now();

    // Check rate limiting
    const userAttempts = attempts.get(ip);
    if (userAttempts && userAttempts.resetTime > now) {
      if (userAttempts.count >= MAX_ATTEMPTS) {
        return NextResponse.json(
          { error: 'Too many attempts. Try again later.' },
          { status: 429 }
        );
      }
    } else {
      attempts.set(ip, { count: 0, resetTime: now + WINDOW_MS });
    }

    const { password } = await request.json();
    const sanitizedPassword = sanitizeInput(password);

    if (!sanitizedPassword) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    // Verify password
    const isValid = await bcrypt.compare(sanitizedPassword, ADMIN_PASSWORD_HASH);

    if (!isValid) {
      // Increment attempts
      const current = attempts.get(ip)!;
      current.count++;
      attempts.set(ip, current);

      console.log(`[AUDIT] Failed admin login attempt from IP: ${ip}, attempts: ${current.count}`);

      return NextResponse.json(
        { error: `Incorrect password. ${MAX_ATTEMPTS - current.count} attempts remaining.` },
        { status: 401 }
      );
    }

    // Success: reset attempts
    attempts.delete(ip);
    console.log(`[AUDIT] Successful admin login from IP: ${ip}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin verification error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}