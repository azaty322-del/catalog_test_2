import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './Alert.module.css';

interface AlertProps {
  tone?: 'error' | 'success';
  title: string;
  description?: string;
  className?: string;
}

export function Alert({ tone = 'error', title, description, className }: AlertProps) {
  const isError = tone === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role="alert"
      className={cn(
        styles.groupLayout,
        isError ? styles.itemActive : styles.itemDefault,
        className,
      )}
    >
      <Icon size={18} className={cn(styles.icon, isError ? styles.iconActive : styles.iconDefault)} />
      <div>
        <p className={cn(styles.description, isError ? styles.iconActive : styles.iconDefault)}>
          {title}
        </p>
        {description && <p className={styles.description2}>{description}</p>}
      </div>
    </div>
  );
}
