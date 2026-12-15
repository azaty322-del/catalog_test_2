import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Film } from 'lucide-react';
import { isLocale, getTranslator, Locale } from '@/lib/i18n';
import { getMovieBySlug, getRelatedMovies } from '@/lib/catalog';
import {
  formatAuthor,
  formatRange,
  formatRightsPeriod,
  formatYears,
  translateCountry,
  translateLanguage,
} from '@/lib/format';
import { AddToCartButton } from '@/components/features/movies/AddToCartButton';
import { StillsGallery } from '@/components/features/movies/StillsGallery';
import { MovieCard } from '@/components/features/movies/MovieCard';
import { TrailerLink } from '@/components/features/movies/TrailerLink';
import type { Trailer } from '@/types/catalog';
import styles from './SlugPage.module.css';
import { Col, Row } from '@/components/shared/Grid';

interface FilmPageProps {
  params: {
    locale: string;
    slug: string;
  };
}

export default async function FilmPage({ params }: FilmPageProps) {
  if (!isLocale(params.locale)) {
    notFound();
  }

  const locale = params.locale as Locale;
  const t = getTranslator(locale);
  const movie = await getMovieBySlug(params.slug);

  if (!movie) {
    notFound();
  }

  const relatedMovies = await getRelatedMovies(movie, 4);

  const title =
    typeof movie.title === 'object'
      ? movie.title[locale] || movie.title.ru
      : movie.title;

  const description =
    typeof movie.description === 'object'
      ? movie.description[locale] || movie.description.ru
      : movie.description;

  const country = (
    Array.isArray(movie.countries) && movie.countries.length > 0
      ? movie.countries
      : [(movie as any).country || 'Россия']
  ).map((c: string) => translateCountry(c, locale)).join(', ');

  const episodeDuration =
    typeof movie.episodeDuration === 'object' && movie.episodeDuration !== null
      ? formatRange(movie.episodeDuration, locale)
      : (movie.episodeDuration || '—');

  const totalDuration =
    movie.totalDurationMinutes
      ? formatRange({ min: movie.totalDurationMinutes, max: movie.totalDurationMinutes }, locale)
      : ((movie as any).duration || '—');

  const quality =
    Array.isArray(movie.qualities) && movie.qualities.length > 0
      ? movie.qualities.join(' / ')
      : ((movie as any).quality || 'Full HD');

  const language = (
    Array.isArray(movie.languages) && movie.languages.length > 0
      ? movie.languages
      : [(movie as any).audioLang || (movie as any).language || 'Русский']
  ).map((l: string) => translateLanguage(l, locale)).join(', ');

  const territory = translateCountry(movie.distributionTerritory || (movie as any).territory || 'Весь мир', locale);

  const trailerObj: Trailer =
    typeof movie.trailer === 'object' && movie.trailer !== null
      ? movie.trailer
      : {
          url: (movie as any).trailerUrl || (typeof movie.trailer === 'string' ? movie.trailer : null),
          host: 'other',
        };

  // Таблица характеристик с безопасной фильтрацией незаполненных полей
  const metadataItems = [
    { label: t('film.episodes', 'Серии'), value: movie.episodes },
    { label: t('film.episodeDuration', 'Хрон серии'), value: episodeDuration },
    { label: t('film.totalDuration', 'Общий хрон'), value: movie.duration || totalDuration },
    { label: t('film.quality', 'Качество'), value: quality },
    { label: t('film.country', 'Страна'), value: country },
    { label: t('film.language', 'Язык'), value: language },
    { label: t('film.author', 'Автор / Студия'), value: formatAuthor((movie as any).author || 'UTV Media', locale) },
    { label: t('film.ageRating', 'Возрастной рейтинг'), value: movie.ageRating },
    { label: t('film.year', 'Год'), value: (movie as any).yearRange || formatYears(movie) },
    ...(movie.rightsPeriod ? [{ label: t('film.rightsPeriod', 'Срок прав'), value: formatRightsPeriod(movie.rightsPeriod, locale) }] : []),
    // Длинная подпись не помещается в половину ширины — строка идёт последней и на всю ширину
    { label: t('film.territory', 'Территория распространения'), value: territory, wide: true },
  ].filter((item) => item.value != null && String(item.value).trim() !== '');

  return (
    <div className={styles.container}>
      {/* Кнопка «Назад в каталог» */}
      <div>
        <Link
          href={`/${locale}`}
          className={styles.link}
        >
          <ArrowLeft size={16} />
          <span>{t('film.back', 'Назад в каталог')}</span>
        </Link>
      </div>

      {/* Основной блок: Постер + Характеристики */}
      <Row className={styles.filmDetails}>
        {/* Левая колонка: Превью постера и трейлер */}
        <Col xs={12} lg={5} className={styles.posterColumn}>
          <div className={styles.content}>
            {movie.poster ? (
              <img
                src={movie.poster}
                alt={title}
                className={styles.image}
              />
            ) : (
              <div className={styles.groupLayout}>
                <Film size={48} />
              </div>
            )}
          </div>

          {trailerObj.url && (
            <div className={styles.content2}>
              <TrailerLink title={title} trailer={trailerObj} />
            </div>
          )}
        </Col>

        {/* Правая колонка: Название, Таблица метаданных, Теги, Кнопка корзины */}
        <Col xs={12} lg={7} className={styles.groupLayout2}>
          <div>
            <h1 className={styles.title}>
              {title}
            </h1>

            {description && (
              <p className={styles.description}>
                {description}
              </p>
            )}

            {/* Таблица метаданных с увеличенным кеглем */}
            <div className={styles.content3}>
              {/* На lg правая колонка узкая — две колонки там не помещаются, поэтому одна */}
              <div className={styles.grid2}>
                {metadataItems.map((item, idx) => (
                  <div
                    key={idx}
                    className={`${styles.groupLayout3} ${item.wide ? styles.itemActive : ''}`}
                  >
                    <span className={styles.content4}>{item.label}</span>
                    <span className={styles.emphasis}>
                      {String(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Теги */}
            {movie.tags && movie.tags.length > 0 && (
              <div className={styles.content5}>
                <div className={styles.emphasis2}>
                  {t('film.tags', 'Теги')}
                </div>
                <div className={styles.groupLayout4}>
                  {movie.tags.map((tag, idx) => (
                    <Link
                      key={idx}
                      href={`/${locale}?q=${encodeURIComponent(tag.replace(/^#/, ''))}`}
                      className={styles.link2}
                    >
                      {tag.startsWith('#') ? tag : `#${tag}`}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Кнопка добавления в корзину */}
          <div className={styles.content3}>
            <AddToCartButton movie={movie} />
          </div>
        </Col>
      </Row>

      {/* Галерея кадров из тайтла */}
      {movie.stills && movie.stills.length > 0 && (
        <div className={styles.content6}>
          <h2 className={styles.sectionTitle}>
            {t('film.stills', 'Кадры из тайтла')}
          </h2>
          <StillsGallery stills={movie.stills} />
        </div>
      )}

      {/* Похожие тайтлы */}
      {relatedMovies && relatedMovies.length > 0 && (
        <div className={styles.content6}>
          <h2 className={styles.sectionTitle2}>
            {locale === 'ru' ? 'Похожие тайтлы' : 'Related titles'}
          </h2>
          <div className={styles.grid3}>
            {relatedMovies.map((relMovie) => (
              <MovieCard key={relMovie.id} movie={relMovie} locale={locale} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
