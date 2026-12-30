import { itemIds, itemName } from '../../domain/products';
import type { CustomProduct } from '../../domain/types';
import { formatMoney } from '../../shared/lib/format';
import { StackedBar } from '../../shared/ui/StackedBar';
import { itemColor } from './itemColor';
import styles from './TotalCard.module.css';

interface Props {
  byItem: Record<string, number>;
  customProducts: CustomProduct[];
}

export function ByProduct({ byItem, customProducts }: Props) {
  // Produto excluído só entra se pesar neste total.
  const shown = customProducts.filter((item) => !item.archived || (byItem[item.id] ?? 0) > 0);
  const items = itemIds(shown).map((id) => ({
    id,
    value: byItem[id] ?? 0,
    color: itemColor(id, customProducts),
  }));

  return (
    <div className={styles.section}>
      <StackedBar segments={items} />
      <ul className={styles.list}>
        {items.map(({ id, value, color }) => (
          <li key={id} className={styles.item}>
            <span className={styles.dot} style={{ background: color }} aria-hidden="true" />
            <span className={styles.itemName}>{itemName(id, customProducts)}</span>
            <span className="tabular">{formatMoney(value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
