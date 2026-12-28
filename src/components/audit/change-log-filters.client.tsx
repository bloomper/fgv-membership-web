"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@bloomper/fgv-web-ui/ui/select";
import { PeriodFilter } from "@bloomper/fgv-web-ui/shell/period-filter";
import { DataFilter } from "@bloomper/fgv-web-ui/shell/data-filter";
import { TableSearch } from "@/components/table-search.client";
import { actionLabel } from "@/components/audit/action-badge.client";

const ALL = "ALL";
const SEARCH_DELAY = 400;

/**
 * The change log's toolbar, as in Spexipedia and Spexregister: a search in what was changed, the event, the person and a
 * period. The filter travels in the address, so a filtered log can be linked to, and a change starts from the first page.
 */
export function ChangeLogFilters({
  q,
  action,
  actor,
  from,
  to,
  actions,
  actors,
}: {
  q?: string;
  action?: string;
  actor?: string;
  from?: string;
  to?: string;
  actions: string[];
  actors: { id: string; name?: string | null }[];
}) {
  const t = useTranslations("Audit");
  const tc = useTranslations("Common");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(q ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const go = (changes: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(changes).forEach(([key, value]) => (value ? params.set(key, value) : params.delete(key)));
    params.delete("page");
    router.push(`${pathname}?${params}`);
  };
  const actionItems = [
    { value: ALL, label: t("allActions") },
    ...actions.map((value) => ({ value, label: actionLabel(t, value) })),
  ];
  const filtered = Boolean(q || action || actor || from || to);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div
      role="search"
      aria-label={t("filters")}
      className="flex flex-wrap items-center gap-2"
    >
      <TableSearch
        value={query}
        placeholder={t("search")}
        onChange={(value) => {
          setQuery(value);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go({ q: value.trim() || undefined }), SEARCH_DELAY);
        }}
      />
      <Select
        value={action || ALL}
        onValueChange={(next) => next !== null && go({ action: next === ALL ? undefined : next })}
        items={actionItems}
      >
        <SelectTrigger
          size="sm"
          className="w-full sm:w-56"
          aria-label={t("what")}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {actionItems.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
            >
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <DataFilter
        title={t("who")}
        options={actors.map((person) => ({ value: person.id, label: person.name || person.id }))}
        selectedValues={new Set(actor ? [actor] : [])}
        // The server takes one person: the one picked last
        onSelect={(values) => go({ actor: [...values].find((value) => value !== actor) })}
        onClear={() => go({ actor: undefined })}
      />
      <PeriodFilter
        from={from}
        to={to}
        onChange={(nextFrom, nextTo) => go({ from: nextFrom, to: nextTo })}
      />
      {filtered && (
        <Button
          variant="ghost"
          onClick={() => {
            setQuery("");
            go({ q: undefined, action: undefined, actor: undefined, from: undefined, to: undefined });
          }}
          className="h-8 px-2 lg:px-3"
        >
          <X className="mr-2 h-4 w-4" />
          {tc("reset")}
        </Button>
      )}
    </div>
  );
}
