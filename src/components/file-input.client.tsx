"use client";

import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FileUp } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { cn } from "@/utils/utils";

/**
 * A file field in the application's language. The browser's own control says "Choose file" / "No file chosen" in the
 * browser's language, whatever the locale cookie says, so the native input is hidden and a translated button opens it.
 * The input keeps the `id`, so a `Label` with `htmlFor` still names it, and its `name`, so the surrounding form's
 * `FormData` still carries the file.
 */
export function FileInput({
  id,
  name,
  accept,
  required,
  disabled,
  className,
  onChange,
}: {
  id: string;
  name?: string;
  accept?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  onChange?: (file: File | null) => void;
}) {
  const t = useTranslations("Common");
  const input = useRef<HTMLInputElement>(null);
  const nameId = useId();
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <div
      className={cn(
        "border-input dark:bg-input/30 relative flex h-9 w-full min-w-0 items-center gap-3 rounded-md border bg-transparent pr-3 pl-1 shadow-xs md:text-sm",
        disabled && "opacity-50",
        className
      )}
    >
      <input
        ref={input}
        id={id}
        name={name}
        type="file"
        accept={accept}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const chosen = event.target.files?.[0] ?? null;

          setFileName(chosen?.name ?? null);
          onChange?.(chosen);
        }}
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="h-7"
        disabled={disabled}
        aria-describedby={nameId}
        onClick={() => input.current?.click()}
      >
        <FileUp aria-hidden /> {t("chooseFile")}
      </Button>
      <span
        id={nameId}
        className={cn("truncate", !fileName && "text-muted-foreground")}
      >
        {fileName ?? t("noFileChosen")}
      </span>
    </div>
  );
}
