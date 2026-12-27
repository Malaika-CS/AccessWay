import { Navigate, useLocation } from 'react-router-dom';
import { useAppData } from '../../context/AppDataContext.jsx';

export function RequireAuth({ children }) {
  const { session } = useAppData();
  const location = useLocation();
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}
