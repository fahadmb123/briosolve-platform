import { useQuery } from "@tanstack/react-query";
import { getTopDemandedServices } from "../services/tradeService.service";

export const useTopDemandedServices = (categoryId?: string, enabled: boolean = true) => {
    return useQuery({
        queryKey: ["topDemandedServices", categoryId],
        queryFn: () => getTopDemandedServices(categoryId),
        enabled
    });
};
