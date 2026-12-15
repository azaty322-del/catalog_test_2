'use client';

import { cn } from '@/lib/utils';
import styles from './Tabs.module.css';

export interface TabItem {
  id: string;
  label: string;
}

interface TabsProps {
  items: readonly TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div className={cn(styles.groupLayout, className)} role="tablist">
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              styles.button,
              active
                ? styles.buttonActive
                : styles.buttonDefault,
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
