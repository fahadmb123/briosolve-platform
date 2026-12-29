import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const completeProviderRegistrationSchema = z.object({
  services: z.array(z.string()).min(1, { message: VALIDATION_MESSAGES.AUTH.PLEASE_SELECT_AT_LEAST_ONE_SERVICE }),
  experience: z.string({ message: VALIDATION_MESSAGES.AUTH.PLEASE_SELECT_YOUR_YEARS_OF_EXPERIENCE }).min(1),
  bio: z.string().min(10, { message: VALIDATION_MESSAGES.AUTH.PLEASE_PROVIDE_A_BRIEF_PROFESSIONAL_OVERVIEW })
});

export type CompleteProviderRegistrationInputType = z.infer<typeof completeProviderRegistrationSchema>;
