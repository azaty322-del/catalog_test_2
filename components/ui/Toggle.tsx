'use client';

import { cn } from '@/lib/utils';
import styles from './Toggle.module.css';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}

export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <label className={styles.label}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          styles.button,
          checked ? styles.buttonActive : styles.buttonDefault,
        )}
      >
        <span
          className={cn(
            styles.pill,
            checked ? styles.itemActive : styles.itemDefault,
          )}
        />
      </button>
      {label && <span>{label}</span>}
    </label>
  );
}
