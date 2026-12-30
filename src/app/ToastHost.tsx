import { useNavigate } from 'react-router';
import { useAppStore, useAppStoreApi } from '../application/storeContext';
import { Toast } from '../shared/ui/Toast';
import styles from './AppLayout.module.css';

export function ToastHost() {
  const toast = useAppStore((state) => state.toast);
  const store = useAppStoreApi();
  const navigate = useNavigate();

  const undo = () => {
    const target = store.getState().undo();
    if (!target) return;
    const query = target.cycleId ? `?ciclo=${target.cycleId}` : '';
    void navigate(`/limpezas/${target.cleaningId}${query}`);
  };

  return (
    <div className={styles.toasts} role="status">
      {toast && (
        <Toast
          key={toast.key}
          message={toast.message}
          duration={toast.undo ? 9000 : 3000}
          {...(toast.undo ? { actionLabel: 'Desfazer', onAction: undo } : {})}
          onDismiss={() => store.getState().dismissToast()}
        />
      )}
    </div>
  );
}
