import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import type { Request, Response } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GenerateCallTokenRequestDto } from "../../application/dtos/request/generate-call-token.dto";
import { CallTokenResponseDto } from "../../application/dtos/response/call-token-response.dto";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";

export class CommunicationController extends BaseController {
    constructor(
        private readonly _generateCallTokenUseCase: IUseCase<GenerateCallTokenRequestDto, CallTokenResponseDto>
    ) {
        super();
    }

    generateCallToken = async (req: Request, res: Response): Promise<void> => {
        const userId = req.user?.userId;
        if (!userId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.COMMUNICATION.USER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const response = await this._generateCallTokenUseCase.execute({
            roomName: req.body.roomName,
            participantIdentity: userId,
            participantName: req.body.participantName || userId,
            callType: req.body.callType
        });

        this.sendSuccess(res, RESPONSE_MESSAGES.COMMUNICATION.CALL_TOKEN_GENERATED_SUCCESSFULLY, response);
    };
}
