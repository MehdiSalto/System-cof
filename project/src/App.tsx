import { AppProvider, useApp } from './contexts/AppContext';
import RoleSelection from './pages/RoleSelection';
import PreparationLogin from './pages/PreparationLogin';
import ManagerLogin from './pages/ManagerLogin';
import WaiterPage from './pages/WaiterPage';
import PreparationPage from './pages/PreparationPage';
import ManagerPage from './pages/ManagerPage';

function AppRouter() {
  const { role, sessionId } = useApp();

  if (!role) return <RoleSelection />;

  if (role === 'waiter' && sessionId) return <WaiterPage />;
  if (role === 'preparation') {
    if (!sessionId) return <PreparationLogin />;
    return <PreparationPage />;
  }
  if (role === 'manager') {
    if (!sessionId) return <ManagerLogin />;
    return <ManagerPage />;
  }

  return <RoleSelection />;
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
