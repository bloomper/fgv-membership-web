import type { ComponentProps } from "react";
import { Page, PageHeader as FgvPageHeader } from "@bloomper/fgv-web-ui/shell/page-header";

export { Page };

/**
 * The shared `PageHeader`, with its description across the page's width instead of held to a narrow measure: the
 * descriptions here are short instructions that read better on one or two lines than wrapped into a column.
 */
export function PageHeader({ description, ...props }: ComponentProps<typeof FgvPageHeader>) {
  return (
    <div className="space-y-1">
      <FgvPageHeader {...props} />
      {description && <p className="text-muted-foreground text-sm text-pretty whitespace-pre-line">{description}</p>}
    </div>
  );
}
