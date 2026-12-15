'use client';

import { MovieCard } from './MovieCard';
import { Col, Row } from '@/components/shared/Grid';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/providers/I18nProvider';
import type { Locale, Movie } from '@/types/catalog';
import styles from './MovieGrid.module.css';

interface MovieGridProps {
  movies: Movie[];
  emptyAction?: React.ReactNode;
  layout?: 'home' | 'category' | 'search';
  locale?: Locale;
  priorityCount?: number;
}

const columns = {
  home: { xs: 1, sm: 2, md: 3, lg: 4 },
  category: { xs: 1, sm: 2, lg: 4 },
  search: { xs: 1, sm: 2, lg: 3, xl: 4 },
};

// Отображает тайтлы в адаптивной сетке каталога.
export function MovieGrid({
  movies,
  emptyAction,
  layout = 'search',
  locale,
  priorityCount = 4,
}: MovieGridProps) {
  const { t } = useI18n();

  if (movies.length === 0) {
    return (
      <EmptyState
        title={t('catalog.empty.title')}
        description={t('catalog.empty.description')}
        action={emptyAction}
      />
    );
  }

  return (
    <Row {...columns[layout]} className={styles.movieGrid}>
      {movies.map((movie, index) => (
        <Col key={movie.id}>
          <MovieCard movie={movie} locale={locale} priority={index < priorityCount} />
        </Col>
      ))}
    </Row>
  );
}
