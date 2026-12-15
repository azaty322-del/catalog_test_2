import { prisma } from '@/lib/prisma';
import type { FavoriteCollection } from '@/lib/favorites';

const movieSummary = { id: true, slug: true, titleRu: true, titleEn: true, poster: true } as const;

// Возвращает список и группы в одном снимке, чтобы перенос не раздваивался при параллельном чтении.
export async function getFavoriteCollection (ownerId: string): Promise<FavoriteCollection> {
  const [groups, favorites] = await prisma.$transaction([
    prisma.favoriteGroup.findMany({
      where: { ownerId },
      select: { id: true, name: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
    prisma.favorite.findMany({
      where: { ownerId },
      select: { groupId: true, movie: { select: movieSummary } },
      orderBy: [{ createdAt: 'desc' }, { movieId: 'asc' }],
    }),
  ], { isolationLevel: 'RepeatableRead' });

  return { groups, favorites };
}

// Ссылка открывает только название группы и опубликованные карточки.
export async function getSharedFavoriteGroup (token: string) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(token)) return null;

  return prisma.favoriteGroup.findUnique({
    where: { shareToken: token },
    select: {
      name: true,
      favorites: {
        where: { movie: { status: 'Опубликован' } },
        select: { movie: { select: movieSummary } },
        orderBy: [{ createdAt: 'desc' }, { movieId: 'asc' }],
      },
    },
  });
}
