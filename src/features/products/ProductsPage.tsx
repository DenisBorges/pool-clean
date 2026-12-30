import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAppStore, useAppStoreApi } from '../../application/storeContext';
import { emptyPackage, ITEM_NAMES, PRODUCT_IDS } from '../../domain/products';
import { Button } from '../../shared/ui/Button';
import { BackupModal } from './BackupModal';
import { CustomProductRow } from './CustomProductRow';
import { ProductRow } from './ProductRow';
import styles from './Products.module.css';

export function ProductsPage() {
  const products = useAppStore((state) => state.data.products);
  const customProducts = useAppStore((state) => state.data.customProducts);
  const store = useAppStoreApi();
  const [addedId, setAddedId] = useState<string | null>(null);
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [backupOpen, setBackupOpen] = useState(false);

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.heading}>
        <h1>Produtos e preços</h1>
        <Button onClick={() => setBackupOpen(true)}>Backup dos dados</Button>
      </div>
      <p className={styles.intro}>
        Preencha uma vez com o que você pagou e o tamanho da embalagem. Os ciclos usam estes valores
        para calcular o custo.
      </p>
      {PRODUCT_IDS.map((id) => (
        <ProductRow key={id} id={id} title={ITEM_NAMES[id]} pack={products[id]} />
      ))}
      {customProducts
        .filter((product) => !product.archived)
        .map((product) => (
          <CustomProductRow
            key={product.id}
            product={product}
            pack={products[product.id] ?? emptyPackage()}
            autoFocus={product.id === addedId}
          />
        ))}
      <Button className={styles.exit} onClick={() => setAddedId(store.getState().addProduct())}>
        + Adicionar produto
      </Button>
      <Button
        variant="primary"
        className={styles.exit}
        onClick={() => void navigate(from ?? '/historico')}
      >
        {from ? 'Voltar à limpeza' : 'Ir para o histórico'}
      </Button>
      {backupOpen && <BackupModal onClose={() => setBackupOpen(false)} />}
    </div>
  );
}
