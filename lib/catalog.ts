import type { Movie as DbMovie } from '@prisma/client';
import { Movie, Category } from '@/types/catalog';
import { filterMovies, getCategorySlug, CATEGORY_MAP, CatalogFilterParams } from './filters';
import { prisma } from './prisma';

export { getCategorySlug, CATEGORY_MAP };

// Единственный источник данных каталога — PostgreSQL
function fromDb(m: DbMovie): Movie {
  let epDur: any = { min: 30, max: 30 };
  if (m.episodeDuration) {
    if (m.episodeDuration.includes('-')) {
      const parts = m.episodeDuration.split('-').map((p) => parseInt(p, 10));
      epDur = { min: parts[0] || 30, max: parts[1] || parts[0] || 30 };
    } else {
      const num = parseInt(m.episodeDuration, 10);
      if (!isNaN(num)) epDur = { min: num, max: num };
    }
  }

  return {
    id: m.id,
    catalogId: m.catalogId || undefined,
    slug: m.slug,
    title: { ru: m.titleRu, en: m.titleEn },
    description: { ru: m.descriptionRu, en: m.descriptionEn },
    category: m.category,
    categorySlug: m.categorySlug,
    episodes: m.episodesCount,
    episodesCount: m.episodesCount,
    episodeDuration: epDur,
    duration: m.duration,
    totalDurationMinutes: m.totalDurationMinutes,
    quality: m.qualities[0] || m.quality || 'HD / 4K',
    qualities: m.qualities,
    country: m.countries[0] || m.country || 'Россия',
    countries: m.countries,
    year: m.year,
    yearRange: m.yearRange || String(m.year),
    languages: m.languages,
    author: m.author || '',
    ageRating: m.ageRating,
    poster: m.poster || '/placeholder.png',
    trailerUrl: m.trailerUrl,
    stills: m.stills,
    tags: m.tags,
    territory: m.territory,
    rightsPeriod: m.rightsPeriod,
    status: m.status,
    views: m.views,
  } as unknown as Movie;
}

// Дополнительная сортировка по id сохраняет порядок страниц при одинаковой дате добавления.
export async function getAllMovies (order: 'asc' | 'desc' = 'asc'): Promise<Movie[]> {
  const rows = await prisma.movie.findMany({
    orderBy: [{ createdAt: order }, { id: order }],
  });
  return rows.map(fromDb);
}

export interface CatalogResult {
  items: Movie[];
  total: number;
  page: number;
  totalPages: number;
  limit: number;
}

export interface FilterValues {
  [key: string]: any;
}

export async function getCategories(): Promise<Category[]> {
  const allMovies = await getAllMovies();
  return CATEGORY_MAP.map((cat) => {
    const catMovies = allMovies.filter(
      (m) => getCategorySlug(m.category) === cat.slug
    );
    const firstWithPoster = catMovies.find(
      (m) => m.poster && m.poster !== '/placeholder.png'
    );
    return {
      id: cat.slug,
      slug: cat.slug,
      name: cat.ru,
      title: { ru: cat.ru, en: cat.en || cat.ru },
      showInNav: true,
      isEmpty: catMovies.length === 0,
      count: catMovies.length,
      image: firstWithPoster ? firstWithPoster.poster : '/placeholder.png',
    } as unknown as Category;
  });
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await getCategories();
  return categories.find((c) => c.slug === slug) || null;
}

export function getFilterValues(_categorySlug?: string): FilterValues {
  return {};
}

export async function findMovies({
  category,
  search,
  filters = {},
  page = 1,
  limit = 12,
}: {
  category?: string;
  search?: string;
  filters?: CatalogFilterParams;
  page?: number;
  limit?: number;
}): Promise<CatalogResult> {
  const combinedFilters: CatalogFilterParams = { ...filters };
  if (category) combinedFilters.category = category;
  if (search) combinedFilters.q = search;

  const all = await getAllMovies(combinedFilters.sort === 'newest' ? 'desc' : 'asc');

  const filtered = filterMovies(all, combinedFilters);
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const safePage = Math.max(1, Math.min(page, totalPages));
  const offset = (safePage - 1) * limit;
  const items = filtered.slice(offset, offset + limit);

  return {
    items,
    total,
    page: safePage,
    totalPages,
    limit,
  };
}

export async function getMovieBySlug(slug: string): Promise<Movie | null> {
  const m = await prisma.movie.findFirst({
    where: { OR: [{ slug }, { id: slug }, { catalogId: { equals: slug, mode: 'insensitive' } }] },
  });
  return m ? fromDb(m) : null;
}

// Выделяем номер сезона из названия, поскольку отдельного поля в каталоге нет.
function getSeries (title: Movie['title']): { names: string[]; season?: number } {
  let season: number | undefined;
  const names = [title.ru, title.en].filter((name): name is string => Boolean(name)).map((name) => {
    const normalized = name.normalize('NFKC').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    const suffix = normalized.match(/(?:^|[\s(,.:–—-])(?:(?:сезон|season)\s*(\d+)|(\d+)(?:[-‑–]?(?:й|ый|ой))?\s+сезон|s(\d+))\s*\)?$/u);
    if (!suffix) return normalized;

    season ??= Number(suffix[1] ?? suffix[2] ?? suffix[3]);
    return normalized.slice(0, suffix.index).replace(/[\s(,.:–—-]+$/u, '');
  });

  return { names: names.filter(Boolean), season };
}

// Ставим продолжения по порядку, затем заполняем подборку другими тайтлами.
export async function getRelatedMovies (movie: Movie, limit = 4): Promise<Movie[]> {
  const all = await getAllMovies();
  const targetCategory = getCategorySlug(movie.category || movie.categoryId || movie.categorySlug);
  const series = getSeries(movie.title);
  const nextSeasons: { movie: Movie; season: number }[] = [];
  const sameCategory: Movie[] = [];
  const others: Movie[] = [];

  for (const candidate of all) {
    if (candidate.id === movie.id) continue;

    const candidateSeries = getSeries(candidate.title);
    const sameSeries = series.names.some((name) => candidateSeries.names.includes(name));
    if (sameSeries && (series.season !== undefined || candidateSeries.season !== undefined)) {
      const season = candidateSeries.season ?? 1;
      if (season > (series.season ?? 1)) nextSeasons.push({ movie: candidate, season });
      continue;
    }

    const category = getCategorySlug(candidate.category || candidate.categoryId || candidate.categorySlug);
    (category === targetCategory ? sameCategory : others).push(candidate);
  }

  nextSeasons.sort((left, right) => left.season - right.season);
  return [...nextSeasons.map((entry) => entry.movie), ...sameCategory, ...others].slice(0, limit);
}
