import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import styles from './Input.module.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, className, id, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={styles.content}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}
      <div className={styles.content2}>
        {icon && (
          <span className={styles.content3}>
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            styles.input,
            styles.input2,
            Boolean(icon) && styles.inputModifier,
            error ? styles.inputActive : styles.inputDefault,
            className,
          )}
          aria-invalid={error ? true : undefined}
          {...props}
        />
      </div>
      {error ? (
        <p className={styles.description}>{error}</p>
      ) : hint ? (
        <p className={styles.description2}>{hint}</p>
      ) : null}
    </div>
  );
});
