import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  verifyPassword,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from '@/lib/auth/server';
import type { User, Role } from '@/lib/auth/types';
import { logger } from '@/lib/logger';

// Проверяет учётные данные и открывает сессию.
export const POST = async (req: NextRequest): Promise<Response> => {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ ok: false, reason: 'invalid_credentials' }, { status: 400 });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    let matchedUser: User | null = null;

    // 1. Администратор — только из .env (ADMIN_EMAIL / ADMIN_PASSWORD)
    // Профиль (имя, должность) берём из БД, если там есть запись с этим email
    if (adminEmail && adminPassword && cleanEmail === adminEmail && password === adminPassword) {
      const profile = await prisma.user.findUnique({ where: { email: cleanEmail } });
      matchedUser = {
        id: 'admin-1',
        email: cleanEmail,
        fullName: profile?.fullName || 'Администратор',
        role: 'ADMIN',
        company: profile?.company || undefined,
        position: profile?.position || undefined,
        phone: profile?.phone || undefined,
      };
    }

    // 2. Пользователи из PostgreSQL
    if (!matchedUser) {
      const dbUser = await prisma.user.findUnique({ where: { email: cleanEmail } });

      if (dbUser && verifyPassword(password, dbUser.password, dbUser.salt)) {
        matchedUser = {
          id: dbUser.id,
          email: dbUser.email,
          fullName: dbUser.fullName,
          role: dbUser.role as Role,
          company: dbUser.company || undefined,
          position: dbUser.position || undefined,
          phone: dbUser.phone || undefined,
        };
      }
    }

    if (!matchedUser) {
      logger.security('AUTH_LOGIN_FAILED', { email: cleanEmail });
      return NextResponse.json({ ok: false, reason: 'invalid_credentials' }, { status: 401 });
    }

    logger.info('AUTH_LOGIN_SUCCESS', { email: cleanEmail, role: matchedUser.role });

    const token = createSessionToken(matchedUser);
    const res = NextResponse.json({ ok: true, user: matchedUser });

    // Устанавливаем защищенную HttpOnly cookie
    res.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 дней
    });

    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : undefined;
    logger.error('AUTH_LOGIN_ERROR', { error: message });
    return NextResponse.json({ ok: false, reason: 'invalid_credentials' }, { status: 500 });
  }
};
