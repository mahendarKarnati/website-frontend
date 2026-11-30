import { lazy, Suspense, useContext } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { accountHome, AuthContext } from './AuthContext';
import { CartProvider } from './CartContext';
import Header from './Header';
import Home from './Home';
import LoginPage from './LoginPage';
import Register from './Register';
import ToastStack from './components/ToastStack';

const Products = lazy(() => import('./pages/Products'));
const Product = lazy(() => import('./pages/Product'));
const Cart = lazy(() => import('./pages/Cart'));
const CustomerOrders = lazy(() => import('./pages/CustomerOrders'));
const ChangePassword = lazy(() => import('./pages/ChangePassword'));
const VendorDashboard = lazy(() => import('./pages/VendorDashboard'));
const ProductManagement = lazy(() => import('./pages/ProductManagement'));
const OrderManagement = lazy(() => import('./pages/OrderManagement'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminCatalog = lazy(() => import('./pages/AdminCatalog'));
const AdminVendorRegistration = lazy(() => import('./pages/AdminVendorRegistration'));
const ThemeSettings = lazy(() => import('./pages/ThemeSettings'));
const AuditLog = lazy(() => import('./pages/AuditLog'));

function LoadingPage() {
  return <div className="page-loader" role="status"><span className="page-spinner" /> Loading…</div>;
}

function App() {
  const { user, isLoading, error, retry } = useContext(AuthContext);
  const role = String(user?.role || '').toLowerCase();
  const sessionHome = user ? accountHome(user) : '/login';
  const redirect = <Navigate to={sessionHome} replace />;
  const cartUserId = user?.userId || user?.id || user?.sub || 'guest';

  if (isLoading) return <LoadingPage />;

  return (
    <>
    <CartProvider key={cartUserId} userId={cartUserId}>
      <div className="app-shell">
        <Header />
        <main className="page-content" id="main-content">
          {error && <div className="session-notice" role="alert">
            {error} <button className="quiet-button" type="button" onClick={retry}>Retry session</button>
          </div>}
          <Suspense fallback={<LoadingPage />}>
            {user?.passwordChangeRequired ? (
              <Routes>
                <Route path="/account/password" element={<ChangePassword />} />
                <Route path="*" element={redirect} />
              </Routes>
            ) : (
              <Routes>
                <Route path="/" element={redirect} />
                <Route path="/home" element={<Home />} />
                <Route path="/login" element={user ? redirect : <LoginPage />} />
                <Route path="/register" element={user ? redirect : <Register />} />
                <Route path="/account/password" element={user ? <ChangePassword /> : redirect} />
                <Route path="/products" element={user ? <Products /> : redirect} />
                <Route path="/product/:id" element={user ? <Product /> : redirect} />
                <Route path="/cart" element={role === 'user' ? <Cart /> : redirect} />
                <Route path="/orders" element={role === 'user' ? <CustomerOrders /> : redirect} />
                <Route path="/vendor" element={role === 'vendor' ? <VendorDashboard user={user} /> : redirect} />
                <Route path="/vendor/products" element={role === 'vendor' ? <ProductManagement user={user} /> : redirect} />
                <Route path="/vendor/orders" element={role === 'vendor' ? <OrderManagement /> : redirect} />
                <Route path="/admin" element={role === 'admin' ? <AdminDashboard /> : redirect} />
                <Route path="/admin/vendors/register" element={role === 'admin' ? <AdminVendorRegistration /> : redirect} />
                <Route path="/vendor-registration" element={role === 'marketing_sales' ? <AdminVendorRegistration sales /> : redirect} />
                <Route path="/admin/catalog" element={role === 'admin' ? <AdminCatalog /> : redirect} />
                <Route path="/admin/orders" element={role === 'admin' ? <OrderManagement admin /> : redirect} />
                <Route path="/admin/theme" element={role === 'admin' ? <ThemeSettings /> : redirect} />
                <Route path="/admin/audit" element={role === 'admin' ? <AuditLog /> : redirect} />
                <Route path="*" element={redirect} />
              </Routes>
            )}
          </Suspense>
        </main>
        <footer className="store-footer">Sneha Handlooms <span>Handwoven collections</span></footer>
      </div>
    </CartProvider>
    <ToastStack />
    </>
  );
}

export default App;
