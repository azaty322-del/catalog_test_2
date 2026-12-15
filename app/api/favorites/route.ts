import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/server';
import { FAVORITE_GROUP_NAME_LIMIT } from '@/lib/favorites';
import { getFavoriteCollection } from '@/lib/favorites.server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
const privateHeaders = { 'Cache-Control': 'private, no-store' };

// Берёт владельца только из проверенной сессии, включая служебного администратора без записи в User.
async function getOwnerId (req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;
  if (!user?.id) return null;

  if (user.id === 'admin-1') {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    return adminEmail && user.email === adminEmail ? `admin-1:${adminEmail}` : null;
  }

  const registered = await prisma.user.findUnique({ where: { id: user.id }, select: { id: true } });
  return registered?.id ?? null;
}

function failure (status: number): Response {
  return NextResponse.json({ error: 'favorites_request_failed' }, { status, headers: privateHeaders });
}

function isId (value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 180;
}

// Приватная выдача избранного для текущего пользователя.
export const GET = async (req: NextRequest): Promise<Response> => {
  try {
    const ownerId = await getOwnerId(req);
    if (!ownerId) return failure(401);
    return NextResponse.json(await getFavoriteCollection(ownerId), { headers: privateHeaders });
  } catch (error: unknown) {
    console.error('Favorites read failed', error);
    return failure(500);
  }
};

// Изменяет только тайтлы и группы владельца сессии.
export const POST = async (req: NextRequest): Promise<Response> => {
  try {
    const ownerId = await getOwnerId(req);
    if (!ownerId) return failure(401);
    if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return failure(415);
    }
    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return failure(400);

    const { action, movieId, groupId, name } = body as Record<string, unknown>;
    let shareToken: string | undefined;

    switch (action) {
      case 'add': {
        if (!isId(movieId)) return failure(400);
        const movie = await prisma.movie.findUnique({ where: { id: movieId }, select: { id: true } });
        if (!movie) return failure(404);
        await prisma.favorite.createMany({ data: { ownerId, movieId }, skipDuplicates: true });
        break;
      }
      case 'remove':
        if (!isId(movieId)) return failure(400);
        await prisma.favorite.deleteMany({ where: { ownerId, movieId } });
        break;
      case 'createGroup': {
        const cleanName = typeof name === 'string' ? name.trim() : '';
        if (!cleanName || cleanName.length > FAVORITE_GROUP_NAME_LIMIT) return failure(400);
        await prisma.favoriteGroup.createMany({ data: { ownerId, name: cleanName }, skipDuplicates: true });
        break;
      }
      case 'move': {
        if (!isId(movieId) || (groupId !== null && !isId(groupId))) return failure(400);
        if (groupId !== null) {
          const group = await prisma.favoriteGroup.findFirst({ where: { id: groupId, ownerId }, select: { id: true } });
          if (!group) return failure(404);
        }
        const moved = await prisma.favorite.updateMany({
          where: { ownerId, movieId },
          data: { groupId },
        });
        if (moved.count === 0) return failure(404);
        break;
      }
      case 'shareGroup': {
        if (!isId(groupId)) return failure(400);
        await prisma.favoriteGroup.updateMany({
          where: { id: groupId, ownerId, shareToken: null },
          data: { shareToken: randomUUID() },
        });
        const group = await prisma.favoriteGroup.findFirst({ where: { id: groupId, ownerId }, select: { shareToken: true } });
        if (!group?.shareToken) return failure(404);
        shareToken = group.shareToken;
        break;
      }
      default:
        return failure(400);
    }

    const collection = await getFavoriteCollection(ownerId);
    return NextResponse.json({ ...collection, shareToken }, { headers: privateHeaders });
  } catch (error: unknown) {
    console.error('Favorites update failed', error);
    return failure(500);
  }
};
