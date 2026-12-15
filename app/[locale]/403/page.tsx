import type { Metadata } from 'next';
import { ShieldAlert } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { routes } from '@/constants';
import { getTranslator } from '@/lib/i18n';
import type { Locale } from '@/types/catalog';
import styles from './403Page.module.css';

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return { title: getTranslator(params.locale)('errors.forbiddenTitle') };
}

export default function ForbiddenPage({ params }: { params: { locale: Locale } }) {
  const t = getTranslator(params.locale);

  return (
    <div className={styles.container}>
      <ShieldAlert size={40} className={styles.shieldAlert} strokeWidth={1.5} />
      <p className={styles.description}>403</p>
      <h1 className={styles.title}>{t('errors.forbiddenTitle')}</h1>
      <p className={styles.description2}>{t('errors.forbiddenText')}</p>
      <ButtonLink href={routes.account(params.locale)} className={styles.buttonLink}>
        {t('account.title')}
      </ButtonLink>
    </div>
  );
}
