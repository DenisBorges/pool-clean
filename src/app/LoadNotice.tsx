import { useAppStore, useAppStoreApi } from '../application/storeContext';
import { Button } from '../shared/ui/Button';
import styles from './AppLayout.module.css';

export function LoadNotice() {
  const issue = useAppStore((state) => state.loadIssue);
  const store = useAppStoreApi();
  if (!issue) return null;

  return (
    <div className={`container ${styles.notice}`} role="alert">
      {issue.type === 'corrupted' && (
        <>
          <p>
            Não consegui ler os dados salvos neste navegador. Guardei uma cópia e abri o app vazio.
          </p>
          <Button onClick={() => store.getState().downloadCorrupted()}>Baixar cópia</Button>
        </>
      )}
      {issue.type === 'newer-version' && (
        <>
          <p>Os dados foram salvos por uma versão mais nova do app. Recarregue a página.</p>
          <Button onClick={() => window.location.reload()}>Recarregar</Button>
        </>
      )}
      {issue.type === 'unavailable' && (
        <p>O navegador bloqueou o armazenamento. O app funciona, mas nada será salvo.</p>
      )}
    </div>
  );
}
