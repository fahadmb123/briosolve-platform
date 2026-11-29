export interface CreateSubscriptionOrderDto {
    planId: string;
}

export interface CreateSubscriptionOrderUseCaseDto {
    userId: string;
    userRole: string;
    planId: string;
}
