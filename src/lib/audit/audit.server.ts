import "server-only";

import { graphql } from "@/gql";
import { runQuery } from "@/lib/graphql.server";

// Who changed what (admin.graphqls).

export const AUDIT_PAGE_SIZE = 25;

/** What the change log is filtered by; each part may be missing. Days are yyyy-mm-dd. */
export type AuditSearch = { q?: string; action?: string; actor?: string; from?: string; to?: string };

const AuditLogQuery = graphql(`
    query AuditLog($first: Int, $max: Int, $action: String, $actor: ID, $from: String, $to: String, $q: String) {
        auditLog(first: $first, max: $max, action: $action, actor: $actor, from: $from, to: $to, q: $q) {
            at actor actorName action subject detail
        }
    }
`);

const AuditChoicesQuery = graphql(`
    query AuditChoices { auditActions auditActors { id name } }
`);

export async function getAuditLog(first: number, max: number, search: AuditSearch = {}) {
  return (
    (
      await runQuery(AuditLogQuery, {
        first,
        max,
        action: search.action ?? null,
        actor: search.actor ?? null,
        from: search.from ?? null,
        to: search.to ?? null,
        q: search.q ?? null,
      })
    )?.auditLog ?? []
  );
}

/** The actions and the people in the log, for the filters. */
export async function getAuditChoices() {
  const choices = await runQuery(AuditChoicesQuery, {});

  return { actions: choices?.auditActions ?? [], actors: choices?.auditActors ?? [] };
}
