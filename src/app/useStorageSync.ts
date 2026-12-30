import { useEffect } from 'react';
import type { AppDataRepository } from '../application/ports';
import type { AppStore } from '../application/createAppStore';

const isEditing = () => document.activeElement?.matches('input, select, textarea') ?? false;

/** Grava antes de a página sumir e acompanha mudanças feitas em outra aba. */
export function useStorageSync(store: AppStore, repository: AppDataRepository) {
  useEffect(() => {
    const flush = () => store.getState().flush();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };

    let waiting = false;
    const reload = () => {
      if (isEditing()) return;
      waiting = false;
      document.removeEventListener('focusout', onFocusOut);
      store.getState().reload();
    };
    // O próximo campo só recebe o foco depois do focusout.
    const onFocusOut = () => setTimeout(reload);
    const unsubscribe = repository.subscribe(() => {
      if (!isEditing()) return reload();
      if (waiting) return;
      waiting = true;
      document.addEventListener('focusout', onFocusOut);
    });

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      unsubscribe();
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
    };
  }, [store, repository]);
}
