import type { Cycle, CustomProduct, ProductCatalog } from '../../domain/types';
import { CycleBlock } from './CycleBlock';
import styles from './TotalCard.module.css';

interface Props {
  cycles: Cycle[];
  catalog: ProductCatalog;
  customProducts: CustomProduct[];
}

export function ByCycle({ cycles, catalog, customProducts }: Props) {
  return (
    <div className={styles.blocks}>
      {cycles.map((cycle) => (
        <CycleBlock
          key={cycle.id}
          cycle={cycle}
          catalog={catalog}
          customProducts={customProducts}
        />
      ))}
    </div>
  );
}
