import { z } from "zod";
import type { SettingsInput } from "@/gql/graphql";

export const settingsSchema = z.object({
  swishNumber: z.string().trim().max(50, "tooLong"),
  bankgiro: z.string().trim().max(50, "tooLong"),
  bankAccount: z.string().trim().max(100, "tooLong"),
  payeeName: z.string().trim().max(100, "tooLong"),
  reminderDays: z.number("daysInvalid").int("daysInvalid").min(1, "daysInvalid").max(60, "daysInvalid"),
  recipients: z.string().trim().max(2000, "tooLong"),
  // MM-dd; empty falls back to 03-31 (spec 5.14)
  paymentDeadline: z
    .string()
    .trim()
    .regex(/^(\d{2}-\d{2})?$/, "deadlineInvalid"),
  warningDays: z.number("warningDaysInvalid").int("warningDaysInvalid").min(1, "warningDaysInvalid").max(90, "warningDaysInvalid"),
});

export type SettingsValues = z.infer<typeof settingsSchema>;

/** An empty value falls back to the server's configuration. */
export function toSettingsInput(values: SettingsValues): SettingsInput {
  return {
    swishNumber: values.swishNumber || null,
    bankgiro: values.bankgiro || null,
    bankAccount: values.bankAccount || null,
    payeeName: values.payeeName || null,
    reminderDays: values.reminderDays,
    recipients: values.recipients || null,
    paymentDeadline: values.paymentDeadline || null,
    warningDays: values.warningDays,
  };
}
