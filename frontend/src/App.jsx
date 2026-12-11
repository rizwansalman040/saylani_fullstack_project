import { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from './config';
import './commerce.css';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Import your pages
import ProductCatalog from './components/UserPanel/ProductCatalog';
import AdminLogin from './components/AdminPanel/AdminLogin';
import UserLogin from './components/UserPanel/UserLogin';
import UserRegister from './components/UserPanel/UserRegister';
import MyOrders from './components/UserPanel/MyOrders'; // ADDED: Import MyOrders

axios.defaults.withCredentials = true;
const AdminDashboard = lazy(() => import('./components/AdminPanel/AdminDashboard'));

const ProtectedAdminRoute = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const verifyAuth = async () => {
      try {
        const { data } = await axios.get(`${API_URL}/api/auth/verify`);
        setIsAuthenticated(data?.authenticated === true);
      } catch {
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };
    verifyAuth();
  }, []);

  if (isLoading) return <p style={{ textAlign: 'center', marginTop: '50px' }}>Verifying secure connection...</p>;

  return isAuthenticated ? (
    <Suspense fallback={<p role="status">Loading dashboard…</p>}>
      <AdminDashboard onLogout={() => setIsAuthenticated(false)} />
    </Suspense>
  ) : (
    <AdminLogin onLoginSuccess={() => setIsAuthenticated(true)} />
  );
};

function App() {
  return (
    <Router>
      <Navbar />

      <main className="app-content">
        <Routes>
          <Route path="/" element={<ProductCatalog />} />
          <Route path="/admin" element={<ProtectedAdminRoute />} />
          <Route path="/login" element={<UserLogin />} />
          <Route path="/register" element={<UserRegister />} />
          <Route path="/orders" element={<MyOrders />} /> {/* ADDED: Orders route */}
        </Routes>
      </main>

      <Footer />
    </Router>
  );
}

export default App;
