'use client';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/I18nProvider';
import styles from './LocaleError.module.css';

export default function LocaleError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <Alert title={t('errors.connectionTitle')} description={t('errors.connectionText')} />
        <Button fullWidth className={styles.button} onClick={reset}>
          {t('errors.retry')}
        </Button>
      </div>
    </div>
  );
}
