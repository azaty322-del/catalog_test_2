import { Film } from 'lucide-react';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.groupLayout}>
      <Film size={32} className={styles.film} strokeWidth={1.5} />
      <p className={styles.description}>{title}</p>
      {description && <p className={styles.description2}>{description}</p>}
      {action && <div className={styles.content}>{action}</div>}
    </div>
  );
}
