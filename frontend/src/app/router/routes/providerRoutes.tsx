import { Route, Navigate } from 'react-router-dom';
import {
  ProviderDashboard,
  ProviderNotifications,
  ProviderProfile,
  ProviderSettings,
  ProviderKyc,
  ProviderServiceRequests,
  ProviderServiceRequestDetails,
  ProviderChat,
  ProviderSubmitQuotation,
  ProviderMyQuotations,
  ProviderBookings,
  ProviderBookingDetails,
  ProviderWallet,
  ProviderSupport,
  ProviderReviews,
  ProviderAiChat,
  ProviderSubscription,
  ProviderPlanDetail,
  ProviderSubscriptionSuccess,
  ProviderSubscriptionCancelled
} from '../lazy/provider.lazy';
import ProtectedRoute from '../guards/ProtectedRoute';
import RoleRoute from '../guards/RoleRoute';

export const providerRoutes = (
  <>
  <Route element={<ProtectedRoute />}>
    <Route element={<RoleRoute allowedRoles={["PROVIDER"]} />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<ProviderDashboard />} />
      <Route path="service-requests" element={<ProviderServiceRequests />} />
      <Route path="service-requests/:requestId" element={<ProviderServiceRequestDetails />} />
      <Route path="requests/:requestId" element={<ProviderServiceRequestDetails />} />
      <Route path="service-requests/:requestId/quote" element={<ProviderSubmitQuotation />} />
      <Route path="requests/:requestId/quote" element={<ProviderSubmitQuotation />} />
      <Route path="quotations" element={<ProviderMyQuotations />} />
      <Route path="bookings" element={<ProviderBookings />} />
      <Route path="bookings/:bookingId" element={<ProviderBookingDetails />} />
      <Route path="wallet" element={<ProviderWallet />} />
      <Route path="ai-assistant" element={<ProviderAiChat />} />
      <Route path="messages" element={<ProviderChat />} />
      <Route path="chat" element={<ProviderChat />} />
      <Route path="profile" element={<ProviderProfile />} />
      <Route path="kyc" element={<ProviderKyc />} />
      <Route path="verification" element={<Navigate to="/provider/kyc" replace />} />
      <Route path="settings" element={<ProviderSettings />} />
      <Route path="subscription" element={<ProviderSubscription />} />
      <Route path="subscription/success" element={<ProviderSubscriptionSuccess />} />
      <Route path="subscription/cancelled" element={<ProviderSubscriptionCancelled />} />
      <Route path="subscription/:planId" element={<ProviderPlanDetail />} />
      <Route path="notifications" element={<ProviderNotifications />} />
      <Route path="support" element={<ProviderSupport />} />
      <Route path="tickets" element={<ProviderSupport />} />
      <Route path="reviews" element={<ProviderReviews />} />
    </Route>
  </Route>
  </>
);
