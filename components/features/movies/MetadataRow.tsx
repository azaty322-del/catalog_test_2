import styles from './MetadataRow.module.css';
interface MetadataItem {
  label: string;
  value: string;
}

export function MetadataTable({ items }: { items: MetadataItem[] }) {
  return (
    <dl className={styles.dl}>
      {items.map((item) => (
        <div
          key={item.label}
          className={styles.groupLayout}
        >
          <dt className={styles.dt}>{item.label}</dt>
          <dd className={styles.dd}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
