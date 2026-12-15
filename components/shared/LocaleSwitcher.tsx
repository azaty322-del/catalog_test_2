'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { switchLocalePath } from '@/constants';
import { LOCALES } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/I18nProvider';
import styles from './LocaleSwitcher.module.css';

/**
 * Переключение языка — это навигация на тот же путь с другим сегментом,
 * поэтому используется Link, а не обработчик клика.
 */
export function LocaleSwitcher() {
  const pathname = usePathname();
  const { locale } = useI18n();

  return (
    <div className={styles.groupLayout}>
      {LOCALES.map((item, index) => (
        <span key={item} className={styles.groupLayout2}>
          {index > 0 && <span className={styles.content}>/</span>}
          <Link
            href={switchLocalePath(pathname, item)}
            className={cn(
              styles.link,
              item === locale ? styles.linkActive : styles.linkDefault,
            )}
          >
            {item}
          </Link>
        </span>
      ))}
    </div>
  );
}
