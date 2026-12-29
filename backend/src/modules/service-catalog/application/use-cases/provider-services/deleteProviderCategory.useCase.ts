import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ProviderService } from "../../../domain/entities/providerService.entity";
import { IProviderServiceRepository } from "../../../domain/repositories/IProviderServiceRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { DeleteProviderCategoryInputDto } from "../../dtos/provider/request/delete-provider-category.dto";
import { ProviderServiceResponseDto } from "../../dtos/provider/response/provider-service.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class DeleteProviderCategoryUseCase implements IUseCase<DeleteProviderCategoryInputDto, ProviderServiceResponseDto[]> {
    constructor(
        private readonly _providerServiceRepository: IProviderServiceRepository,
        private readonly _providerRepository: IProviderRepository
    ){}

    async execute(input: DeleteProviderCategoryInputDto): Promise<ProviderServiceResponseDto[]> {
        const profile = await this._providerRepository.findById(input.userId);
        if (!profile) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }
        return await this._providerServiceRepository.deleteProviderCategory(profile.id, input.categoryId);
    }
}
