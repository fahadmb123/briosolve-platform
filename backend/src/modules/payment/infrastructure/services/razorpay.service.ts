import Razorpay from "razorpay";
import crypto from "node:crypto";
import { envConfig } from "../../../../shared/config/env.config";
import { IRazorpayService, CreateOrderParams } from "../../domain/services/IRazorpayService";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class RazorpayService implements IRazorpayService {
    private _client: Razorpay | null = null;

    private getClient(): Razorpay {
        if (!this._client) {
            const keyId = envConfig.RAZORPAY_KEY_ID;
            const keySecret = envConfig.RAZORPAY_KEY_SECRET;

            if (!keyId || !keySecret) {
                throw new ApplicationError(ERROR_CODES.CONFIGURATION_ERROR, ERROR_MESSAGES.PAYMENT.RAZORPAY_CREDENTIALS_NOT_CONFIGURED_IN_ENVIRONME, ERROR_KINDS.INTERNAL);
            }

            this._client = new Razorpay({
                key_id: keyId,
                key_secret: keySecret
            });
        }
        return this._client;
    }

    getKeyId(): string {
        return envConfig.RAZORPAY_KEY_ID || INFRASTRUCTURE_CONSTANTS.PAYMENT.EMPTY;
    }

    async createOrder(params: CreateOrderParams): Promise<{ id: string; amount: number; currency: string }> {
        const client = this.getClient();

        const order = await client.orders.create({
            amount: params.amountInPaise,
            currency: params.currency,
            receipt: params.receipt,
            notes: params.notes
        });

        return {
            id: order.id,
            amount: Number(order.amount),
            currency: order.currency
        };
    }

    verifySignature(orderId: string, paymentId: string, signature: string): boolean {
        const keySecret = envConfig.RAZORPAY_KEY_SECRET;
        if (!keySecret) {
            return false;
        }

        const body = `${orderId}|${paymentId}`;
        const expectedSignature = crypto
            .createHmac(INFRASTRUCTURE_CONSTANTS.PAYMENT.SHA256, keySecret)
            .update(body)
            .digest(INFRASTRUCTURE_CONSTANTS.PAYMENT.HEX);

        return expectedSignature === signature;
    }
}
