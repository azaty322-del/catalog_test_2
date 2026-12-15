import { cn } from '@/lib/utils';
import styles from './Skeleton.module.css';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn(styles.content, className)} />;
}

export function MovieCardSkeleton() {
  return (
    <div className={styles.content2}>
      <Skeleton className={styles.skeleton} />
      <Skeleton className={styles.skeleton2} />
      <Skeleton className={styles.skeleton3} />
    </div>
  );
}
