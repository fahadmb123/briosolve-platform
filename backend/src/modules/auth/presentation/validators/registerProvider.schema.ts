import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const providerRegistrationSchema = z.object({
  fullName: z
    .string({ message: VALIDATION_MESSAGES.AUTH.FULL_NAME_IS_REQUIRED })
    .trim()
    .min(2, { message: VALIDATION_MESSAGES.AUTH.NAME_MUST_BE_AT_LEAST_2_CHARACTERS })
    .max(50, { message: VALIDATION_MESSAGES.AUTH.NAME_CANNOT_EXCEED_50_CHARACTERS }),
    
  email: z
    .string({ message: VALIDATION_MESSAGES.AUTH.EMAIL_IS_REQUIRED })
    .trim()
    .toLowerCase()
    .email({ message: VALIDATION_MESSAGES.AUTH.INVALID_EMAIL_ADDRESS_FORMAT }),
    
  password: z
    .string({ message: VALIDATION_MESSAGES.AUTH.PASSWORD_IS_REQUIRED })
    .min(8, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_BE_AT_LEAST_8_CHARACTERS })
    .max(64, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_CANNOT_EXCEED_64_CHARACTERS })
    .regex(/[A-Z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_UPPERCASE_LET })
    .regex(/[a-z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_LOWERCASE_LET })
    .regex(/[0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_NUMBER })
    .regex(/[^A-Za-z0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_SPECIAL_CHARA }),
    
  businessName: z
    .string({ message: VALIDATION_MESSAGES.AUTH.BUSINESS_NAME_IS_REQUIRED })
    .min(1, { message: VALIDATION_MESSAGES.AUTH.BUSINESS_NAME_IS_REQUIRED })
});

export type ProviderRegistrationInputType = z.infer<typeof providerRegistrationSchema>;

export const providerProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: VALIDATION_MESSAGES.AUTH.NAME_MUST_BE_AT_LEAST_2_CHARACTERS })
    .max(50, { message: VALIDATION_MESSAGES.AUTH.NAME_CANNOT_EXCEED_50_CHARACTERS })
    .optional(),
  businessName: z
    .string()
    .trim()
    .min(1, { message: VALIDATION_MESSAGES.AUTH.BUSINESS_NAME_CANNOT_BE_EMPTY })
    .max(255, { message: VALIDATION_MESSAGES.AUTH.BUSINESS_NAME_CANNOT_EXCEED_255_CHARACTERS })
    .optional(),
  business_name: z
    .string()
    .trim()
    .min(1, { message: VALIDATION_MESSAGES.AUTH.BUSINESS_NAME_CANNOT_BE_EMPTY })
    .max(255, { message: VALIDATION_MESSAGES.AUTH.BUSINESS_NAME_CANNOT_EXCEED_255_CHARACTERS })
    .optional(),
  experience: z
    .string()
    .max(100, { message: VALIDATION_MESSAGES.AUTH.EXPERIENCE_CANNOT_EXCEED_100_CHARACTERS })
    .optional(),
  bio: z
    .string()
    .max(2000, { message: VALIDATION_MESSAGES.AUTH.BIO_CANNOT_EXCEED_2000_CHARACTERS })
    .optional(),
  profile_image: z
    .string()
    .nullable()
    .optional(),
  service_radius_km: z
    .number()
    .int({ message: VALIDATION_MESSAGES.AUTH.RADIUS_MUST_BE_AN_INTEGER })
    .min(1, { message: VALIDATION_MESSAGES.AUTH.RADIUS_MUST_BE_AT_LEAST_1_KM })
    .max(500, { message: VALIDATION_MESSAGES.AUTH.RADIUS_CANNOT_EXCEED_500_KM })
    .optional(),
  travel_buffer_minutes: z
    .number()
    .int({ message: VALIDATION_MESSAGES.AUTH.BUFFER_MUST_BE_AN_INTEGER })
    .min(30, { message: VALIDATION_MESSAGES.AUTH.TRAVEL_BUFFER_MUST_BE_AT_LEAST_30_MINUTES })
    .max(120, { message: VALIDATION_MESSAGES.AUTH.TRAVEL_BUFFER_CANNOT_EXCEED_120_MINUTES })
    .optional(),
  accepting_leads: z
    .boolean()
    .optional()
});

export type ProviderProfileSchemaType = z.infer<typeof providerProfileSchema>;
