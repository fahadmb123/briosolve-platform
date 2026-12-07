import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { WalletResponseDto } from "../../application/dtos/response/wallet-response.dto";
import { GetWalletDetailsInputDto } from "../../application/dtos/response/get-wallet-details.dto";

export class WalletController extends BaseController {
    constructor(
        private readonly _getWalletDetailsUseCase: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>
    ) {
        super();
    }

    getMyWallet = async (req: Request, res: Response) => {
        const userId = req.user?.userId;
        const limit = req.query.limit ? Number(req.query.limit) : 20;
        const offset = req.query.offset ? Number(req.query.offset) : 0;

        const response = await this._getWalletDetailsUseCase.execute({
            userId: userId!,
            limit,
            offset
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.WALLET.WALLET_RETRIEVED_SUCCESSFULLY, response, 200);
    };
}
