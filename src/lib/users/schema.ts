import { z } from "zod";
import { MAX_NAME } from "@/lib/register/schema";

export const MAX_REJECT_MESSAGE = 500;

/** The highest role on an application; empty takes all access away. */
export const accessSchema = z.object({
  clientId: z.string().min(1),
  role: z.string(),
  notify: z.boolean(),
});

export type AccessValues = z.infer<typeof accessSchema>;

export const rejectSchema = z.object({
  message: z.string().trim().max(MAX_REJECT_MESSAGE, "messageTooLong"),
  notify: z.boolean(),
});

export type RejectValues = z.infer<typeof rejectSchema>;

export const USER_LANGUAGES = ["sv", "en"] as const;

/** A user's name, email address (also the username) and language. */
export const userDetailsSchema = z.object({
  firstName: z.string().trim().min(1, "required").max(MAX_NAME, "tooLong"),
  lastName: z.string().trim().min(1, "required").max(MAX_NAME, "tooLong"),
  email: z.string().trim().pipe(z.email("emailInvalid").max(MAX_NAME, "tooLong")),
  locale: z.enum(USER_LANGUAGES),
});

export type UserDetailsValues = z.infer<typeof userDetailsSchema>;

export const userActionSchema = z.enum([
  "activate",
  "deactivate",
  "resendVerification",
  "setPassword",
  "resetPassword",
]);

export type UserAction = z.infer<typeof userActionSchema>;

export const MAX_NOTE = 500;

/**
 * Approving a new account (spec 5.12): a spexare (existing, new or none) and a membership (none, ask them to pay, waive,
 * or paid already). The kind follows the spexare, which the server checks.
 */
export const approveSchema = z
  .object({
    spexare: z.enum(["EXISTING", "NEW", "NONE"]),
    spexareId: z.string(),
    membership: z.enum(["NONE", "REQUEST", "WAIVE", "PAID"]),
    feeLevelId: z.string(),
    paidOn: z.string(),
    amount: z.string(),
    how: z.enum(["SWISH", "BANK_TRANSFER", "CASH"]),
    note: z.string().trim().max(MAX_NOTE, "messageTooLong"),
    notifyUser: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.spexare === "EXISTING" && !values.spexareId) {
      context.addIssue({ code: "custom", path: ["spexareId"], message: "spexareRequired" });
    }
    if (values.membership !== "NONE" && !values.feeLevelId) {
      context.addIssue({ code: "custom", path: ["feeLevelId"], message: "feeRequired" });
    }
    if ((values.membership === "NONE" || values.membership === "WAIVE") && !values.note) {
      context.addIssue({ code: "custom", path: ["note"], message: "required" });
    }
    if (values.membership === "PAID" && values.amount && !/^\d+$/.test(values.amount)) {
      context.addIssue({ code: "custom", path: ["amount"], message: "amountInvalid" });
    }
  });

export type ApproveValues = z.infer<typeof approveSchema>;

/** Exempt from the payment rule (spec 5.14), until a day or for good, with a note saying why. */
export const exemptSchema = z.object({
  until: z.string(),
  note: z.string().trim().min(1, "required").max(MAX_NOTE, "messageTooLong"),
});

export type ExemptValues = z.infer<typeof exemptSchema>;
