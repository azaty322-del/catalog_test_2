import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/lib/auth/server';

// Закрывает текущую сессию.
export const POST = async (): Promise<Response> => {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
  return res;
};
