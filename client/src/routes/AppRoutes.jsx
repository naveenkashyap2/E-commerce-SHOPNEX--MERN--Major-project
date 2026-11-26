import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import DashboardLayout from '../components/layout/DashboardLayout';
import StoreLayout from '../components/layout/StoreLayout';
import { FullPageSpinner } from '../components/ui/Spinner';
import { selectAuthReady, selectUser } from '../features/auth/authSlice';
import { homeForRole } from '../utils/constants';

const Login = lazy(() => import('../pages/auth/Login'));
const Signup = lazy(() => import('../pages/auth/Signup'));
const NotFound = lazy(() => import('../pages/NotFound'));

// storefront
const Home = lazy(() => import('../pages/ecommerce/Home'));
const Shop = lazy(() => import('../pages/ecommerce/Shop'));
const ProductDetails = lazy(() => import('../pages/ecommerce/ProductDetails'));
const Cart = lazy(() => import('../pages/ecommerce/Cart'));
const Checkout = lazy(() => import('../pages/ecommerce/Checkout'));
const OrderSuccess = lazy(() => import('../pages/ecommerce/OrderSuccess'));
const MyOrders = lazy(() => import('../pages/customer/MyOrders'));
const OrderDetails = lazy(() => import('../pages/customer/OrderDetails'));
const MyAddresses = lazy(() => import('../pages/customer/MyAddresses'));
const Profile = lazy(() => import('../pages/profile/Profile'));

// admin
const Dashboard = lazy(() => import('../pages/admin/Dashboard'));
const Categories = lazy(() => import('../pages/admin/Categories'));
const Products = lazy(() => import('../pages/admin/Products'));
const Counters = lazy(() => import('../pages/admin/Counters'));
const Staff = lazy(() => import('../pages/admin/Staff'));
const Customers = lazy(() => import('../pages/admin/Customers'));
const Offers = lazy(() => import('../pages/admin/Offers'));
const Settings = lazy(() => import('../pages/admin/Settings'));
const Inventory = lazy(() => import('../pages/inventory/Inventory'));
const Sales = lazy(() => import('../pages/sales/Sales'));
const Payments = lazy(() => import('../pages/sales/Payments'));
const Returns = lazy(() => import('../pages/sales/Returns'));
const AdminOrders = lazy(() => import('../pages/orders/AdminOrders'));
const AdminOrderDetail = lazy(() => import('../pages/orders/AdminOrderDetail'));
const Reports = lazy(() => import('../pages/reports/Reports'));

// seller
const SellerDashboard = lazy(() => import('../pages/seller/SellerDashboard'));
const SellerProducts = lazy(() => import('../pages/seller/SellerProducts'));
const PosPage = lazy(() => import('../pages/pos/PosPage'));

/** /login and /signup: logged-in users are sent to their own home. */
function GuestOnly({ children }) {
  const user = useSelector(selectUser);
  const ready = useSelector(selectAuthReady);
  if (!ready) return <FullPageSpinner />;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;
  return children;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Routes>
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />

        {/* Customer-facing store */}
        <Route element={<StoreLayout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="category/:code" element={<Shop />} />
          <Route path="product/:id" element={<ProductDetails />} />
          <Route path="cart" element={<Cart />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<RoleRoute roles={['CUSTOMER']} />}>
              <Route path="checkout" element={<Checkout />} />
              <Route path="order-success/:id" element={<OrderSuccess />} />
              <Route path="account/orders" element={<MyOrders />} />
              <Route path="account/orders/:id" element={<OrderDetails />} />
              <Route path="account/profile" element={<Profile layout="store" />} />
              <Route path="account/addresses" element={<MyAddresses />} />
            </Route>
          </Route>
        </Route>

        {/* Admin */}
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute roles={['ADMIN']} />}>
            <Route path="admin" element={<DashboardLayout role="ADMIN" />}>
              <Route index element={<Dashboard />} />
              <Route path="categories" element={<Categories />} />
              <Route path="products" element={<Products />} />
              <Route path="counters" element={<Counters />} />
              <Route path="staff" element={<Staff />} />
              <Route path="customers" element={<Customers />} />
              <Route path="offers" element={<Offers />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="sales" element={<Sales mode="admin" />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="orders/:id" element={<AdminOrderDetail />} />
              <Route path="payments" element={<Payments />} />
              <Route path="returns" element={<Returns />} />
              <Route path="reports" element={<Reports />} />
              <Route path="settings" element={<Settings />} />
              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>

          {/* Seller */}
          <Route element={<RoleRoute roles={['SELLER']} />}>
            <Route path="seller" element={<DashboardLayout role="SELLER" />}>
              <Route index element={<SellerDashboard />} />
              <Route path="pos" element={<PosPage />} />
              <Route path="sales" element={<Sales mode="seller" />} />
              <Route path="products" element={<SellerProducts />} />
              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
