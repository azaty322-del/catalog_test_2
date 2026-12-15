import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { routes } from '@/constants';
import { getSharedFavoriteGroup } from '@/lib/favorites.server';
import { getTranslator, isLocale } from '@/lib/i18n';
import styles from './SharedFavoritesPage.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

// Открывает общий список для получателя ссылки без доступа к профилю владельца.
export default async function SharedFavoritesPage ({ params }: { params: { locale: string; token: string } }) {
  const { locale, token } = params;
  if (!isLocale(locale)) notFound();

  const group = await getSharedFavoriteGroup(token);
  if (!group) notFound();
  const t = getTranslator(locale);

  return (
    <section className={styles.panel}>
      <h1>{group.name}</h1>
      {group.favorites.length === 0 ? <p>{t('favorites.emptyGroup')}</p> : (
        <ul className={styles.list}>
          {group.favorites.map(({ movie }) => (
            <li key={movie.id}>
              <Link href={routes.film(locale, movie.slug)}>
                <img src={movie.poster || '/placeholder.png'} alt="" loading="lazy" />
                <span>{locale === 'en' ? movie.titleEn || movie.titleRu : movie.titleRu}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href={routes.home(locale)} className={styles.catalogLink}>{t('catalog.toCatalog')}</Link>
    </section>
  );
}
