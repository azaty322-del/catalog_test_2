import type { Metadata } from 'next';
import { getTranslator } from '@/lib/i18n';
import type { Locale } from '@/types/catalog';
import styles from './PrivacyPage.module.css';

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return { title: getTranslator(params.locale)('footer.privacy') };
}

export default function PrivacyPage({ params }: { params: { locale: Locale } }) {
  const t = getTranslator(params.locale);

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>{t('footer.privacy')}</h1>
      <p className={styles.description}>{t('catalog.emptyText')}</p>
    </div>
  );
}
