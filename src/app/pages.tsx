import { Link, Navigate } from 'react-router';
import { selectHasCompleteProduct } from '../application/selectors';
import { useAppStore } from '../application/storeContext';

export function HomeRedirect() {
  const ready = useAppStore((state) => selectHasCompleteProduct(state.data));
  return <Navigate to={ready ? '/historico' : '/produtos'} replace />;
}

export function NotFoundPage() {
  return (
    <div className="container">
      <h1>Página não encontrada.</h1>
      <p>
        <Link to="/historico">Ir para o histórico</Link>
      </p>
    </div>
  );
}
