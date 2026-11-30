import { Request } from 'express';
import { MySubscriptionResponseDto } from '../modules/subscription/application/dtos/response/my-subscription-response.dto';

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: string;
      };
      subscription?: MySubscriptionResponseDto;
    }
  }
}