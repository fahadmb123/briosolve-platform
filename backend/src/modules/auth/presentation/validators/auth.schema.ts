import z from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const loginSchema = z.object({
    email: z.string().min(1, { message: VALIDATION_MESSAGES.AUTH.EMAIL_IS_REQUIRED }).email({ message: VALIDATION_MESSAGES.AUTH.INVALID_EMAIL_ADDRESS }),
    password: z.string().min(1, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_IS_REQUIRED }).min(6, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_BE_AT_LEAST_6_CHARACTERS }),
})
export const emailSchema = z.object({
    email: z.string().min(1, { message: VALIDATION_MESSAGES.AUTH.EMAIL_IS_REQUIRED }).email({ message: VALIDATION_MESSAGES.AUTH.INVALID_EMAIL_ADDRESS })
})
export const phoneSchema = z.object({
    phone: z.string().min(1, { message: VALIDATION_MESSAGES.AUTH.PHONE_NUMBER_IS_REQUIRED }).regex(/^\+[1-9]\d{4,14}$/, { message: VALIDATION_MESSAGES.AUTH.INVALID_PHONE_NUMBER_FORMAT })
})

export const resetPasswordSchema = z.object({
    password: z
        .string()
        .min(1, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_IS_REQUIRED })
        .min(8, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_BE_AT_LEAST_8_CHARACTERS })
        .max(64, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_CANNOT_EXCEED_64_CHARACTERS })
        .regex(/[A-Z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_UPPERCASE_LET })
        .regex(/[a-z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_LOWERCASE_LET })
        .regex(/[0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_NUMBER })
        .regex(/[^A-Za-z0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_SPECIAL_CHARA })
})

export const updatePasswordSchema = z.object({
    currentPassword: z
        .string()
        .min(1, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_IS_REQUIRED })
        .min(8, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_BE_AT_LEAST_8_CHARACTERS })
        .max(64, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_CANNOT_EXCEED_64_CHARACTERS })
        .regex(/[A-Z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_UPPERCASE_LET })
        .regex(/[a-z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_LOWERCASE_LET })
        .regex(/[0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_NUMBER })
        .regex(/[^A-Za-z0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_SPECIAL_CHARA }),
    newPassword: z
        .string()
        .min(1, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_IS_REQUIRED })
        .min(8, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_BE_AT_LEAST_8_CHARACTERS })
        .max(64, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_CANNOT_EXCEED_64_CHARACTERS })
        .regex(/[A-Z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_UPPERCASE_LET })
        .regex(/[a-z]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_LOWERCASE_LET })
        .regex(/[0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_NUMBER })
        .regex(/[^A-Za-z0-9]/, { message: VALIDATION_MESSAGES.AUTH.PASSWORD_MUST_CONTAIN_AT_LEAST_ONE_SPECIAL_CHARA })
})


export type ResetPasswordInputType = z.infer<typeof resetPasswordSchema>
export type EmailInputType = z.infer<typeof emailSchema>
export type LoginInputType = z.infer<typeof loginSchema>
export type UpdatePasswordType = z.infer<typeof updatePasswordSchema>
export type PhoneInputType = z.infer<typeof phoneSchema>