'use client';

import { Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { routes } from '@/constants';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/I18nProvider';
import styles from './SearchInput.module.css';

export function SearchInput({ defaultValue = '', className }: { defaultValue?: string; className?: string }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [value, setValue] = useState(defaultValue);

  const submit = () => {
    const query = value.trim();
    const base = routes.search(locale);
    router.push(query ? `${base}?q=${encodeURIComponent(query)}` : base);
  };

  return (
    <div className={cn(styles.content, className)}>
      <Search size={16} className={styles.search} />
      <input
        type="search"
        value={value}
        placeholder={t('nav.search')}
        aria-label={t('nav.searchAria')}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') submit();
        }}
        className={styles.input}
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue('')}
          aria-label={t('nav.clear')}
          className={styles.button}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
