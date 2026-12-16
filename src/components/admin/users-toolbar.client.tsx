"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { DataFilter } from "@bloomper/fgv-web-ui/shell/data-filter";
import { TableSearch } from "@/components/table-search.client";

/**
 * Search and the status filter of the users list. Keycloak pages and searches, so both live in the address: the search
 * is sent when Enter is pressed or the box is left, and a change starts from the first page.
 */
export function UsersToolbar({ q, status, statuses }: { q: string; status: string | null; statuses: string[] }) {
  const t = useTranslations("Users");
  const tc = useTranslations("Common");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(q);
  const go = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(changes).forEach(([key, value]) => (value ? params.set(key, value) : params.delete(key)));
    params.delete("page");
    router.push(`${pathname}?${params}`);
  };

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        go({ q: query.trim() });
      }}
      onBlur={(event) => {
        if (event.target instanceof HTMLInputElement && query.trim() !== q) {
          go({ q: query.trim() });
        }
      }}
    >
      <TableSearch
        value={query}
        placeholder={t("search")}
        onChange={(value) => {
          setQuery(value);
          if (!value && q) {
            go({ q: null });
          }
        }}
      />
      <DataFilter
        title={t("status")}
        options={statuses.map((candidate, index) => ({
          label: t(`statuses.${candidate}`),
          value: candidate,
          sortKey: String(index),
        }))}
        selectedValues={new Set(status ? [status] : [])}
        // Keycloak filters on one status at a time: the last one ticked
        onSelect={(values) => go({ status: [...values].filter((value) => value !== status).at(-1) ?? null })}
        onClear={() => go({ status: null })}
      />
      {(q || status) && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setQuery("");
            go({ q: null, status: null });
          }}
          className="h-8 px-2 lg:px-3"
        >
          <X className="mr-2 h-4 w-4" />
          {tc("reset")}
        </Button>
      )}
    </form>
  );
}
