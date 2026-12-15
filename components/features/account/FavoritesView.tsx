'use client';

import { GripVertical, Share2, X } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { routes } from '@/constants';
import { FAVORITE_GROUP_NAME_LIMIT, requestFavorites } from '@/lib/favorites';
import type { FavoriteAction, FavoriteCollection } from '@/lib/favorites';
import { useI18n } from '@/providers/I18nProvider';
import styles from './FavoritesView.module.css';

const DRAG_TYPE = 'application/x-utv-favorite';

export function FavoritesView () {
  const { t, locale } = useI18n();
  const [collection, setCollection] = useState<FavoriteCollection | null>(null);
  const [groupName, setGroupName] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const [share, setShare] = useState<{ url: string; group: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const linkInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const request = new AbortController();
    requestFavorites(undefined, request.signal).then(setCollection).catch(() => {
      if (!request.signal.aborted) setFailed(true);
    });
    return () => request.abort();
  }, []);

  // Список меняется после ответа сервера, чтобы не потерять тайтл при неудачном переносе.
  async function changeFavorites (action: FavoriteAction) {
    if (busy) return null;
    setBusy(true);
    setFailed(false);
    try {
      const updated = await requestFavorites(action);
      setCollection(updated);
      return updated;
    } catch {
      setFailed(true);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function createGroup (event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupName.trim()) return;
    if (await changeFavorites({ action: 'createGroup', name: groupName })) setGroupName('');
  }

  function moveTitle (movieId: string, groupId: string | null) {
    const favorite = collection?.favorites.find(({ movie }) => movie.id === movieId);
    if (favorite && favorite.groupId !== groupId) void changeFavorites({ action: 'move', movieId, groupId });
  }

  // Принимаем только тайтл, который пользователь начал перетаскивать в этом списке.
  function dropTitle (event: DragEvent<HTMLElement>, groupId: string | null) {
    event.preventDefault();
    if (dragged && event.dataTransfer.getData(DRAG_TYPE) === dragged) moveTitle(dragged, groupId);
    setDragged(null);
  }

  function showShareLink (path: string, group = false) {
    setCopied(false);
    setShare({ url: new URL(path, window.location.origin).href, group });
  }

  async function shareGroup (groupId: string) {
    const updated = await changeFavorites({ action: 'shareGroup', groupId });
    if (updated?.shareToken) showShareLink(routes.sharedFavorites(locale, updated.shareToken), true);
  }

  async function copyLink () {
    if (!share) return;
    try {
      await navigator.clipboard.writeText(share.url);
      setCopied(true);
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
    }
  }

  const groups = [{ id: null, name: t('favorites.ungrouped') }, ...(collection?.groups ?? [])];

  return (
    <section className={styles.panel} aria-labelledby="favorites-heading">
      <h1 id="favorites-heading">{t('account.favorites')}</h1>
      {failed && <p role="alert" className={styles.error}>{t('favorites.error')}</p>}
      {!collection && !failed && <p role="status">{t('common.loading')}</p>}

      {collection && (
        <>
          <form onSubmit={createGroup} className={styles.createForm}>
            <label>
              {t('favorites.groupName')}
              <input
                type="text"
                required
                maxLength={FAVORITE_GROUP_NAME_LIMIT}
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
              />
            </label>
            <Button type="submit" size="medium" disabled={busy || !groupName.trim()}>
              {t('favorites.createGroup')}
            </Button>
          </form>

          {collection.favorites.length === 0 && (
            <div className={styles.empty}>
              <p>{t('favorites.empty')}</p>
              <ButtonLink href={routes.home(locale)} size="small" variant="secondary">
                {t('catalog.toCatalog')}
              </ButtonLink>
            </div>
          )}

          {(collection.favorites.length > 0 || collection.groups.length > 0) && (
            <MotionConfig reducedMotion="user">
              <div className={styles.groups}>
                {groups.map((group) => {
                  const titles = collection.favorites.filter((favorite) => favorite.groupId === group.id);
                  return (
                    <section
                      key={group.id ?? 'ungrouped'}
                      className={styles.group}
                      data-drop-target={dragged && !titles.some(({ movie }) => movie.id === dragged) ? 'true' : undefined}
                      onDragOver={(event) => {
                        if (!dragged || busy) return;
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                      }}
                      onDrop={(event) => dropTitle(event, group.id)}
                    >
                      <div className={styles.groupHeader}>
                        <h2>{group.name}</h2>
                        {group.id && (
                          <Button type="button" variant="secondary" size="small" disabled={busy} onClick={() => shareGroup(group.id)}>
                            <Share2 size={16} aria-hidden="true" />
                            {t('favorites.shareGroup')}
                          </Button>
                        )}
                      </div>
                      {titles.length === 0 ? <p className={styles.dropHint}>{t('favorites.dropHint')}</p> : (
                        <ul>
                          {titles.map(({ movie }) => {
                            const title = locale === 'en' ? movie.titleEn || movie.titleRu : movie.titleRu;
                            const path = routes.film(locale, movie.slug);
                            return (
                              <motion.li key={movie.id} layoutId={movie.id} className={styles.titleRow}>
                                {groups.length > 1 && (
                                  <button
                                    type="button"
                                    className={styles.handle}
                                    draggable={!busy}
                                    disabled={busy}
                                    title={t('favorites.drag')}
                                    aria-label={`${t('favorites.drag')} · ${title}`}
                                    onClick={(event) => event.currentTarget.closest('li')?.querySelector('select')?.focus()}
                                    onDragStart={(event) => {
                                      event.dataTransfer.setData(DRAG_TYPE, movie.id);
                                      event.dataTransfer.effectAllowed = 'move';
                                      setDragged(movie.id);
                                    }}
                                    onDragEnd={() => setDragged(null)}
                                  >
                                    <GripVertical size={18} aria-hidden="true" />
                                  </button>
                                )}
                                <Link href={path} className={styles.titleLink}>
                                  <img src={movie.poster || '/placeholder.png'} alt="" loading="lazy" />
                                  {title}
                                </Link>
                                <div className={styles.actions}>
                                  {groups.length > 1 && (
                                    <select
                                      aria-label={`${t('favorites.move')} · ${title}`}
                                      value={group.id ?? ''}
                                      disabled={busy}
                                      onChange={(event) => moveTitle(movie.id, event.target.value || null)}
                                    >
                                      {groups.map((destination) => (
                                        <option key={destination.id ?? 'ungrouped'} value={destination.id ?? ''}>
                                          {destination.name}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="small"
                                    aria-label={`${t('favorites.shareTitle')} · ${title}`}
                                    title={t('favorites.shareTitle')}
                                    onClick={() => showShareLink(path)}
                                  >
                                    <Share2 size={17} aria-hidden="true" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="small"
                                    aria-label={`${t('favorites.remove')} · ${title}`}
                                    title={t('favorites.remove')}
                                    disabled={busy}
                                    onClick={() => changeFavorites({ action: 'remove', movieId: movie.id })}
                                  >
                                    <X size={17} aria-hidden="true" />
                                  </Button>
                                </div>
                              </motion.li>
                            );
                          })}
                        </ul>
                      )}
                    </section>
                  );
                })}
              </div>
            </MotionConfig>
          )}
        </>
      )}

      <Modal
        open={share !== null}
        onClose={() => setShare(null)}
        title={t(share?.group ? 'favorites.shareGroup' : 'favorites.shareTitle')}
        closeLabel={t('common.close')}
      >
        {share && (
          <div className={styles.share}>
            {share.group && <p>{t('favorites.liveShare')}</p>}
            <input ref={linkInput} type="url" aria-label={t('favorites.link')} readOnly value={share.url} />
            <Button type="button" size="medium" onClick={copyLink}>{t('cart.copyLink')}</Button>
            {copied && <p role="status">{t('cart.copied')}</p>}
          </div>
        )}
      </Modal>
    </section>
  );
}
