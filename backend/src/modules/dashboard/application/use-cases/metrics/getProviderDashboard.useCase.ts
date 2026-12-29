import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IDashboardRepository } from "../../../domain/repositories/IDashboard.repository";
import { GetProviderDashboardRequestDto } from "../../dtos/request/get-provider-dashboard.dto";
import { ProviderDashboardResponseDto } from "../../dtos/response/provider-dashboard-response.dto";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class GetProviderDashboardUseCase implements IUseCase<GetProviderDashboardRequestDto, ProviderDashboardResponseDto> {
  constructor(private readonly _dashboardRepository: IDashboardRepository) {}

  async execute(request: GetProviderDashboardRequestDto): Promise<ProviderDashboardResponseDto> {
    if (!request.userId) {
      throw new ApplicationError(ERROR_CODES.USER_ID_REQUIRED, ERROR_MESSAGES.DASHBOARD.USER_ID_IS_REQUIRED_TO_FETCH_PROVIDER_DASHBOARD, ERROR_KINDS.VALIDATION);
    }
    return this._dashboardRepository.getProviderDashboardData(request.userId);
  }
}
