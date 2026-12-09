import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';

const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const FarmerDashboardPage = lazy(() =>
  import('./pages/FarmerDashboardPage').then((m) => ({ default: m.FarmerDashboardPage })),
);
const FpoDashboardPage = lazy(() =>
  import('./pages/FpoDashboardPage').then((m) => ({ default: m.FpoDashboardPage })),
);
const BuyerDashboardPage = lazy(() =>
  import('./pages/BuyerDashboardPage').then((m) => ({ default: m.BuyerDashboardPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Suspense
            fallback={
              <div className="status-box" role="status">
                Loading page...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/farmer" element={<FarmerDashboardPage />} />
              <Route path="/fpo" element={<FpoDashboardPage />} />
              <Route path="/buyer" element={<BuyerDashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
