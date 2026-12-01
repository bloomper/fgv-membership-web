import { describe, expect, it } from "vitest";
import { recordWithoutRequestSchema } from "@/lib/members/schema";
import { settingsSchema } from "@/lib/settings/schema";

const message = (result: { success: boolean; error?: { issues: { message: string }[] } }) => result.error?.issues[0]?.message;

describe("number fields", () => {
  // An empty number field gives NaN, which zod refused with its own English message instead of the field's
  it("say what is wrong in the field's own words when empty or not whole", () => {
    const base = { fees: ["std"], paidOn: "2026-12-01", how: "SWISH", note: "" };

    expect(message(recordWithoutRequestSchema.safeParse({ ...base, amount: Number.NaN }))).toBe("amountInvalid");
    expect(message(recordWithoutRequestSchema.safeParse({ ...base, amount: 1.5 }))).toBe("amountInvalid");
    expect(message(recordWithoutRequestSchema.safeParse({ ...base, amount: 0 }))).toBe("amountInvalid");
    expect(recordWithoutRequestSchema.safeParse({ ...base, amount: 200 }).success).toBe(true);
  });

  it("do so in the settings too", () => {
    const issues = settingsSchema.safeParse({ reminderDays: Number.NaN }).error?.issues ?? [];

    expect(issues.find((issue) => issue.path[0] === "reminderDays")?.message).toBe("daysInvalid");
  });
});
