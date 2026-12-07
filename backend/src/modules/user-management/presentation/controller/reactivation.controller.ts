import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Request, Response } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { registrationCookie } from "../../../../shared/utils/cookieConfig";
import { CreateAccountReactivationRequestUseCase } from "../../application/use-cases/reactivation/createAccountReactivationRequest.useCase";
import { GetReactivationRequestsUseCase } from "../../application/use-cases/reactivation/getReactivationRequests.useCase";
import { SendReactivationOtpUseCase } from "../../application/use-cases/reactivation/sendReactivationOtp.useCase";

export class ReactivationController extends BaseController {
    constructor(
        private readonly _createAccountReactivationRequestUseCase: CreateAccountReactivationRequestUseCase,
        private readonly _getReactivationRequestsUseCase: GetReactivationRequestsUseCase,
        private readonly _sendReactivationOtpUseCase: SendReactivationOtpUseCase
    ) {
        super();
    }

    sendOtp = async (req: Request, res: Response) => {
        const { email } = req.body;
        const response = await this._sendReactivationOtpUseCase.execute({ email });
        res.cookie("registration_id", response.registrationId, registrationCookie);
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.OTP_SENT_SUCCESSFULLY, { expiresIn: response.expiresIn });
    };

    requestReactivation = async (req: Request, res: Response) => {
        const { email, reason } = req.body;
        const registrationId = req.cookies.registration_id;
        const result = await this._createAccountReactivationRequestUseCase.execute({
            email,
            reason,
            registrationId
        });
        if (registrationId) {
            res.clearCookie("registration_id");
        }
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.SUCCESS, result);
    };

    getReactivations = async (req: Request, res: Response) => {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = req.query.search as string | undefined;
        const filter = req.query.filter as string | undefined;
        const role = req.query.role as string | undefined;
        const sort = (req.query.sort as "asc" | "desc") || "desc";

        const result = await this._getReactivationRequestsUseCase.execute({
            page,
            limit,
            search,
            filter,
            role,
            sort
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.SUCCESS, {
            requests: result.requests,
            total: result.total,
            totalPages: result.totalPages
        });
    };
}
