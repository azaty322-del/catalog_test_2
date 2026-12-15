import { cn } from '@/lib/utils';
import styles from './Badge.module.css';

type Tone = 'neutral' | 'primary' | 'success' | 'danger';

const tones: Record<Tone, string> = {
  neutral: styles.neutral,
  primary: styles.primary,
  success: styles.success,
  danger: styles.danger,
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        styles.groupLayout,
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
