import "server-only";

import { graphql } from "@/gql";
import type { ApproveAccountInput, UserInput, UserStatus } from "@/gql/graphql";
import { runMutation, runQuery } from "@/lib/graphql.server";

// The accounts of FGV's applications (admin.graphqls), which an administrator keeps.

export const USER_STATUSES: UserStatus[] = ["PENDING", "ACTIVE", "DEACTIVATED", "UNPAID", "UNVERIFIED"];

const UsersQuery = graphql(`
    query Users($search: String, $status: UserStatus, $first: Int, $max: Int) {
        users(search: $search, status: $status, first: $first, max: $max) {
            total
            items { id email displayName status createdAt }
        }
    }
`);

const UserQuery = graphql(`
    query User($id: ID!) {
        user(id: $id) {
            id email firstName lastName displayName locale enabled emailVerified status createdAt registrationMessage
            exempt exemptUntil exemptNote
            access { clientId name ladder highest consistent }
        }
    }
`);

const SetUserEnabledMutation = graphql(`
    mutation SetUserEnabled($id: ID!, $enabled: Boolean!) { setUserEnabled(id: $id, enabled: $enabled) { id } }
`);

const UpdateUserMutation = graphql(`
    mutation UpdateUser($id: ID!, $input: UserInput!) { updateUser(id: $id, input: $input) { emailVerified } }
`);

const SetApplicationAccessMutation = graphql(`
    mutation SetApplicationAccess($userId: ID!, $clientId: String!, $role: String, $notify: Boolean) {
        setApplicationAccess(userId: $userId, clientId: $clientId, role: $role, notify: $notify) { clientId }
    }
`);

const RejectUserMutation = graphql(`
    mutation RejectUser($id: ID!, $message: String, $notify: Boolean) { rejectUser(id: $id, message: $message, notify: $notify) }
`);

const NewAccountsQuery = graphql(`
    query NewAccounts {
        newAccounts { waiting spexareId user { id email displayName createdAt registrationMessage } }
    }
`);

const UnpaidAccountsQuery = graphql(`
    query UnpaidAccounts {
        unpaidAccounts { spexareId user { id email displayName } }
    }
`);

const ApproveAccountMutation = graphql(`
    mutation ApproveAccount($userId: ID!, $input: ApproveAccountInput!) {
        approveAccount(userId: $userId, input: $input) { waiting }
    }
`);

const SetAccountExemptMutation = graphql(`
    mutation SetAccountExempt($userId: ID!, $until: String, $note: String!) {
        setAccountExempt(userId: $userId, until: $until, note: $note) { id }
    }
`);

const RemoveAccountExemptMutation = graphql(`
    mutation RemoveAccountExempt($userId: ID!) { removeAccountExempt(userId: $userId) { id } }
`);

const ResendVerificationMutation = graphql(`
    mutation ResendVerification($id: ID!) { resendVerification(id: $id) }
`);

const SendSetPasswordEmailMutation = graphql(`
    mutation SendSetPasswordEmail($id: ID!) { sendSetPasswordEmail(id: $id) }
`);

const SendPasswordResetEmailMutation = graphql(`
    mutation SendPasswordResetEmail($id: ID!) { sendPasswordResetEmail(id: $id) }
`);

export async function listUsers(search: string, status: UserStatus | undefined, first: number, max: number) {
  return (await runQuery(UsersQuery, { search: search || null, status: status ?? null, first, max }))?.users;
}

export async function getUser(id: string) {
  return (await runQuery(UserQuery, { id }))?.user;
}

export async function setUserEnabled(id: string, enabled: boolean) {
  await runMutation(SetUserEnabledMutation, { id, enabled });
}

export async function updateUser(id: string, input: UserInput) {
  return (await runMutation(UpdateUserMutation, { id, input }))?.updateUser;
}

export async function setApplicationAccess(userId: string, clientId: string, role: string | null, notify: boolean) {
  await runMutation(SetApplicationAccessMutation, { userId, clientId, role, notify });
}

export async function rejectUser(id: string, message: string | null, notify: boolean) {
  await runMutation(RejectUserMutation, { id, message, notify });
}

export async function resendVerification(id: string) {
  await runMutation(ResendVerificationMutation, { id });
}

export async function sendSetPasswordEmail(id: string) {
  await runMutation(SendSetPasswordEmailMutation, { id });
}

export async function sendPasswordResetEmail(id: string) {
  await runMutation(SendPasswordResetEmailMutation, { id });
}

/** Registrants whose address is verified and who wait for approval, oldest first (spec 5.12). */
export async function listNewAccounts() {
  return (await runQuery(NewAccountsQuery, {}))?.newAccounts ?? [];
}

/** Who the payment rule would disable today (spec 5.14). */
export async function listUnpaidAccounts() {
  return (await runQuery(UnpaidAccountsQuery, {}))?.unpaidAccounts ?? [];
}

export async function approveAccount(userId: string, input: ApproveAccountInput) {
  return (await runMutation(ApproveAccountMutation, { userId, input }))?.approveAccount;
}

export async function setAccountExempt(userId: string, until: string | null, note: string) {
  await runMutation(SetAccountExemptMutation, { userId, until, note });
}

export async function removeAccountExempt(userId: string) {
  await runMutation(RemoveAccountExemptMutation, { userId });
}
