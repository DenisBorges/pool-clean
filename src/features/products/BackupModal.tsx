import { useRef, useState } from 'react';
import { useAppStoreApi } from '../../application/storeContext';
import type { AppData } from '../../domain/types';
import { plural } from '../../shared/lib/format';
import { Button } from '../../shared/ui/Button';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { Modal } from '../../shared/ui/Modal';
import styles from './Products.module.css';

const MAX_SIZE = 5 * 1024 * 1024;
const INVALID_FILE = 'Este arquivo não é um backup válido. Nada foi alterado.';

export function BackupModal({ onClose }: { onClose: () => void }) {
  const store = useAppStoreApi();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [invalid, setInvalid] = useState(false);

  const read = async (file: File) => {
    setInvalid(false);
    const text = file.size <= MAX_SIZE ? await file.text().catch(() => null) : null;
    const data = text === null ? null : store.getState().readBackup(text);
    if (data) setPending(data);
    else setInvalid(true);
  };

  return (
    <Modal title="Backup dos dados" onClose={onClose}>
      <div className={styles.backup}>
        <p>
          Seus dados ficam só neste navegador. Baixe um backup de vez em quando para não perder
          nada.
        </p>
        <ul className={styles.limits}>
          <li>Os dados não passam de um aparelho ou navegador para outro.</li>
          <li>Limpar os dados do navegador apaga tudo.</li>
          <li>
            Cada endereço tem seus próprios dados. Use sempre o mesmo e baixe um backup antes de
            trocar.
          </li>
          <li>
            O Safari pode apagar dados de sites sem uso por alguns dias. Instalar na tela inicial e
            fazer backup reduz o risco.
          </li>
        </ul>
        <div className={styles.actions}>
          <Button onClick={() => store.getState().downloadBackup()}>Baixar backup</Button>
          <Button onClick={() => input.current?.click()}>Importar backup</Button>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            className="visually-hidden"
            tabIndex={-1}
            aria-label="Arquivo de backup"
            onChange={(event) => {
              const file = event.target.files?.[0];
              // Zerar permite escolher o mesmo arquivo de novo.
              event.target.value = '';
              if (file) void read(file);
            }}
          />
        </div>
        {invalid && (
          <p className={styles.error} role="alert">
            {INVALID_FILE}
          </p>
        )}
        {pending && (
          <ConfirmDialog
            message={`Importar ${plural(pending.cleanings.length, 'limpeza', 'limpezas')}? Isso substitui os dados que estão neste navegador.`}
            confirmLabel="Importar"
            onCancel={() => setPending(null)}
            onConfirm={() => {
              store.getState().importData(pending);
              // Fecha para o aviso com "Desfazer" ficar acessível.
              onClose();
            }}
          />
        )}
      </div>
    </Modal>
  );
}
