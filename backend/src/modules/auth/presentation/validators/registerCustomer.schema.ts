import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const customerRegistrationSchema = z.object({
  name: z
    .string({ message: VALIDATION_MESSAGES.AUTH.NAME_IS_REQUIRED })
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
});


export const otpSchema = z.object({
    otp:z.string()
    .length(6, { message: VALIDATION_MESSAGES.AUTH.OTP_MUST_BE_EXACTLY_6_DIGITS })
    .regex(/^\d{6}$/, { message: VALIDATION_MESSAGES.AUTH.OTP_MUST_CONTAIN_ONLY_NUMBERS })
  })


export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: VALIDATION_MESSAGES.AUTH.NAME_MUST_BE_AT_LEAST_2_CHARACTERS })
    .max(50, { message: VALIDATION_MESSAGES.AUTH.NAME_CANNOT_EXCEED_50_CHARACTERS })
    .optional(),
  about: z
    .string()
    .max(500, { message: VALIDATION_MESSAGES.AUTH.DESCRIPTION_CANNOT_EXCEED_500_CHARACTERS })
    .optional(),
  service_radius_km: z
    .number()
    .int()
    .min(1)
    .max(500)
    .optional(),
})



export type OtpInputType = z.infer<typeof otpSchema>;
export type ProfileSchemaType = z.infer<typeof profileSchema>;
export type CustomerRegistrationInputType = z.infer<typeof customerRegistrationSchema>;