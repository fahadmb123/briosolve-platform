import { AddCategoryUseCase } from "../../application/use-cases/category/addCategory.useCase";
import { UpdateCategoryUseCase } from "../../application/use-cases/category/updateCategory.useCase";
import { GetCategoriesUseCase } from "../../application/use-cases/category/getCategories.useCase";
import { DeleteCategoryUseCase } from "../../application/use-cases/category/deleteCategory.useCase";
import { AddServiceUseCase } from "../../application/use-cases/service/addService.useCase";
import { UpdateServiceUseCase } from "../../application/use-cases/service/updateService.useCase";
import { GetServicesUseCase } from "../../application/use-cases/service/getServices.useCase";
import { DeleteServiceUseCase } from "../../application/use-cases/service/deleteService.useCase";
import { GetProviderServicesUseCase } from "../../application/use-cases/provider-services/getProviderServices.useCase";
import { AddProviderServicesUseCase } from "../../application/use-cases/provider-services/addProviderServices.useCase";
import { DeleteProviderServiceUseCase } from "../../application/use-cases/provider-services/deleteProviderService.useCase";
import { DeleteProviderCategoryUseCase } from "../../application/use-cases/provider-services/deleteProviderCategory.useCase";
import { categoryRepository, serviceRepository, providerServiceRepository } from "./respositories";
import { providerRepository } from "../../../user-management/infrastructure/composition/repositories";
import { userSubscriptionRepository, subscriptionPlanRepository } from "../../../subscription/infrastructure/composition/repositories";

import { ImageService } from "./services";

export const addCategoryUseCase = new AddCategoryUseCase(categoryRepository, ImageService)
export const updateCategoryUseCase = new UpdateCategoryUseCase(categoryRepository, ImageService)
export const getCategoriesUseCase = new GetCategoriesUseCase(categoryRepository)
export const deleteCategoryUseCase = new DeleteCategoryUseCase(categoryRepository, ImageService)

export const addServiceUseCase = new AddServiceUseCase(serviceRepository, ImageService, categoryRepository)
export const updateServiceUseCase = new UpdateServiceUseCase(serviceRepository, ImageService, categoryRepository)
export const getServicesUseCase = new GetServicesUseCase(serviceRepository)
export const deleteServiceUseCase = new DeleteServiceUseCase(serviceRepository, ImageService)

export const getProviderServicesUseCase = new GetProviderServicesUseCase(providerServiceRepository, providerRepository)
export const addProviderServicesUseCase = new AddProviderServicesUseCase(
    providerServiceRepository,
    providerRepository,
    userSubscriptionRepository,
    subscriptionPlanRepository
)
export const deleteProviderServiceUseCase = new DeleteProviderServiceUseCase(providerServiceRepository, providerRepository)
export const deleteProviderCategoryUseCase = new DeleteProviderCategoryUseCase(providerServiceRepository, providerRepository)
