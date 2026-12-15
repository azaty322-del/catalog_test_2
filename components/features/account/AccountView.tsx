'use client';

import { LayoutDashboard, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { OrdersTable } from './OrdersTable';
import { FavoritesView } from './FavoritesView';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { ACCOUNT_TABS, routes } from '@/constants';
import type { AccountTabId } from '@/constants';
import { cn } from '@/lib/utils';
import { useAuth } from '@/providers/AuthProvider';
import { useI18n } from '@/providers/I18nProvider';
import styles from './AccountView.module.css';
import { Col, Row } from '@/components/shared/Grid';

export function AccountView() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { user, isAdmin, logout, updateProfile } = useAuth();

  const [tab, setTab] = useState<AccountTabId>('profile');
  const [saved, setSaved] = useState(false);
  const [notifyOrders, setNotifyOrders] = useState(true);
  const [notifyNews, setNotifyNews] = useState(false);

  if (!user) return null;

  const update = (field: 'fullName' | 'email' | 'phone' | 'company' | 'position') =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      updateProfile({ [field]: event.target.value });
      setSaved(false);
    };

  const handleLogout = async () => {
    await logout();
    router.push(routes.home(locale));
  };

  return (
    <div className={styles.container}>
      <Row className={styles.accountGrid}>
        <Col as="nav" xs={12} lg="auto" className={styles.navigation} aria-label={t('account.title')}>
          <div className={styles.content}>
            {ACCOUNT_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={tab === item.id ? 'page' : undefined}
                className={cn(
                  styles.button,
                  tab === item.id ? styles.buttonActive : styles.buttonDefault,
                )}
              >
                {t(item.labelKey)}
              </button>
            ))}
          </div>

          {isAdmin && (
            <Link
              href={routes.admin(locale)}
              className={styles.link}
            >
              <LayoutDashboard size={16} />
              {t('account.goToAdmin')}
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className={styles.button2}
          >
            <LogOut size={16} />
            {t('auth.logout')}
          </button>
        </Col>

        <Col xs={12} lg className={styles.stack}>
          {tab === 'profile' && (
            <section className={styles.section}>
              <div className={styles.groupLayout}>
                <h1 className={styles.title}>{t('account.personalData')}</h1>
                <span className={styles.emphasis}>
                  {t('account.role')}: {isAdmin ? t('account.roleAdmin') : t('account.roleUser')}
                </span>
              </div>

              <div className={styles.grid2}>
                <Input label={t('auth.fullName')} value={user.fullName} onChange={update('fullName')} />
                <Input label={t('auth.company')} value={user.company ?? ''} onChange={update('company')} />
                <Input label={t('auth.email')} type="email" value={user.email} onChange={update('email')} />
                <Input label={t('auth.position')} value={user.position ?? ''} onChange={update('position')} />
                <Input label={t('auth.phone')} type="tel" value={user.phone ?? ''} onChange={update('phone')} />
              </div>

              <div className={styles.groupLayout2}>
                <Button onClick={() => setSaved(true)}>{t('account.save')}</Button>
                {saved && <span className={styles.content2}>{t('account.saved')}</span>}
              </div>
            </section>
          )}

          {tab === 'orders' && <OrdersTable />}

          {tab === 'favorites' && <FavoritesView key={user.id} />}

          {tab === 'settings' && (
            <section className={styles.section}>
              <h1 className={styles.title}>{t('account.settings')}</h1>

              <div className={styles.content3}>
                <h2 className={styles.sectionTitle}>{t('account.notifications')}</h2>
                <div className={styles.stack2}>
                  <Toggle label={t('account.notifyOrders')} checked={notifyOrders} onChange={setNotifyOrders} />
                  <Toggle label={t('account.notifyNews')} checked={notifyNews} onChange={setNotifyNews} />
                </div>
              </div>
            </section>
          )}
        </Col>
      </Row>
    </div>
  );
}
