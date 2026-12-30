import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { selectAllCycles, selectCleaning } from '../../application/selectors';
import { useAppStore, useAppStoreApi } from '../../application/storeContext';
import { cyclesOf } from '../../domain/factories';
import { displayName } from '../../domain/products';
import { Button } from '../../shared/ui/Button';
import styles from './Cleaning.module.css';
import { CleaningHeader } from './CleaningHeader';
import { CycleForm } from './CycleForm';
import { TotalCard } from './TotalCard';

export function CleaningPage() {
  const { cleaningId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const data = useAppStore((state) => state.data);
  const draft = useAppStore((state) => state.draft);
  const store = useAppStoreApi();
  const navigate = useNavigate();
  const [focusCycle, setFocusCycle] = useState<string | null>(null);

  const cleaning = selectCleaning(data, draft, cleaningId);
  const allCycles = useMemo(() => selectAllCycles(data, draft), [data, draft]);
  const cycles = useMemo(() => cyclesOf(allCycles, cleaningId), [allCycles, cleaningId]);
  const names = useMemo(
    () => new Map(data.cleanings.map((item) => [item.id, displayName(item.name)])),
    [data.cleanings],
  );

  useEffect(() => () => store.getState().leaveCleaning(cleaningId), [store, cleaningId]);

  const cycle = cycles.find((item) => item.id === params.get('ciclo')) ?? cycles[0];
  if (!cleaning || !cycle) return <Navigate to="/historico" replace />;

  const select = (id: string) => {
    setFocusCycle(null);
    setParams({ ciclo: id }, { replace: true });
  };
  const addCycle = () => {
    const id = store.getState().addCycle(cleaning.id);
    if (!id) return;
    setFocusCycle(id);
    setParams({ ciclo: id }, { replace: true });
  };
  const deleteCleaning = () => {
    store.getState().deleteCleaning(cleaning.id);
    void navigate('/historico', { replace: true });
  };

  return (
    <>
      <CleaningHeader
        cleaning={cleaning}
        cycles={cycles}
        selectedId={cycle.id}
        isNew={draft?.cleaning.id === cleaning.id}
        onSelect={select}
        onAddCycle={addCycle}
      />
      <div className={`container ${styles.columns}`}>
        <div
          id="cycle-panel"
          role="tabpanel"
          aria-labelledby={`tab-${cycle.id}`}
          className={styles.formColumn}
        >
          <CycleForm
            key={cycle.id}
            cycle={cycle}
            allCycles={allCycles}
            catalog={data.products}
            customProducts={data.customProducts}
            cleaningNames={names}
            focusFirst={focusCycle === cycle.id}
            onDeleted={select}
          />
          <div className={styles.cleaningActions}>
            <Button variant="danger" onClick={deleteCleaning}>
              Excluir limpeza
            </Button>
            {cleaning.closedAt !== null && (
              <Button onClick={() => store.getState().reopenCleaning(cleaning.id)}>
                Reabrir limpeza
              </Button>
            )}
          </div>
        </div>
        <TotalCard
          cleaning={cleaning}
          cycles={cycles}
          catalog={data.products}
          customProducts={data.customProducts}
        />
      </div>
    </>
  );
}
