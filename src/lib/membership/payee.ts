/** Where members pay, as the API gives it: each is null or empty when it is not set up. */
export type PayeeDetails = {
    swishNumber?: string | null;
    bankgiro?: string | null;
    bankAccount?: string | null;
};

/** Whether members have somewhere to pay: a Swish number, a bankgiro or a bank account (Admin → Settings). */
export function hasPayee(payee: PayeeDetails | null | undefined): boolean {
    return !!(payee?.swishNumber?.trim() || payee?.bankgiro?.trim() || payee?.bankAccount?.trim());
}
