import { Route, Navigate } from 'react-router-dom';
import {
  CustomerNotifications,
  CustomerProfile,
  CustomerSettings,
  CustomerNearbyProviders,
  CustomerRequestService,
  CustomerMyRequests,
  CustomerServiceRequestDetails,
  CustomerChat,
  CustomerPaymentSuccess,
  CustomerPaymentCancelled,
  CustomerBookings,
  CustomerBookingDetails,
  CustomerWallet,
  CustomerSupport,
  CustomerReviews,
  CustomerAiChat,
  CustomerSubscription,
  CustomerPlanDetail,
  CustomerSubscriptionSuccess,
  CustomerSubscriptionCancelled
} from '../lazy/customer.lazy';
import ProtectedRoute from '../guards/ProtectedRoute';
import RoleRoute from '../guards/RoleRoute';

export const customerRoutes = (
  <>
    <Route path="request-service" element={<CustomerRequestService />} />
    <Route element={<ProtectedRoute />}>
      <Route element={<RoleRoute allowedRoles={["CUSTOMER"]} />}>
        <Route path="settings" element={<CustomerSettings />} />
        <Route path="subscription" element={<CustomerSubscription />} />
        <Route path="subscription/success" element={<CustomerSubscriptionSuccess />} />
        <Route path="subscription/cancelled" element={<CustomerSubscriptionCancelled />} />
        <Route path="subscription/:planId" element={<CustomerPlanDetail />} />
        <Route path="dashboard" element={<Navigate to="/bookings" replace />} />
        <Route path="profile" element={<CustomerProfile />} />
        <Route path="notifications" element={<CustomerNotifications />} />
        <Route path="nearby-providers" element={<CustomerNearbyProviders />} />
        <Route path="nearby-providers/:providerId" element={<CustomerNearbyProviders />} />
        <Route path="my-requests" element={<CustomerMyRequests />} />
        <Route path="my-requests/:requestId" element={<CustomerServiceRequestDetails />} />
        <Route path="service-requests/:requestId" element={<CustomerServiceRequestDetails />} />
        <Route path="bookings" element={<CustomerBookings />} />
        <Route path="bookings/:bookingId" element={<CustomerBookingDetails />} />
        <Route path="my-bookings" element={<CustomerBookings />} />
        <Route path="my-bookings/:bookingId" element={<CustomerBookingDetails />} />
        <Route path="wallet" element={<CustomerWallet />} />
        <Route path="payment/success" element={<CustomerPaymentSuccess />} />
        <Route path="payment/cancelled" element={<CustomerPaymentCancelled />} />
        <Route path="customer/payment/success" element={<CustomerPaymentSuccess />} />
        <Route path="customer/payment/cancelled" element={<CustomerPaymentCancelled />} />
        <Route path="messages" element={<CustomerChat />} />
        <Route path="chat" element={<CustomerChat />} />
        <Route path="support" element={<CustomerSupport />} />
        <Route path="tickets" element={<CustomerSupport />} />
        <Route path="reviews" element={<CustomerReviews />} />
        <Route path="ai-assistant" element={<CustomerAiChat />} />
      </Route>
    </Route>
  </>
);
