'use client';

import Link from 'next/link';
import { MovieGrid } from './MovieGrid';
import { useI18n } from '@/providers/I18nProvider';
import type { Movie } from '@/types/catalog';
import styles from './CategorySection.module.css';

interface CategorySectionProps {
  title: string;
  movies: Movie[];
  href?: string;
  priority?: boolean;
}

export function CategorySection({ title, movies, href, priority }: CategorySectionProps) {
  const { t } = useI18n();

  if (movies.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.groupLayout}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {href && (
          <Link href={href} className={styles.link}>
            {t('home.showAll')}
          </Link>
        )}
      </div>

      <MovieGrid movies={movies} layout="category" priorityCount={priority ? 2 : 0} />
    </section>
  );
}
