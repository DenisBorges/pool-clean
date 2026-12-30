import type { ComponentProps, ReactNode } from 'react';
import styles from './Field.module.css';

type Props = Omit<ComponentProps<'input'>, 'onChange' | 'prefix'> & {
  id: string;
  label: ReactNode;
  hideLabel?: boolean;
  invalid?: boolean;
  prefix?: string;
  onChange: (value: string) => void;
};

export function TextField({
  id,
  label,
  hideLabel,
  invalid,
  prefix,
  onChange,
  className = '',
  ...props
}: Props) {
  return (
    <div className={`${styles.field} ${className}`}>
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : styles.label}>
        {label}
      </label>
      <div className={styles.row}>
        {prefix && (
          <span className={styles.prefix} aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          autoComplete="off"
          className={styles.control}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
          {...props}
        />
      </div>
    </div>
  );
}
