'use client';

import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/providers/I18nProvider';
import styles from './OrdersTable.module.css';

/**
 * История заказов появится вместе с backend: заявки из корзины пока никуда
 * не отправляются, поэтому показываем честное пустое состояние, а не выдуманные строки.
 */
export function OrdersTable() {
  const { t } = useI18n();

  return (
    <section className={styles.section}>
      <h1 className={styles.title}>{t('account.orderHistory')}</h1>
      <div className={styles.content}>
        <EmptyState title={t('account.noOrders')} description={t('account.noOrdersText')} />
      </div>
    </section>
  );
}
