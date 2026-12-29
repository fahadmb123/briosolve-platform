import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const weekdayEnum = z.enum([
    VALIDATION_MESSAGES.USER_MANAGEMENT.MONDAY,
    VALIDATION_MESSAGES.USER_MANAGEMENT.TUESDAY,
    VALIDATION_MESSAGES.USER_MANAGEMENT.WEDNESDAY,
    VALIDATION_MESSAGES.USER_MANAGEMENT.THURSDAY,
    VALIDATION_MESSAGES.USER_MANAGEMENT.FRIDAY,
    VALIDATION_MESSAGES.USER_MANAGEMENT.SATURDAY,
    VALIDATION_MESSAGES.USER_MANAGEMENT.SUNDAY
]);

export const availabilitySlotSchema = z.object({
    day_of_week: weekdayEnum,
    start_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, VALIDATION_MESSAGES.USER_MANAGEMENT.INVALID_START_TIME_FORMAT_HH_MM),
    end_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, VALIDATION_MESSAGES.USER_MANAGEMENT.INVALID_END_TIME_FORMAT_HH_MM)
});

export const setProviderAvailabilitySchema = z.object({
    slots: z.array(availabilitySlotSchema)
});

export type SetProviderAvailabilityInputType = z.infer<typeof setProviderAvailabilitySchema>;

export const createAvailabilityOverrideSchema = z.object({
    override_date: z.string(),
    type: z.enum([VALIDATION_MESSAGES.USER_MANAGEMENT.DAY_OFF, VALIDATION_MESSAGES.USER_MANAGEMENT.CUSTOM_HOURS]),
    start_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, VALIDATION_MESSAGES.USER_MANAGEMENT.INVALID_START_TIME_FORMAT_HH_MM).optional().nullable(),
    end_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, VALIDATION_MESSAGES.USER_MANAGEMENT.INVALID_END_TIME_FORMAT_HH_MM).optional().nullable(),
    reason: z.string().max(255).optional().nullable()
});

export type CreateAvailabilityOverrideInputType = z.infer<typeof createAvailabilityOverrideSchema>;
