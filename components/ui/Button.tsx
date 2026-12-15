import Link from 'next/link';
import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'large' | 'medium' | 'small';

const variants: Record<ButtonVariant, string> = {
  primary:
    styles.primary,
  secondary:
    styles.secondary,
  ghost:
    styles.ghost,
};

const sizes: Record<ButtonSize, string> = {
  large: styles.large,
  medium: styles.medium,
  small: styles.small,
};

const base =
  styles.button;

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
  className?: string;
}

export interface ButtonProps
  extends CommonProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'large', fullWidth, className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        base,
        variants[variant],
        sizes[size],
        variant === 'ghost' && styles.buttonModifier,
        fullWidth && styles.buttonModifier2,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});

interface ButtonLinkProps extends CommonProps {
  href: string;
}

export function ButtonLink({
  href,
  variant = 'primary',
  size = 'large',
  fullWidth,
  className,
  children,
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        base,
        variants[variant],
        sizes[size],
        variant === 'ghost' && styles.buttonModifier,
        fullWidth && styles.buttonModifier2,
        className,
      )}
    >
      {children}
    </Link>
  );
}
