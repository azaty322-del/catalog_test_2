import Link from 'next/link';
import { DEFAULT_LOCALE, getTranslator } from '@/lib/i18n';
import styles from './LocaleNotfound.module.css';

export default function LocaleNotFound() {
  const t = getTranslator(DEFAULT_LOCALE);

  return (
    <div className={styles.container}>
      <p className={styles.description}>404</p>
      <h1 className={styles.title}>{t('errors.notFoundTitle')}</h1>
      <p className={styles.description2}>{t('errors.notFoundText')}</p>
      <Link
        href={`/${DEFAULT_LOCALE}`}
        className={styles.link}
      >
        {t('errors.backHome')}
      </Link>
    </div>
  );
}
