'use client';

import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './Tag.module.css';

interface TagProps {
  children: React.ReactNode;
  active?: boolean;
  onRemove?: () => void;
  onClick?: () => void;
  className?: string;
  removeLabel?: string;
}

export function Tag({ children, active, onRemove, onClick, className, removeLabel = 'Remove' }: TagProps) {
  const interactive = Boolean(onClick);

  return (
    <span
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={cn(
        styles.pill,
        active
          ? styles.itemActive
          : styles.itemDefault,
        interactive && styles.itemModifier,
        className,
      )}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          aria-label={removeLabel}
          className={styles.button}
        >
          <X size={14} />
        </button>
      )}
    </span>
  );
}
