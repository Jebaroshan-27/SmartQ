import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts & Guards
import PublicLayout from './components/layout/PublicLayout';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Unauthorized from './components/common/Unauthorized';
import FirstRunModal from './components/common/FirstRunModal';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import ExploreServices from './pages/public/ExploreServices';
import HowItWorks from './pages/public/HowItWorks';
import AboutUs from './pages/public/AboutUs';
import ContactUs from './pages/public/ContactUs';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import ForgotPassword from './pages/public/ForgotPassword';
import CompleteProfile from './pages/public/CompleteProfile';

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerExploreServices from './pages/customer/CustomerExploreServices';
import OrganizationDetails from './pages/customer/OrganizationDetails';
import BookToken from './pages/customer/BookToken';
import MyTokens from './pages/customer/MyTokens';
import LiveQueueTracking from './pages/customer/LiveQueueTracking';
import BookingHistory from './pages/customer/BookingHistory';
import Notifications from './pages/customer/Notifications';
import CustomerProfile from './pages/customer/CustomerProfile';
import CustomerSupport from './pages/customer/CustomerSupport';

// Staff Pages
import StaffDashboard from './pages/staff/StaffDashboard';
import QueueManagement from './pages/staff/QueueManagement';
import TokenManagement from './pages/staff/TokenManagement';
import CounterManagement from './pages/staff/CounterManagement';
import ServiceManagement from './pages/staff/ServiceManagement';
import StaffSupport from './pages/staff/StaffSupport';
import StaffProfile from './pages/staff/StaffProfile';

// Organization Admin Pages
import OrgAdminDashboard from './pages/org-admin/OrgAdminDashboard';
import BranchManagement from './pages/org-admin/BranchManagement';
import StaffManagement from './pages/org-admin/StaffManagement';
import CustomerManagement from './pages/org-admin/CustomerManagement';
import ReportsAnalytics from './pages/org-admin/ReportsAnalytics';
import OrganizationSettings from './pages/org-admin/OrganizationSettings';
import OrgAdminProfile from './pages/org-admin/OrgAdminProfile';
import OrgAdminSupport from './pages/org-admin/OrgAdminSupport';
import SubscriptionManagement from './pages/org-admin/SubscriptionManagement';

// Super Admin Pages
import SuperAdminDashboard from './pages/super-admin/SuperAdminDashboard';
import OrganizationManagement from './pages/super-admin/OrganizationManagement';
import OrganizationApprovals from './pages/super-admin/OrganizationApprovals';
import SuperAdminBranchManagement from './pages/super-admin/SuperAdminBranchManagement';
import UserManagement from './pages/super-admin/UserManagement';
import ServiceCategories from './pages/super-admin/ServiceCategories';
import SuperAdminReportsAnalytics from './pages/super-admin/SuperAdminReportsAnalytics';
import SupportManagement from './pages/super-admin/SupportManagement';
import PlatformSettings from './pages/super-admin/PlatformSettings';
import SuperAdminProfile from './pages/super-admin/SuperAdminProfile';
import SuperAdminSubscriptionManagement from './pages/super-admin/SuperAdminSubscriptionManagement';

function App() {
  return (
    <>
      <FirstRunModal />
      <Routes>
        {/* Public Website Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/explore" element={<ExploreServices />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/complete-profile" element={<CompleteProfile />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
        </Route>

        {/* Customer Panel Routes */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/customer/dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="explore" element={<CustomerExploreServices />} />
          <Route path="org-details" element={<OrganizationDetails />} />
          <Route path="book" element={<BookToken />} />
          <Route path="my-tokens" element={<MyTokens />} />
          <Route path="tracking" element={<LiveQueueTracking />} />
          <Route path="history" element={<BookingHistory />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<CustomerProfile />} />
          <Route path="support" element={<CustomerSupport />} />
        </Route>

        {/* Staff Panel Routes */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/staff/dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="queue" element={<QueueManagement />} />
          <Route path="tokens" element={<TokenManagement />} />
          <Route path="counters" element={<CounterManagement />} />
          <Route path="services" element={<ServiceManagement />} />
          <Route path="support" element={<StaffSupport />} />
          <Route path="profile" element={<StaffProfile />} />
        </Route>

        {/* Organization Admin Panel Routes */}
        <Route
          path="/org-admin"
          element={
            <ProtectedRoute allowedRoles={['org_admin']}>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/org-admin/dashboard" replace />} />
          <Route path="dashboard" element={<OrgAdminDashboard />} />
          <Route path="branches" element={<BranchManagement />} />
          <Route path="staff" element={<StaffManagement />} />
          <Route path="customers" element={<CustomerManagement />} />
          <Route path="reports" element={<ReportsAnalytics />} />
          <Route path="subscription" element={<SubscriptionManagement />} />
          <Route path="settings" element={<OrganizationSettings />} />
          <Route path="profile" element={<OrgAdminProfile />} />
          <Route path="support" element={<OrgAdminSupport />} />
        </Route>

        {/* Super Admin Panel Routes */}
        <Route
          path="/super-admin"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/super-admin/dashboard" replace />} />
          <Route path="dashboard" element={<SuperAdminDashboard />} />
          <Route path="organizations" element={<OrganizationManagement />} />
          <Route path="approvals" element={<OrganizationApprovals />} />
          <Route path="branches" element={<SuperAdminBranchManagement />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="subscriptions" element={<SuperAdminSubscriptionManagement />} />
          <Route path="categories" element={<ServiceCategories />} />
          <Route path="reports" element={<SuperAdminReportsAnalytics />} />
          <Route path="support" element={<SupportManagement />} />
          <Route path="settings" element={<PlatformSettings />} />
          <Route path="profile" element={<SuperAdminProfile />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
