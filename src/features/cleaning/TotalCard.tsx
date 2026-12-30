import { useMemo, useState } from 'react';
import { useAppStoreApi } from '../../application/storeContext';
import { displayName } from '../../domain/products';
import { cleaningSummary } from '../../domain/summaryText';
import { cleaningTotals } from '../../domain/totals';
import type { Cleaning, Cycle, CustomProduct, ProductCatalog } from '../../domain/types';
import { formatMoney } from '../../shared/lib/format';
import { Button } from '../../shared/ui/Button';
import { SegmentedControl } from '../../shared/ui/SegmentedControl';
import { ByCycle } from './ByCycle';
import { ByProduct } from './ByProduct';
import styles from './TotalCard.module.css';

const VIEWS = [
  { value: 'product', label: 'Por produto' },
  { value: 'cycle', label: 'Por ciclo' },
] as const;

interface Props {
  cleaning: Cleaning;
  cycles: Cycle[];
  catalog: ProductCatalog;
  customProducts: CustomProduct[];
}

export function TotalCard({ cleaning, cycles, catalog, customProducts }: Props) {
  const store = useAppStoreApi();
  const [view, setView] = useState<'product' | 'cycle'>('product');
  const totals = useMemo(() => cleaningTotals(cycles, catalog), [cycles, catalog]);
  const pending = totals.pendingCount;

  const copy = () =>
    void store
      .getState()
      .copyText(cleaningSummary(cleaning, cycles, catalog, formatMoney, customProducts));

  return (
    <aside className={styles.card} aria-label="Total">
      <h2 className={styles.title}>Total de {displayName(cleaning.name)}</h2>
      <p className={`${styles.total} tabular`} aria-live="polite">
        {formatMoney(totals.total)}
      </p>
      {pending > 0 && (
        <p className={styles.pending}>
          Total incompleto:{' '}
          {pending === 1
            ? '1 campo precisa de correção.'
            : `${pending} campos precisam de correção.`}
        </p>
      )}
      <SegmentedControl label="Detalhar total" value={view} options={VIEWS} onChange={setView} />
      {/* Os dois ficam montados para os blocos abertos continuarem abertos. */}
      <div hidden={view !== 'product'}>
        <ByProduct byItem={totals.byItem} customProducts={customProducts} />
      </div>
      <div hidden={view !== 'cycle'}>
        <ByCycle cycles={cycles} catalog={catalog} customProducts={customProducts} />
      </div>
      <div className={styles.footer}>
        <p className="tabular">Só produtos: {formatMoney(totals.productsOnly)}</p>
        <Button variant="primary" onClick={copy}>
          Copiar resumo
        </Button>
      </div>
    </aside>
  );
}
