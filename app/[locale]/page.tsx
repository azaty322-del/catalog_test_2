import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, Locale } from '@/lib/i18n';
import { findMovies, CATEGORY_MAP } from '@/lib/catalog';
import { MovieGrid } from '@/components/features/movies/MovieGrid';
import { FilterBubbles } from '@/components/features/filters/FilterBubbles';
import styles from './LocalePage.module.css';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  params: { locale: string };
  searchParams?: { [key: string]: string | string[] | undefined };
}

function pluralizeTitles(count: number, locale: Locale): string {
  if (locale === 'en') {
    return count === 1 ? '1 title' : `${count} titles`;
  }
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) return `${count} тайтлов`;
  if (mod10 === 1) return `${count} тайтл`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} тайтла`;
  return `${count} тайтлов`;
}

export default async function HomePage({ params, searchParams }: PageProps) {
  const locale = (params?.locale || 'ru') as Locale;

  if (!isLocale(locale)) {
    notFound();
  }

  const currentSearchParams = searchParams || {};
  const query = typeof currentSearchParams.q === 'string' ? currentSearchParams.q.trim() : '';
  const categorySlug = typeof currentSearchParams.category === 'string' ? currentSearchParams.category : '';
  const isNewest = currentSearchParams.sort === 'newest';
  const currentPage = Number(currentSearchParams.page) || 1;

  const { items: movies, total, totalPages } = await findMovies({
    filters: currentSearchParams,
    page: currentPage,
    limit: 12,
  });

  const categoryMeta = CATEGORY_MAP.find((c) => c.slug === categorySlug);
  const activeCategoryTitle = categoryMeta ? categoryMeta.ru : null;

  return (
    <div className={styles.container}>
      {/* Заголовок с увеличенным кеглем */}
      <h1 className={styles.title}>
        {query
          ? `Найдено ${pluralizeTitles(total, locale)} по запросу «${query}»`
          : isNewest
          ? (locale === 'en' ? 'Recently added' : 'Недавно добавленное')
          : activeCategoryTitle
          ? `${activeCategoryTitle} — найдено ${pluralizeTitles(total, locale)}`
          : `Найдено ${pluralizeTitles(total, locale)}`}
      </h1>

      {/* Интерактивные фильтры-баблы с выбором категорий */}
      <FilterBubbles locale={locale} />

      {/* Сетка тайтлов */}
      {movies.length === 0 ? (
        <div className={styles.content}>
          <p className={styles.description}>Ничего не найдено</p>
          <p className={styles.description2}>
            Попробуйте изменить поисковый запрос или сбросить параметры фильтрации.
          </p>
          <Link
            href={`/${locale}`}
            className={styles.link}
          >
            Показать все тайтлы
          </Link>
        </div>
      ) : (
        <MovieGrid movies={movies} layout="home" locale={locale} priorityCount={0} />
      )}

      {/* Пагинация */}
      {totalPages > 1 && (
        <div className={styles.groupLayout}>
          <Link
            href={`/${locale}?${new URLSearchParams({ ...currentSearchParams as any, page: String(Math.max(1, currentPage - 1)) })}`}
            className={`${styles.link2} ${currentPage <= 1 ? styles.linkActive : styles.linkDefault}`}
          >
            Назад
          </Link>

          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
            .map((p, idx, arr) => {
              const prev = arr[idx - 1];
              const showDots = prev && p - prev > 1;
              return (
                <React.Fragment key={p}>
                  {showDots && <span className={styles.content2}>...</span>}
                  <Link
                    href={`/${locale}?${new URLSearchParams({ ...currentSearchParams as any, page: String(p) })}`}
                    className={`${styles.link3} ${currentPage === p ? styles.linkActive2 : styles.linkDefault2}`}
                  >
                    {p}
                  </Link>
                </React.Fragment>
              );
            })}

          <Link
            href={`/${locale}?${new URLSearchParams({ ...currentSearchParams as any, page: String(Math.min(totalPages, currentPage + 1)) })}`}
            className={`${styles.link2} ${currentPage >= totalPages ? styles.linkActive : styles.linkDefault}`}
          >
            Вперед
          </Link>
        </div>
      )}
    </div>
  );
}
