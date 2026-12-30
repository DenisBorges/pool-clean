import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useAppStoreApi } from '../application/storeContext';
import { Button } from '../shared/ui/Button';
import styles from './AppLayout.module.css';

export function UpdatePrompt() {
  const store = useAppStoreApi();
  const [available, setAvailable] = useState(false);
  const accepted = useRef(false);
  const activated = useRef(false);
  const update = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    update.current = registerSW({
      onNeedRefresh: () => setAvailable(true),
      // Se outra aba atualizou, esta só recarrega quando a pessoa pedir.
      onNeedReload: () => {
        if (accepted.current) window.location.reload();
        else {
          activated.current = true;
          setAvailable(true);
        }
      },
    });
  }, []);

  if (!available) return null;

  const apply = () => {
    accepted.current = true;
    store.getState().flush();
    if (activated.current) window.location.reload();
    else void update.current?.();
  };

  return (
    <div className={`container ${styles.notice}`} role="alert">
      <p>Nova versão disponível</p>
      <Button variant="primary" onClick={apply}>
        Atualizar
      </Button>
    </div>
  );
}
