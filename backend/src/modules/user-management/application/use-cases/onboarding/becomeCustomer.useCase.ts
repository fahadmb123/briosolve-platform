import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { ICustomerRepository } from "../../../domain/repositories/ICustomerRespository";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IProviderAvailabilityRepository } from "../../../domain/repositories/IProviderAvailabilityRepository";
import type { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { BecomeCustomerInputDto } from "../../dtos/request/onboading/become-customer.dto";
import { IProviderServiceRepository } from "../../../../service-catalog/domain/repositories/IProviderServiceRepository";
import { IVerificationDocumentRepository } from "../../../../kyc-verification/domain/repositories/IVerificationDocumentRepository";
import { IVerificationFileRepository } from "../../../../kyc-verification/domain/repositories/IVerificationFileRepository";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";



export class BecomeCustomerUseCase implements IUseCase<BecomeCustomerInputDto,void>{
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _customerRepository: ICustomerRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _providerAvailabilityRepository: IProviderAvailabilityRepository,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _providerServiceRepository: IProviderServiceRepository,
        private readonly _providerVerificationDocumentsRepository: IVerificationDocumentRepository,
        private readonly _providerVerificationFilesRepository: IVerificationFileRepository
    ) {}

    async execute(input: BecomeCustomerInputDto): Promise<void> {
        const session = await this._pendingRegistrationStore.get(input.registrationId);

        if (!session || session.for !== APPLICATION_CONSTANTS.USER_MANAGEMENT.BECOME_CUSTOMER || !(session as { isVerified?: boolean }).isVerified) throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.USER_MANAGEMENT.PLEASE_VERIFY_YOUR_EMAIL_BEFORE_PROCEEDING, ERROR_KINDS.AUTHENTICATION)

        const userId = (session as { userId: string }).userId;

        const user = await this._userRepository.findById(userId);
        
        const providerProfile = await this._providerRepository.findProfileByUserId(userId)

        if (!user) throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.USER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);

        if (!providerProfile) throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND)

        if (user.role !== USER_ROLES.PROVIDER) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.ONLY_PROVIDERS_CAN_BECOME_CUSTOMERS, ERROR_KINDS.CONFLICT)

        const documents = await this._providerVerificationDocumentsRepository.findByProviderId(providerProfile.id);

        if (documents.length !== 0) {
            for (let doc of documents) {
                await this._providerVerificationFilesRepository.deleteByDocumentId(doc.id);
            }
        }

        await this._providerVerificationDocumentsRepository.deleteByProviderId(providerProfile.id);

        await this._providerAvailabilityRepository.deleteOverrideByProviderId(providerProfile.id);

        await this._providerAvailabilityRepository.deleteByProviderId(providerProfile.id);

        await this._providerServiceRepository.deleteByProviderId(providerProfile.id);

        await this._providerRepository.deleteByUserId(userId);

        await this._userRepository.update(userId, { role: USER_ROLES.CUSTOMER });

        await this._customerRepository.createCustomerProfile(userId);
        
        await this._pendingRegistrationStore.delete(input.registrationId);
    }
}
