import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetWalletBalanceToolArgs {}

export class GetWalletBalanceTool implements IAgentTool<GetWalletBalanceToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_WALLET_BALANCE;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_THE_USER_S_CURRENT_WALLET_BALANCE_AND_;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {},
    };

    constructor(
        private readonly _getWalletUseCase: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>
    ) {}

    async execute(_args: GetWalletBalanceToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_RETRIEVE_WALLET_,
            };
        }

        try {
            const result = await this._getWalletUseCase.execute({
                userId: context.userId,
                limit: 5,
                offset: 0,
            });

            return {
                currency: result.currency,
                balance: result.balance,
                recentTransactions: (result.transactions || []).map((t) => ({
                    id: t.id,
                    amount: t.amount,
                    type: t.type,
                    category: t.category,
                    description: t.description,
                    createdAt: t.createdAt,
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_WALLET_BALANCE;
            return {
                error: msg,
            };
        }
    }
}
