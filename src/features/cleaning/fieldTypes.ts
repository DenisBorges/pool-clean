import type { Source } from '../../domain/suggestions';
import type { CycleLine } from '../../domain/totals';
import type { Cycle, ProductCatalog } from '../../domain/types';

export interface FieldProps {
  cycle: Cycle;
  catalog: ProductCatalog;
  previous: Source[];
  line: CycleLine;
  /** Como citar o ciclo de onde a sugestão veio. */
  label: (source: Source) => string;
}
