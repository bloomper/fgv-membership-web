"use client";

import { type ReactNode, useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Loader2, Search, UserSearch } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@bloomper/fgv-web-ui/ui/dialog";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { type FoundSpexare, searchSpexareAction } from "@/app/(app)/board/actions.server";
import { useActionFeedback } from "@/hooks/use-action-feedback";

/** Search the register by name, to pick a spexare. Found people are shown under the box. */
export function SpexareSearch({
  renderResult,
  autoFocus,
}: {
  renderResult: (person: FoundSpexare) => ReactNode;
  autoFocus?: boolean;
}) {
  const t = useTranslations("Members");
  const feedback = useActionFeedback();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<FoundSpexare[] | null>(null);
  const [pending, startTransition] = useTransition();
  const search = () => {
    if (pending || !query.trim()) {
      return;
    }
    startTransition(async () => {
      const result = await searchSpexareAction(query);

      if (feedback(result)) {
        setFound(result.data);
      }
    });
  };

  // Not a <form>: the search is used inside other forms (approving an account), and forms cannot be nested
  return (
    <div className="space-y-3">
      <div
        role="search"
        className="flex gap-2"
      >
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              // Searches, and keeps Enter from submitting a form around the search
              event.preventDefault();
              search();
            }
          }}
          placeholder={t("searchName")}
          aria-label={t("searchName")}
          autoFocus={autoFocus}
        />
        <Button
          type="button"
          variant="outline"
          disabled={pending || !query.trim()}
          onClick={search}
        >
          {pending ? <Loader2 className="animate-spin" /> : <Search />}
          {t("search")}
        </Button>
      </div>
      {found !== null &&
        (found.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("noneFound")}</p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto rounded-md border">
            {found.map((person) => (
              <li key={person.id}>{renderResult(person)}</li>
            ))}
          </ul>
        ))}
    </div>
  );
}

/** Opens a member's page from a search of the register, also for someone who is not a member this year. */
export function FindSpexareDialog() {
  const t = useTranslations("Members");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
      >
        <UserSearch />
        {t("findSpexare")}
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("findSpexare")}</DialogTitle>
            <DialogDescription>{t("findSpexareHint")}</DialogDescription>
          </DialogHeader>
          {open && (
            <SpexareSearch
              autoFocus
              renderResult={(person) => (
                <Link
                  href={`/board/members/${person.id}`}
                  className="hover:bg-accent/50 flex flex-col px-3 py-2"
                  onClick={() => setOpen(false)}
                >
                  <span className="text-link font-medium">{person.name}</span>
                  {person.email && <span className="text-muted-foreground text-xs">{person.email}</span>}
                </Link>
              )}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
