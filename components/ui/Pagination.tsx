'use client';

import { cn } from '@/lib/utils';
import styles from './Pagination.module.css';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  labels: { previous: string; next: string; nav: string };
}

/** Формирует ряд страниц с многоточием: 1 2 3 … 8 */
function buildPages(page: number, totalPages: number): Array<number | 'gap'> {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  const sorted = Array.from(pages).filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const result: Array<number | 'gap'> = [];
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) result.push('gap');
    result.push(p);
  });
  return result;
}

export function Pagination({ page, totalPages, onPageChange, labels }: PaginationProps) {
  if (totalPages <= 1) return null;

  /**
   * Базовый класс намеренно не задаёт фон: если оставить здесь bg-white,
   * он конфликтует с bg-primary активной страницы. При равной специфичности
   * побеждает тот класс, который идёт позже в сгенерированном CSS, а не в строке,
   * поэтому фон задаётся явно в каждом состоянии.
   */
  const cell =
    styles.pageButton;

  return (
    <nav className={styles.navigation} aria-label={labels.nav}>
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className={cn(cell, styles.button)}
      >
        {labels.previous}
      </button>

      {buildPages(page, totalPages).map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className={styles.content}>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              cell,
              item === page
                ? styles.buttonActive
                : styles.buttonDefault,
            )}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        className={cn(cell, styles.button)}
      >
        {labels.next}
      </button>
    </nav>
  );
}
