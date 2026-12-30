import { memo, useRef, type MouseEvent } from 'react';
import type { CleaningListItem } from '../../domain/cleaningList';
import { displayName } from '../../domain/products';
import { formatDate, formatMoney, plural } from '../../shared/lib/format';
import { Button } from '../../shared/ui/Button';
import styles from './History.module.css';

const DOUBLE_CLICK_MS = 500;

interface Props {
  item: CleaningListItem;
  selected: boolean;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
}

export const CleaningRow = memo(function CleaningRow({ item, selected, onSelect, onOpen }: Props) {
  const { cleaning, cycleCount, totals } = item;
  const lastClick = useRef(-Infinity);

  const created = formatDate(cleaning.createdAt);
  const closed = cleaning.closedAt === null ? null : formatDate(cleaning.closedAt);
  const period = closed && closed !== created ? `${created} a ${closed}` : created;

  // Contagem própria porque o evento dblclick não é confiável em telas de toque.
  const handleClick = (event: MouseEvent<HTMLLIElement>) => {
    if ((event.target as Element).closest('button')) return;
    if (event.timeStamp - lastClick.current <= DOUBLE_CLICK_MS) return onOpen(cleaning.id);
    lastClick.current = event.timeStamp;
    onSelect(cleaning.id);
  };

  return (
    <li className={`${styles.row} ${selected ? styles.selected : ''}`} onClick={handleClick}>
      <div className={styles.info}>
        <h2>
          {displayName(cleaning.name)}
          {cleaning.closedAt === null && <span className={styles.tag}>Em andamento</span>}
        </h2>
        <p className={styles.details}>
          {period}, {plural(cycleCount, 'ciclo', 'ciclos')}. Produtos{' '}
          {formatMoney(totals.productsOnly)}, mão de obra {formatMoney(totals.labor)}
        </p>
        {totals.pendingCount > 0 && <p className={styles.pending}>Falta corrigir um campo</p>}
      </div>
      <strong className={`${styles.total} tabular`}>{formatMoney(totals.total)}</strong>
      <Button onClick={() => onOpen(cleaning.id)}>Abrir</Button>
    </li>
  );
});
