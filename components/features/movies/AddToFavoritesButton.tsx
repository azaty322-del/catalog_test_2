'use client';

import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { requestFavorites } from '@/lib/favorites';
import { useAuth } from '@/providers/AuthProvider';
import { useI18n } from '@/providers/I18nProvider';

export function AddToFavoritesButton ({ movieId }: { movieId: string }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const userId = user?.id;
  const [favorite, setFavorite] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFavorite(null);
    setFailed(false);
    if (!userId) return;

    const request = new AbortController();
    requestFavorites(undefined, request.signal).then(({ favorites }) => {
      if (!request.signal.aborted) setFavorite(favorites.some(({ movie }) => movie.id === movieId));
    }).catch(() => {
      if (!request.signal.aborted) setFailed(true);
    });

    return () => request.abort();
  }, [movieId, userId]);

  // Текст кнопки меняется после подтверждения записи сервером.
  async function toggleFavorite () {
    setSaving(true);
    setFailed(false);
    try {
      const { favorites } = await requestFavorites({ action: favorite ? 'remove' : 'add', movieId });
      setFavorite(favorites.some(({ movie }) => movie.id === movieId));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (!userId) return null;

  return (
    <div>
      <Button
        type="button"
        variant="secondary"
        aria-pressed={favorite === true}
        disabled={saving || (favorite === null && !failed)}
        onClick={toggleFavorite}
      >
        <Heart size={18} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
        {t(favorite ? 'favorites.added' : 'favorites.add')}
      </Button>
      {failed && <p role="alert">{t('favorites.error')}</p>}
    </div>
  );
}
