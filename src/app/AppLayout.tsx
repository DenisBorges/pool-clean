import { Link, Outlet, useLocation } from 'react-router';
import { useAppStore } from '../application/storeContext';
import { SaveStatus } from '../shared/ui/SaveStatus';
import styles from './AppLayout.module.css';
import { LoadNotice } from './LoadNotice';
import { ToastHost } from './ToastHost';
import { UpdatePrompt } from './UpdatePrompt';

export function AppLayout() {
  const { pathname } = useLocation();
  const saveStatus = useAppStore((state) => state.saveStatus);
  const inHistory = pathname.startsWith('/historico') || pathname.startsWith('/limpezas/');

  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles.bar}`}>
          <p className={styles.title}>Custo da piscina</p>
          <nav aria-label="Principal" className={styles.nav}>
            <Link to="/historico" aria-current={inHistory ? 'page' : undefined}>
              Histórico
            </Link>
            <Link to="/produtos" aria-current={pathname === '/produtos' ? 'page' : undefined}>
              Produtos
            </Link>
          </nav>
        </div>
      </header>
      <UpdatePrompt />
      <LoadNotice />
      <main className={styles.main}>
        <Outlet />
      </main>
      <footer className={`container ${styles.footer}`}>
        <SaveStatus status={saveStatus} />
      </footer>
      <ToastHost />
    </>
  );
}
