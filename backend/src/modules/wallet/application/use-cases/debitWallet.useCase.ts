import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { IWalletRepository } from "../../domain/repositories/IWallet.repository";
import { WalletTransactionCategory } from "../../domain/entities/wallet-transaction.entity";
import { WalletResponseDto } from "../dtos/response/wallet-response.dto";
import { WalletMapper } from "../mappers/wallet.mapper";
import { DebitWalletInputDto } from "../dtos/request/debit-wallet.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";



export class DebitWalletUseCase implements IUseCase<DebitWalletInputDto, WalletResponseDto> {
    constructor(private readonly _walletRepository: IWalletRepository) {}

    async execute(input: DebitWalletInputDto): Promise<WalletResponseDto> {
        if (input.amount <= 0) {
            throw new ApplicationError(ERROR_CODES.INVALID_AMOUNT, ERROR_MESSAGES.WALLET.DEBIT_AMOUNT_MUST_BE_GREATER_THAN_ZERO, ERROR_KINDS.VALIDATION);
        }

        let wallet = await this._walletRepository.findByUserId(input.userId);
        if (!wallet) {
            wallet = await this._walletRepository.createWallet(input.userId);
        }

        if (wallet.balance < input.amount) {
            throw new ApplicationError(ERROR_CODES.INSUFFICIENT_FUNDS, ERROR_MESSAGES.WALLET.INSUFFICIENT_WALLET_BALANCE, ERROR_KINDS.VALIDATION);
        }

        const newBalance = Number((wallet.balance - input.amount).toFixed(2));
        const updatedWallet = await this._walletRepository.updateBalance(wallet.id, newBalance);

        const tx = await this._walletRepository.recordTransaction({
            walletId: wallet.id,
            bookingId: input.bookingId ?? null,
            type: APPLICATION_CONSTANTS.WALLET.DEBIT,
            category: input.category,
            amount: input.amount,
            balanceAfter: newBalance,
            description: input.description ?? null,
            referenceId: input.referenceId ?? null
        });

        return WalletMapper.toResponseDto(updatedWallet, [tx], 1);
    }
}
