import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IServiceRequestRepository } from "../../../domain/repositories/IServiceRequestRepository";
import { GetCustomerRequestsOutputDto } from "../../dtos/response/service-request.dto";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export interface GetCustomerServiceRequestsInputDto {
    customerId: string;
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sortBy?: "NEWEST" | "OLDEST";
}

export class GetCustomerServiceRequestsUseCase implements IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto> {
    constructor(
        private readonly _serviceRequestRepository: IServiceRequestRepository
    ) {}

    async execute(input: GetCustomerServiceRequestsInputDto): Promise<GetCustomerRequestsOutputDto> {
        if (!input.customerId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const page = input.page || 1;
        const limit = input.limit || 10;
        const response = await this._serviceRequestRepository.findByCustomerId({
            ...input,
            page,
            limit
        });

        const totalPages = Math.ceil(response.total / limit);
        return {
            requests: response.requests,
            total: response.total,
            totalPages,
            page,
            limit,
            counts: response.counts
        };
    }
}
