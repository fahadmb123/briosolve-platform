export interface VerifySubscriptionPaymentDto {
    planId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}

export interface VerifySubscriptionPaymentUseCaseDto {
    userId: string;
    userRole: string;
    planId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}
