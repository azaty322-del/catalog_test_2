'use client';

import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './Checkbox.module.css';

interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
}

export function Checkbox({ checked, indeterminate, onChange, label, className }: CheckboxProps) {
  const filled = checked || indeterminate;

  return (
    <label className={cn(styles.label, className)}>
      <span
        className={cn(
          styles.groupLayout,
          filled ? styles.itemActive : styles.itemDefault,
        )}
      >
        {indeterminate ? <Minus size={14} /> : checked ? <Check size={14} /> : null}
      </span>
      <input
        type="checkbox"
        className={styles.visuallyHidden}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}
