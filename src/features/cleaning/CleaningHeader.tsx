import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAppStoreApi } from '../../application/storeContext';
import { NAME_MAX_LENGTH } from '../../domain/products';
import type { Cleaning, Cycle } from '../../domain/types';
import { formatDate } from '../../shared/lib/format';
import { Button } from '../../shared/ui/Button';
import { TextField } from '../../shared/ui/TextField';
import styles from './Header.module.css';
import { CycleTabs } from './CycleTabs';

interface Props {
  cleaning: Cleaning;
  cycles: Cycle[];
  selectedId: string;
  isNew: boolean;
  onSelect: (id: string) => void;
  onAddCycle: () => void;
}

export function CleaningHeader(props: Props) {
  const { cleaning, cycles, selectedId, isNew, onSelect, onAddCycle } = props;
  const store = useAppStoreApi();
  const navigate = useNavigate();
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Só ao abrir: depois da primeira edição a limpeza deixa de ser nova.
    if (store.getState().draft?.cleaning.id === cleaning.id) nameRef.current?.select();
  }, [store, cleaning.id]);

  const close = () => {
    if (store.getState().closeCleaning(cleaning.id)) void navigate('/historico');
  };

  return (
    <div className={styles.band}>
      <div className="container">
        <Link to="/historico" className={styles.back}>
          ‹ Voltar ao histórico
        </Link>
        <h1 className="visually-hidden">Limpeza</h1>
        <div className={styles.titleRow}>
          <TextField
            ref={nameRef}
            id="cleaning-name"
            className={styles.name}
            label="Limpeza"
            placeholder="Nome da limpeza ou do cliente"
            maxLength={NAME_MAX_LENGTH}
            value={cleaning.name}
            autoFocus={isNew}
            onChange={(name) => store.getState().renameCleaning(cleaning.id, name)}
          />
          {cleaning.closedAt === null && (
            <Button variant="primary" onClick={close}>
              Encerrar
            </Button>
          )}
        </div>
        {cleaning.closedAt !== null && (
          <p className={styles.closed}>
            Encerrada em {formatDate(cleaning.closedAt)}. O que você mudar aqui é salvo no
            histórico.
          </p>
        )}
        <CycleTabs
          cycles={cycles}
          selectedId={selectedId}
          onSelect={onSelect}
          onAddCycle={onAddCycle}
        />
      </div>
    </div>
  );
}
