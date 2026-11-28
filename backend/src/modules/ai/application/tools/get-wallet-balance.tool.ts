import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";

export interface GetWalletBalanceToolArgs {}

export class GetWalletBalanceTool implements IAgentTool<GetWalletBalanceToolArgs> {
    readonly name = "get_wallet_balance";
    readonly description = "Retrieves the user's current wallet balance and recent transactions.";
    readonly parameters = {
        type: "object",
        properties: {},
    };

    constructor(
        private readonly _getWalletUseCase: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>
    ) {}

    async execute(_args: GetWalletBalanceToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to retrieve wallet balance",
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
            const msg = error instanceof Error ? error.message : "Failed to retrieve wallet balance";
            return {
                error: msg,
            };
        }
    }
}
