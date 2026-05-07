import { Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterUserPage from '../pages/auth/RegisterUserPage';
import RegisterVendorPage from '../pages/auth/RegisterVendorPage';
import RequireAuth from '../components/routes/RequireAuth';
import UserLayout from '../components/layouts/UserLayout';
import DashboardLayout from '../components/layouts/DashboardLayout';
import UserHomePage from '../pages/user/UserHomePage';
import ListingsPage from '../pages/user/ListingsPage';
import AdoptionPage from '../pages/user/AdoptionPage';
import FindMyPage from '../pages/user/FindMyPage';
import LostPetsPage from '../pages/user/LostPetsPage';
import ProfilePage from '../pages/user/ProfilePage';
import MyPetsPage from '../pages/user/MyPetsPage';
import ListingFormPage from '../pages/user/ListingFormPage';
import ListingDetailPage from '../pages/user/ListingDetailPage';
import MessagesPage from '../pages/user/MessagesPage';
import SettingsPage from '../pages/user/SettingsPage';
import TrackingListPage from '../pages/user/TrackingListPage';
import TrackingDetailPage from '../pages/user/TrackingDetailPage';
import FaqPage from '../pages/user/FaqPage';
import VendorDashboardPage from '../pages/vendor/VendorDashboardPage';
import VendorListingsPage from '../pages/vendor/VendorListingsPage';
import VendorLocationPage from '../pages/vendor/VendorLocationPage';
import VendorReportsPage from '../pages/vendor/VendorReportsPage';
import VendorProfilePage from '../pages/vendor/VendorProfilePage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminVendorsPage from '../pages/admin/AdminVendorsPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminLostListingsPage from '../pages/admin/AdminLostListingsPage';
import AdminAdoptListingsPage from '../pages/admin/AdminAdoptListingsPage';
import AdminChatPage from '../pages/admin/AdminChatPage';
import AdminSettingsPage from '../pages/admin/AdminSettingsPage';
import StorePage from '../pages/store/StorePage';
import ProductDetailPage from '../pages/store/ProductDetailPage';
import CartPage from '../pages/store/CartPage';
import CheckoutPage from '../pages/store/CheckoutPage';
import CheckoutResultPage from '../pages/store/CheckoutResultPage';
import OrdersPage from '../pages/store/OrdersPage';
import OrderDetailPage from '../pages/store/OrderDetailPage';
import VendorStorePage from '../pages/vendor/VendorStorePage';
import AdminProductsPage from '../pages/admin/AdminProductsPage';

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register/user" element={<RegisterUserPage />} />
    <Route path="/register/vendor" element={<RegisterVendorPage />} />

    <Route
      path="/home"
      element={
        <RequireAuth>
          <UserLayout>
            <UserHomePage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/listings"
      element={
        <RequireAuth>
          <UserLayout>
            <ListingsPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/adoption"
      element={
        <RequireAuth>
          <UserLayout>
            <AdoptionPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/find-my"
      element={
        <RequireAuth>
          <UserLayout>
            <FindMyPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/lost-pets"
      element={
        <RequireAuth>
          <UserLayout>
            <LostPetsPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/listings/new"
      element={
        <RequireAuth>
          <UserLayout>
            <ListingFormPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/listings/:id/edit"
      element={
        <RequireAuth>
          <UserLayout>
            <ListingFormPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/listings/:id"
      element={
        <RequireAuth>
          <UserLayout>
            <ListingDetailPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/messages"
      element={
        <RequireAuth>
          <UserLayout>
            <MessagesPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/store"
      element={
        <RequireAuth>
          <UserLayout>
            <StorePage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/store/products/:id"
      element={
        <RequireAuth>
          <UserLayout>
            <ProductDetailPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/store/cart"
      element={
        <RequireAuth roles={['USER']}>
          <UserLayout>
            <CartPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/store/checkout"
      element={
        <RequireAuth roles={['USER']}>
          <UserLayout>
            <CheckoutPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/store/checkout/result"
      element={
        <RequireAuth roles={['USER']}>
          <UserLayout>
            <CheckoutResultPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/store/orders"
      element={
        <RequireAuth roles={['USER']}>
          <UserLayout>
            <OrdersPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/store/orders/:id"
      element={
        <RequireAuth roles={['USER', 'VENDOR', 'ADMIN']}>
          <UserLayout>
            <OrderDetailPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/faq"
      element={
        <RequireAuth>
          <UserLayout>
            <FaqPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/settings"
      element={
        <RequireAuth>
          <UserLayout>
            <SettingsPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/profile"
      element={
        <RequireAuth>
          <UserLayout>
            <ProfilePage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/my-pets"
      element={
        <RequireAuth>
          <UserLayout>
            <MyPetsPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/tracking"
      element={
        <RequireAuth roles={['USER']}>
          <UserLayout>
            <TrackingListPage />
          </UserLayout>
        </RequireAuth>
      }
    />
    <Route
      path="/tracking/:id"
      element={
        <RequireAuth roles={['USER', 'VENDOR', 'ADMIN']}>
          <UserLayout>
            <TrackingDetailPage />
          </UserLayout>
        </RequireAuth>
      }
    />

    <Route
      path="/vendor"
      element={
        <RequireAuth roles={['VENDOR']}>
          <DashboardLayout role="VENDOR" />
        </RequireAuth>
      }
    >
      <Route index element={<VendorDashboardPage />} />
      <Route path="listings" element={<VendorListingsPage />} />
      <Route path="listings/new" element={<ListingFormPage />} />
      <Route path="listings/:id/edit" element={<ListingFormPage />} />
      <Route path="messages" element={<MessagesPage />} />
      <Route path="store" element={<VendorStorePage />} />
      <Route path="location" element={<VendorLocationPage />} />
      <Route path="reports" element={<VendorReportsPage />} />
      <Route path="profile" element={<VendorProfilePage />} />
    </Route>

    <Route
      path="/admin"
      element={
        <RequireAuth roles={['ADMIN']}>
          <DashboardLayout role="ADMIN" />
        </RequireAuth>
      }
    >
      <Route index element={<AdminDashboardPage />} />
      <Route path="vendors" element={<AdminVendorsPage />} />
      <Route path="users" element={<AdminUsersPage />} />
      <Route path="products" element={<AdminProductsPage />} />
      <Route path="listings/lost" element={<AdminLostListingsPage />} />
      <Route path="listings/adopt" element={<AdminAdoptListingsPage />} />
      <Route path="chat" element={<AdminChatPage />} />
      <Route path="settings" element={<AdminSettingsPage />} />
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default AppRoutes;
