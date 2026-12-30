import type { ReactNode } from 'react';
import { useAppStoreApi } from '../../application/storeContext';
import { parseDecimal } from '../../domain/parseDecimal';
import { pricePerKgOrLitre, UNITS } from '../../domain/products';
import type { ProductPackage } from '../../domain/types';
import { formatMoney } from '../../shared/lib/format';
import { Select } from '../../shared/ui/Select';
import { TextField } from '../../shared/ui/TextField';
import styles from './Products.module.css';

const UNIT_OPTIONS = UNITS.map((unit) => ({ value: unit, label: unit }));

interface Props {
  id: string;
  title: string;
  pack: ProductPackage;
  /** nome e exclusão dos produtos criados pela pessoa */
  children?: ReactNode;
}

export function ProductRow({ id, title, pack, children }: Props) {
  const store = useAppStoreApi();
  const change = (patch: Partial<ProductPackage>) => store.getState().setProduct(id, patch);
  const unitPrice = pricePerKgOrLitre(pack);
  const noteId = `${id}-unit-price`;
  const isInvalid = (text: string) => Number.isNaN(parseDecimal(text));

  return (
    <fieldset className={styles.row}>
      <legend>{title}</legend>
      {children}
      <div className={styles.fields}>
        <TextField
          id={`${id}-price`}
          label="Preço (R$)"
          placeholder="0,00"
          inputMode="decimal"
          value={pack.price}
          invalid={isInvalid(pack.price)}
          aria-describedby={noteId}
          onChange={(price) => change({ price })}
        />
        <TextField
          id={`${id}-size`}
          label="Tamanho da embalagem"
          placeholder="Ex.: 2"
          inputMode="decimal"
          value={pack.size}
          invalid={isInvalid(pack.size)}
          aria-describedby={noteId}
          onChange={(size) => change({ size })}
        />
        <Select
          id={`${id}-unit`}
          label="Unidade"
          value={pack.unit}
          options={UNIT_OPTIONS}
          onChange={(unit) => change({ unit })}
        />
      </div>
      <p id={noteId} className={unitPrice.status === 'invalid' ? styles.error : styles.note}>
        {unitPrice.status === 'ok' && `${formatMoney(unitPrice.value)} por ${unitPrice.per}`}
        {unitPrice.status === 'incomplete' && 'Preencha preço e tamanho'}
        {unitPrice.status === 'invalid' && 'Digite só números'}
      </p>
    </fieldset>
  );
}
