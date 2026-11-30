import { describe, expect, it } from "vitest";
import { settingsSchema, toSettingsInput } from "@/lib/settings/schema";

describe("settings", () => {
  const values = {
    swishNumber: "",
    bankgiro: "555-5555",
    bankAccount: "",
    payeeName: "FGV",
    reminderDays: 14,
    recipients: "a@example.org",
    paymentDeadline: "",
    warningDays: 14,
  };

  it("keeps the reminder time between 1 and 60 days", () => {
    expect(settingsSchema.safeParse(values).success).toBe(true);
    expect(settingsSchema.safeParse({ ...values, reminderDays: 0 }).error?.issues[0].message).toBe("daysInvalid");
    expect(settingsSchema.safeParse({ ...values, reminderDays: 61 }).error?.issues[0].message).toBe("daysInvalid");
  });

  it("sends an empty value as nothing, so that the server falls back to its configuration", () => {
    expect(toSettingsInput(values)).toEqual({
      swishNumber: null,
      bankgiro: "555-5555",
      bankAccount: null,
      payeeName: "FGV",
      reminderDays: 14,
      recipients: "a@example.org",
      paymentDeadline: null,
      warningDays: 14,
    });
  });

  it("takes the payment deadline as month and day, and warns 1 to 90 days before it", () => {
    expect(settingsSchema.safeParse({ ...values, paymentDeadline: "03-31" }).success).toBe(true);
    expect(settingsSchema.safeParse({ ...values, paymentDeadline: "31 mars" }).error?.issues[0].message).toBe("deadlineInvalid");
    expect(settingsSchema.safeParse({ ...values, warningDays: 0 }).error?.issues[0].message).toBe("warningDaysInvalid");
    expect(settingsSchema.safeParse({ ...values, warningDays: 91 }).error?.issues[0].message).toBe("warningDaysInvalid");
  });
});
