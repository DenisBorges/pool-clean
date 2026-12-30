import type { SaveStatus as Status } from '../../application/createAppStore';
import styles from './SaveStatus.module.css';

const MESSAGES: Record<Status, string> = {
  idle: 'Os dados ficam só neste navegador.',
  saving: 'Salvando…',
  saved: 'Tudo salvo neste navegador.',
  error: 'Não consegui salvar neste navegador. Baixe um backup para não perder os dados.',
};

export function SaveStatus({ status }: { status: Status }) {
  return (
    <p className={status === 'error' ? styles.error : styles.status} data-status={status}>
      {MESSAGES[status]}
    </p>
  );
}
