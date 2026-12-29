"use client";

import { useId, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Checkbox } from "@bloomper/fgv-web-ui/ui/checkbox";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { NativeSelect, NativeSelectOption } from "@bloomper/fgv-web-ui/ui/native-select";
import { Textarea } from "@bloomper/fgv-web-ui/ui/textarea";
import { ConfirmButton } from "@bloomper/fgv-web-ui/shell/confirm-button";
import { FormError } from "@/components/form-error";
import {
  rejectUserAction,
  removeExemptAction,
  setAccessAction,
  setExemptAction,
  updateUserAction,
  userAction,
} from "@/app/(app)/admin/users/actions.server";
import { DateInput } from "@/components/date-input.client";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { MAX_NAME } from "@/lib/register/schema";
import { roleLabel } from "@/utils/roles";
import {
  type AccessValues,
  accessSchema,
  type ExemptValues,
  exemptSchema,
  MAX_NOTE,
  MAX_REJECT_MESSAGE,
  type RejectValues,
  rejectSchema,
  USER_LANGUAGES,
  type UserAction,
  type UserDetailsValues,
  userDetailsSchema,
} from "@/lib/users/schema";

/** The highest role on one application; the roles below it come with it, and an empty choice takes everything away. */
export function AccessForm({
  userId,
  clientId,
  ladder,
  highest,
}: {
  userId: string;
  clientId: string;
  ladder: string[];
  highest: string | null;
}) {
  const t = useTranslations("Users");
  const tr = useTranslations("Roles");
  const id = useId();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const form = useForm<AccessValues>({
    resolver: zodResolver(accessSchema),
    defaultValues: { clientId, role: highest ?? "", notify: true },
  });

  return (
    <form
      className="flex flex-wrap items-center gap-3"
      onSubmit={form.handleSubmit((values) =>
        startTransition(async () => {
          feedback(await setAccessAction(userId, values), t("saved"));
        })
      )}
    >
      <NativeSelect
        aria-label={t("role")}
        {...form.register("role")}
      >
        <NativeSelectOption value="">{t("noAccess")}</NativeSelectOption>
        {ladder.map((role) => (
          <NativeSelectOption
            key={role}
            value={role}
          >
            {roleLabel(tr, role)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <div className="flex min-h-9 items-center gap-2">
        <Controller
          control={form.control}
          name="notify"
          render={({ field }) => (
            <Checkbox
              id={`${id}-notify`}
              checked={field.value}
              onCheckedChange={(value) => field.onChange(value === true)}
            />
          )}
        />
        <Label
          htmlFor={`${id}-notify`}
          className="text-sm"
        >
          {t("notify")}
        </Label>
      </div>
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
      >
        {t("save")}
      </Button>
    </form>
  );
}

/** The user's name, address and language. A new address has to be confirmed by its owner, which the form says. */
export function UserDetailsForm({ userId, details }: { userId: string; details: UserDetailsValues }) {
  const t = useTranslations("Users");
  const id = useId();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const form = useForm<UserDetailsValues>({ resolver: zodResolver(userDetailsSchema), defaultValues: details });
  const { errors, defaultValues } = form.formState;

  return (
    <form
      noValidate
      className="grid max-w-xl gap-4 sm:grid-cols-2"
      onSubmit={form.handleSubmit((values) =>
        startTransition(async () => {
          const moved = values.email.toLowerCase() !== defaultValues?.email?.toLowerCase();

          if (feedback(await updateUserAction(userId, values), moved ? t("savedAddress") : t("saved"))) {
            form.reset(values);
          }
        })
      )}
    >
      <div className="space-y-2">
        <Label htmlFor={`${id}-first`}>{t("firstName")}</Label>
        <Input
          id={`${id}-first`}
          maxLength={MAX_NAME}
          {...form.register("firstName")}
        />
        <FormError message={errors.firstName?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-last`}>{t("lastName")}</Label>
        <Input
          id={`${id}-last`}
          maxLength={MAX_NAME}
          {...form.register("lastName")}
        />
        <FormError message={errors.lastName?.message} />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={`${id}-email`}>{t("email")}</Label>
        <Input
          id={`${id}-email`}
          type="email"
          maxLength={MAX_NAME}
          aria-describedby={`${id}-email-help`}
          {...form.register("email")}
        />
        <p
          id={`${id}-email-help`}
          className="text-muted-foreground text-xs"
        >
          {t("emailHelp")}
        </p>
        <FormError message={errors.email?.message} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-language`}>{t("language")}</Label>
        <NativeSelect
          id={`${id}-language`}
          className="w-full"
          aria-describedby={`${id}-language-help`}
          {...form.register("locale")}
        >
          {USER_LANGUAGES.map((language) => (
            <NativeSelectOption
              key={language}
              value={language}
            >
              {t(`languages.${language}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <p
          id={`${id}-language-help`}
          className="text-muted-foreground text-xs"
        >
          {t("languageHelp")}
        </p>
      </div>
      <div className="sm:col-span-2">
        <Button
          type="submit"
          variant="outline"
          disabled={pending}
        >
          {t("save")}
        </Button>
      </div>
    </form>
  );
}

/** Activate, deactivate and the emails an administrator can send; deactivating asks first. */
export function UserActionButton({
  userId,
  action,
  label,
  confirm,
}: {
  userId: string;
  action: UserAction;
  label: string;
  confirm?: string;
}) {
  const t = useTranslations("Users");
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();

  if (confirm) {
    return (
      <ConfirmButton
        label={label}
        title={confirm}
        onConfirm={async () => {
          feedback(await userAction(userId, action), t("done"));
        }}
      />
    );
  }
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          feedback(await userAction(userId, action), t("done"));
        })
      }
    >
      {label}
    </Button>
  );
}

/** Deletes an account that waits for approval, with a message to the user if wanted. */
export function RejectForm({ userId }: { userId: string }) {
  const t = useTranslations("Users");
  const id = useId();
  const feedback = useActionFeedback();
  const form = useForm<RejectValues>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { message: "", notify: true },
  });

  return (
    <form
      className="max-w-xl space-y-3"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="space-y-2">
        <Label htmlFor={`${id}-message`}>{t("rejectMessage")}</Label>
        <Textarea
          id={`${id}-message`}
          rows={3}
          maxLength={MAX_REJECT_MESSAGE}
          {...form.register("message")}
        />
        <FormError message={form.formState.errors.message?.message} />
      </div>
      <div className="flex min-h-9 items-center gap-2">
        <Controller
          control={form.control}
          name="notify"
          render={({ field }) => (
            <Checkbox
              id={`${id}-notify`}
              checked={field.value}
              onCheckedChange={(value) => field.onChange(value === true)}
            />
          )}
        />
        <Label
          htmlFor={`${id}-notify`}
          className="text-sm"
        >
          {t("notify")}
        </Label>
      </div>
      <ConfirmButton
        label={t("rejectSubmit")}
        title={t("confirmReject")}
        variant="destructive"
        onConfirm={async () => {
          if (await form.trigger()) {
            feedback(await rejectUserAction(userId, form.getValues()));
          }
        }}
      />
    </form>
  );
}

/**
 * Exempt from the payment rule (spec 5.14): never disabled for not paying, until a day or for good. An exempt account
 * shows its note and can have the exemption taken away.
 */
export function ExemptForm({
  userId,
  exempt,
  until,
  note,
}: {
  userId: string;
  exempt: boolean;
  until: string | null;
  note: string | null;
}) {
  const t = useTranslations("Users");
  const id = useId();
  const feedback = useActionFeedback();
  const [pending, startTransition] = useTransition();
  const form = useForm<ExemptValues>({
    resolver: zodResolver(exemptSchema),
    defaultValues: { until: "", note: "" },
  });

  if (exempt) {
    return (
      <div className="space-y-2">
        <p className="text-sm">
          {until ? t("exemptUntil", { until }) : t("exemptForGood")}
          {note && <span className="text-muted-foreground"> · {note}</span>}
        </p>
        <ConfirmButton
          label={t("removeExempt")}
          title={t("confirmRemoveExempt")}
          variant="outline"
          onConfirm={async () => {
            feedback(await removeExemptAction(userId), t("saved"));
          }}
        />
      </div>
    );
  }
  return (
    <form
      className="grid max-w-xl gap-3 sm:grid-cols-[12rem_1fr]"
      onSubmit={form.handleSubmit((values) =>
        startTransition(async () => {
          if (feedback(await setExemptAction(userId, values), t("saved"))) {
            form.reset();
          }
        })
      )}
    >
      <div className="space-y-2">
        <Label htmlFor={`${id}-until`}>{t("exemptUntilLabel")}</Label>
        <DateInput
          id={`${id}-until`}
          {...form.register("until")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-note`}>{t("exemptNote")}</Label>
        <Input
          id={`${id}-note`}
          maxLength={MAX_NOTE}
          {...form.register("note")}
        />
        <FormError message={form.formState.errors.note?.message} />
      </div>
      <div className="sm:col-span-2">
        <Button
          type="submit"
          variant="outline"
          disabled={pending}
        >
          {t("makeExempt")}
        </Button>
      </div>
    </form>
  );
}
