export const FAVORITE_GROUP_NAME_LIMIT = 80;

export interface FavoriteTitle {
  id: string;
  slug: string;
  titleRu: string;
  titleEn: string;
  poster: string;
}

export interface FavoriteCollection {
  groups: { id: string; name: string }[];
  favorites: { groupId: string | null; movie: FavoriteTitle }[];
  shareToken?: string;
}

export type FavoriteAction =
  | { action: 'add' | 'remove'; movieId: string }
  | { action: 'move'; movieId: string; groupId: string | null }
  | { action: 'createGroup'; name: string }
  | { action: 'shareGroup'; groupId: string };

// Синхронизирует избранное с текущей сессией через приватный API.
export async function requestFavorites (action?: FavoriteAction, signal?: AbortSignal): Promise<FavoriteCollection> {
  const response = await fetch('/api/favorites', {
    cache: 'no-store',
    signal,
    ...(action && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(action),
    }),
  });
  if (!response.ok) throw new Error('Favorites request failed');
  return response.json();
}
