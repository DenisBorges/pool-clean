import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAppStore, useAppStoreApi } from '../../application/storeContext';
import { listCleanings, searchCleanings } from '../../domain/cleaningList';
import { formatDate } from '../../shared/lib/format';
import { Button } from '../../shared/ui/Button';
import { CleaningRow } from './CleaningRow';
import styles from './History.module.css';
import { SearchField } from './SearchField';

export function HistoryPage() {
  const data = useAppStore((state) => state.data);
  const store = useAppStoreApi();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const items = useMemo(() => listCleanings(data), [data]);
  const visible = useMemo(() => searchCleanings(items, query, formatDate), [items, query]);

  const open = useCallback((id: string) => void navigate(`/limpezas/${id}`), [navigate]);

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.heading}>
        <h1>Histórico de limpezas</h1>
        <Button variant="primary" onClick={() => open(store.getState().startCleaning())}>
          + Adicionar limpeza
        </Button>
      </div>
      {items.length === 0 ? (
        <p>
          Nenhuma limpeza ainda. Adicione a primeira para lançar os ciclos; quando encerrar, ela
          fica guardada aqui.
        </p>
      ) : (
        <>
          <SearchField value={query} onChange={setQuery} />
          {visible.length === 0 && <p>Nenhuma limpeza encontrada com essa busca.</p>}
          <ul className={styles.list}>
            {visible.map((item) => (
              <CleaningRow
                key={item.cleaning.id}
                item={item}
                selected={selected === item.cleaning.id}
                onSelect={setSelected}
                onOpen={open}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
