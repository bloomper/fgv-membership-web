"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { getAllFeeLevels, retireFeeLevel, saveFeeLevel } from "@/lib/fees/fees.server";
import { feeSchema, toFeeLevelInput } from "@/lib/fees/schema";
import { type ActionResult, toActionResult } from "@/lib/graphql.server";
import { Policies } from "@/utils/policy.server";
import { withPolicyAction } from "@/utils/route.server";

export async function saveFeeAction(id: string | null, input: z.input<typeof feeSchema>): Promise<ActionResult<null>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      await saveFeeLevel(toFeeLevelInput(id, feeSchema.parse(input)));
      revalidatePath("/admin/fees");
      return null;
    })
  );
}

/**
 * Makes next year's fees from a year's: the same kinds and amounts, with the year in the names moved on. Kinds the next
 * year has already are left alone. The answer is how many were made.
 */
export async function copyFeesAction(fromYear: number): Promise<ActionResult<number>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      const toYear = fromYear + 1;
      const fees = await getAllFeeLevels();
      const taken = new Set(fees.filter((fee) => fee.year === toYear).map((fee) => fee.kind));
      const rename = (name: string) => name.replaceAll(String(fromYear), String(toYear));
      let made = 0;

      for (const fee of fees.filter(
        (candidate) => candidate.year === fromYear && !candidate.lifetime && !candidate.retired
      )) {
        if (!taken.has(fee.kind)) {
          await saveFeeLevel(
            toFeeLevelInput(null, {
              kind: fee.kind,
              year: toYear,
              nameSv: rename(fee.nameSv),
              nameEn: rename(fee.nameEn),
              amount: fee.amount,
            })
          );
          taken.add(fee.kind);
          made++;
        }
      }
      revalidatePath("/admin/fees");
      return made;
    })
  );
}

/**
 * Takes all of a year's fees out of use, or offers them all again, in one go. Life fees are not a year's. The answer is
 * how many were changed.
 */
export async function retireYearAction(year: number, retired: boolean): Promise<ActionResult<number>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      const fees = (await getAllFeeLevels()).filter(
        (fee) => fee.year === year && !fee.lifetime && fee.retired !== retired
      );

      for (const fee of fees) {
        await retireFeeLevel(fee.id, retired);
      }
      revalidatePath("/admin/fees");
      return fees.length;
    })
  );
}

export async function retireFeeAction(id: string, retired: boolean): Promise<ActionResult<null>> {
  return withPolicyAction(Policies.admin.requireAdmin, () =>
    toActionResult(async () => {
      await retireFeeLevel(id, retired);
      revalidatePath("/admin/fees");
      return null;
    })
  );
}
