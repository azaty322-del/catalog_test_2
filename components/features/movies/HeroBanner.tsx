'use client';

import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { routes } from '@/constants';
import { useI18n } from '@/providers/I18nProvider';
import { resolveText } from '@/types/catalog';
import type { Movie } from '@/types/catalog';
import styles from './HeroBanner.module.css';

export function HeroBanner({ movie }: { movie: Movie }) {
  const { t, locale } = useI18n();
  const title = resolveText(movie.title, locale);

  return (
    <section className={styles.section}>
      <div className={styles.content}>
        <Image src={movie.poster} alt={title} fill priority sizes="100vw" className={styles.image} />
        <div className={styles.content2} />
      </div>

      <div className={styles.groupLayout}>
        <div className={styles.content3}>
          <span className={styles.groupLayout2}>
            {t('home.featured')}
          </span>

          <h1 className={styles.title}>{title}</h1>

          <p className={styles.description}>
            {resolveText(movie.description, locale)}
          </p>

          <Link
            href={routes.film(locale, movie.slug)}
            className={styles.link}
          >
            {t('home.details')}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
