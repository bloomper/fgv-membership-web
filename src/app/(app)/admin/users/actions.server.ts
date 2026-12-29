"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { type ActionResult, toActionResult } from "@/lib/graphql.server";
import {
  approveAccount,
  rejectUser,
  removeAccountExempt,
  setAccountExempt,
  resendVerification,
  sendPasswordResetEmail,
  sendSetPasswordEmail,
  setApplicationAccess,
  setUserEnabled,
  updateUser,
} from "@/lib/users/users.server";
import {
  accessSchema,
  approveSchema,
  exemptSchema,
  rejectSchema,
  type UserAction,
  userActionSchema,
  userDetailsSchema,
} from "@/lib/users/schema";
import { Policies } from "@/utils/policy.server";
import { withPolicyAction } from "@/utils/route.server";

function refresh(userId: string) {
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  revalidatePath("/admin/users/new");
  revalidatePath("/admin/users/unpaid");
}

/** An empty role takes away all access to the application. */
export async function setAccessAction(
  userId: string,
  input: z.input<typeof accessSchema>
): Promise<ActionResult<null>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      const values = accessSchema.parse(input);

      await setApplicationAccess(userId, values.clientId, values.role || null, values.notify);
      refresh(userId);
      return null;
    })
  );
}

/** Changes the user's name, address and language; a new address is unverified until its owner confirms it. */
export async function updateUserAction(
  userId: string,
  input: z.input<typeof userDetailsSchema>
): Promise<ActionResult<null>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      await updateUser(userId, userDetailsSchema.parse(input));
      refresh(userId);
      return null;
    })
  );
}

export async function userAction(userId: string, action: UserAction): Promise<ActionResult<null>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      switch (userActionSchema.parse(action)) {
        case "activate":
          await setUserEnabled(userId, true);
          break;
        case "deactivate":
          await setUserEnabled(userId, false);
          break;
        case "resendVerification":
          await resendVerification(userId);
          break;
        case "setPassword":
          await sendSetPasswordEmail(userId);
          break;
        case "resetPassword":
          await sendPasswordResetEmail(userId);
          break;
      }
      refresh(userId);
      return null;
    })
  );
}

export async function rejectUserAction(
  userId: string,
  input: z.input<typeof rejectSchema>
): Promise<ActionResult<null>> {
  const result = await withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      const values = rejectSchema.parse(input);

      await rejectUser(userId, values.message || null, values.notify);
      refresh(userId);
      return null;
    })
  );

  if (result.ok) {
    redirect("/admin/users?status=PENDING");
  }
  return result;
}

/** Approves a new account with a spexare and a membership (spec 5.12); returns whether it now waits for a payment. */
export async function approveAccountAction(
  userId: string,
  input: z.input<typeof approveSchema>
): Promise<ActionResult<{ waiting: boolean }>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      const values = approveSchema.parse(input);
      const paid = values.membership === "PAID";
      const approved = await approveAccount(userId, {
        spexare: values.spexare,
        spexareId: values.spexare === "EXISTING" ? values.spexareId : null,
        membership: values.membership,
        feeLevelId: values.membership === "NONE" ? null : values.feeLevelId,
        paidOn: paid && values.paidOn ? values.paidOn : null,
        amount: paid && values.amount ? Number(values.amount) : null,
        how: paid ? values.how : null,
        note: values.note || null,
        notifyUser: values.notifyUser,
      });

      refresh(userId);
      return { waiting: approved?.waiting ?? false };
    })
  );
}

export async function setExemptAction(userId: string, input: z.input<typeof exemptSchema>): Promise<ActionResult<null>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      const values = exemptSchema.parse(input);

      await setAccountExempt(userId, values.until || null, values.note);
      refresh(userId);
      return null;
    })
  );
}

export async function removeExemptAction(userId: string): Promise<ActionResult<null>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      await removeAccountExempt(userId);
      refresh(userId);
      return null;
    })
  );
}
