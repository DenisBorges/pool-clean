import styles from './StackedBar.module.css';

export interface Segment {
  id: string;
  value: number;
  color: string;
}

/** Decorativa: os valores aparecem em texto ao lado. */
export function StackedBar({ segments, thin }: { segments: Segment[]; thin?: boolean }) {
  return (
    <span className={`${styles.bar} ${thin ? styles.thin : ''}`} aria-hidden="true">
      {segments
        .filter((segment) => segment.value > 0)
        .map((segment) => (
          <span key={segment.id} style={{ flexGrow: segment.value, background: segment.color }} />
        ))}
    </span>
  );
}
