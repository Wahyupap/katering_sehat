import { AdminShell } from './components/AdminShell';
import { AuthScreen } from './components/AuthScreen';
import { CustomerShell } from './components/CustomerShell';
import { PosProvider, usePos } from './context/PosContext';

function AppRouter() {
  const { currentUser } = usePos();

  if (!currentUser) {
    return <AuthScreen />;
  }

  if (currentUser.role === 'admin') {
    return <AdminShell />;
  }

  return <CustomerShell />;
}

export default function App() {
  return (
    <PosProvider>
      <AppRouter />
    </PosProvider>
  );
}
