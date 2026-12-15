'use client';

import React from 'react';
import Link from 'next/link';
import { Film } from 'lucide-react';
import { Movie } from '@/types/catalog';
import { Locale } from '@/lib/i18n';
import { formatCardMeta } from '@/lib/format';
import { useI18n } from '@/providers/I18nProvider';
import styles from './MovieCard.module.css';

export interface MovieCardProps {
  movie: Movie;
  locale?: Locale;
  priority?: boolean;
}

export function MovieCard({ movie, locale: propLocale, priority: _priority }: MovieCardProps) {
  let contextLocale: Locale = 'ru';
  try {
    const i18n = useI18n();
    if (i18n?.locale) contextLocale = i18n.locale;
  } catch {
    // fallback
  }
  const locale = propLocale || contextLocale;
  const title = typeof movie.title === 'object' 
    ? movie.title[locale] || movie.title.ru 
    : movie.title;

  const meta = formatCardMeta(movie, locale);

  return (
    <Link
      href={`/${locale}/film/${movie.slug}`}
      className={styles.link + " " + styles.group}
    >
      {/* 16:9 Превью с закругленными углами */}
      <div className={styles.content}>
        {movie.poster && movie.poster !== '/placeholder.png' ? (
          <img
            src={movie.poster}
            alt={title}
            className={styles.image}
          />
        ) : (
          <div className={styles.groupLayout}>
            <Film size={40} />
          </div>
        )}
      </div>

      {/* Название и мета-информация с увеличенным кеглем */}
      <div className={styles.content2}>
        <h3 className={styles.heading}>
          {title}
        </h3>
        {meta && (
          <p className={styles.description}>
            {meta}
          </p>
        )}
      </div>
    </Link>
  );
}
export default MovieCard;