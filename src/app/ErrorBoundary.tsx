import { Component, type ReactNode } from 'react';
import { saveFile } from '../infrastructure/download';
import { readRawStorage } from '../infrastructure/storage/LocalStorageRepository';
import { Button } from '../shared/ui/Button';

function downloadRaw() {
  const raw = readRawStorage();
  if (raw !== null) saveFile('custo-piscina-backup.json', raw);
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container" role="alert">
        <p>Algo deu errado. Seus dados continuam salvos neste navegador.</p>
        <p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Recarregar
          </Button>{' '}
          <Button onClick={downloadRaw}>Baixar backup</Button>
        </p>
      </div>
    );
  }
}
