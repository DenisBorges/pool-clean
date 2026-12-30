import { useAppStoreApi } from '../../application/storeContext';
import { NAME_MAX_LENGTH } from '../../domain/products';
import type { CustomProduct, ProductPackage } from '../../domain/types';
import { Button } from '../../shared/ui/Button';
import { TextField } from '../../shared/ui/TextField';
import { ProductRow } from './ProductRow';
import styles from './Products.module.css';

interface Props {
  product: CustomProduct;
  pack: ProductPackage;
  autoFocus: boolean;
}

export function CustomProductRow({ product, pack, autoFocus }: Props) {
  const store = useAppStoreApi();

  return (
    <ProductRow id={product.id} title={product.name.trim() || 'Novo produto'} pack={pack}>
      <div className={styles.nameRow}>
        <TextField
          id={`${product.id}-name`}
          className={styles.name}
          label="Nome do produto"
          placeholder="Ex.: Algicida"
          maxLength={NAME_MAX_LENGTH}
          autoFocus={autoFocus}
          value={product.name}
          onChange={(name) => store.getState().renameProduct(product.id, name)}
        />
        <Button variant="danger" onClick={() => store.getState().removeProduct(product.id)}>
          Excluir produto
        </Button>
      </div>
    </ProductRow>
  );
}
