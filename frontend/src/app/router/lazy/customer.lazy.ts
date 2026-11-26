import React from 'react';

export const CustomerRegister = React.lazy(() => import('../../../features/auth/pages/CustomerRegister/CustomerRegister'));
export const CustomerProfile = React.lazy(() => import('../../../features/profiles/pages/CustomerProfile/Profile'));
export const CustomerSettings = React.lazy(() => import('../../../features/settings/pages/CustomerSettings/Settings'));
export const CustomerNotifications = React.lazy(() => import('../../../features/notifications/pages/NotificationsCenter/NotificationsCenter'));
export const CustomerNearbyProviders = React.lazy(() => import('../../../features/nearby-providers/pages/NearbyProviders/NearbyProviders'));
export const CustomerRequestService = React.lazy(() => import('../../../features/service-requests/pages/RequestService/RequestService'));
export const CustomerMyRequests = React.lazy(() => import('../../../features/service-requests/pages/MyRequests/MyRequests'));
export const CustomerServiceRequestDetails = React.lazy(() => import('../../../features/service-requests/pages/CustomerServiceRequestDetails/CustomerServiceRequestDetails'));
export const CustomerChat = React.lazy(() => import('../../../features/chat/pages/CustomerChat/CustomerChat'));
export const CustomerPaymentSuccess = React.lazy(() => import('../../../features/payment/pages/PaymentSuccessPage'));
export const CustomerPaymentCancelled = React.lazy(() => import('../../../features/payment/pages/PaymentCancelledPage'));
export const CustomerBookings = React.lazy(() => import('../../../features/bookings/pages/BookingsPage/BookingsPage').then(m => ({ default: m.BookingsPage })));
export const CustomerBookingDetails = React.lazy(() => import('../../../features/bookings/pages/BookingDetailsPage/BookingDetailsPage').then(m => ({ default: m.BookingDetailsPage })));
export const CustomerWallet = React.lazy(() => import('../../../features/wallet/pages/WalletPage/WalletPage'));
export const CustomerSupport = React.lazy(() => import('../../../features/support/pages/SupportTicketsPage/SupportTicketsPage').then(m => ({ default: m.SupportTicketsPage })));
export const CustomerReviews = React.lazy(() => import('../../../features/reviews/pages/CustomerReviewsPage/CustomerReviewsPage').then(m => ({ default: m.CustomerReviewsPage })));
export const CustomerAiChat = React.lazy(() => import('../../../features/ai-chat/pages/AiChatPage'));
