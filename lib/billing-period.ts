export function addOneMonthPreservingLocalTime(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const millisecond = Number(((match[7] || "") + "000").slice(0, 3));
  const offsetSign = match[9] === "-" ? -1 : 1;
  const offsetMinutes = match[8] === "Z"
    ? 0
    : offsetSign * (Number(match[10]) * 60 + Number(match[11]));

  if (
    year < 1000
    || month < 1 || month > 12
    || day < 1 || day > 31
    || hour > 23 || minute > 59 || second > 59
    || Math.abs(offsetMinutes) > 14 * 60
    || (Math.abs(offsetMinutes) === 14 * 60 && Number(match[11]) !== 0)
  ) {
    return null;
  }

  const parsedWallTime = new Date(Date.UTC(year, month - 1, day, hour, minute, second, millisecond));
  if (
    parsedWallTime.getUTCFullYear() !== year
    || parsedWallTime.getUTCMonth() !== month - 1
    || parsedWallTime.getUTCDate() !== day
    || parsedWallTime.getUTCHours() !== hour
    || parsedWallTime.getUTCMinutes() !== minute
    || parsedWallTime.getUTCSeconds() !== second
  ) {
    return null;
  }

  // Work with the wall-clock components represented by debit_date, not the
  // parsed UTC date. This preserves the billing calendar day in the provider's
  // offset, even when the timestamp crosses midnight after UTC conversion.
  const firstOfNextMonth = new Date(Date.UTC(year, month, 1));
  const targetYear = firstOfNextMonth.getUTCFullYear();
  const targetMonth = firstOfNextMonth.getUTCMonth();
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDayOfTargetMonth);
  const nextLocalWallTime = Date.UTC(
    targetYear,
    targetMonth,
    targetDay,
    hour,
    minute,
    second,
    millisecond,
  );
  const nextInstant = nextLocalWallTime - offsetMinutes * 60_000;

  return new Date(nextInstant).toISOString();
}

/**
 * Cap a successful invoice's paid window at the next scheduled installment.
 * A retry can move this invoice's debit date forward, but it must not move
 * the next unpaid billing boundary with it.
 */
export function getInvoicePaidPeriodEnd(
  invoiceDebitDate: string,
  nextInstallmentDate?: string | null,
): string | null {
  const nominalEnd = addOneMonthPreservingLocalTime(invoiceDebitDate);
  if (!nominalEnd) return null;
  if (typeof nextInstallmentDate !== "string" || nextInstallmentDate.trim() === "") {
    return null;
  }

  const debitTime = Date.parse(invoiceDebitDate);
  const nextInstallmentTime = Date.parse(nextInstallmentDate);
  const nominalEndTime = Date.parse(nominalEnd);
  if (!Number.isFinite(nextInstallmentTime) || !Number.isFinite(debitTime) || !Number.isFinite(nominalEndTime)) {
    return null;
  }

  // A next-installment date at or before the paid invoice's actual debit date
  // is stale or contradictory. Fail closed rather than granting a fresh month
  // that may overlap an unpaid installment. The caller may retry reconciliation
  // after the provider exposes its current schedule.
  if (nextInstallmentTime <= debitTime) return null;
  return nextInstallmentTime < nominalEndTime
    ? new Date(nextInstallmentTime).toISOString()
    : nominalEnd;
}

export type ScheduledInstallment = {
  id: string | number;
  preapproval_id?: string;
  type?: string;
  status?: string;
  summarized?: string;
  debit_date?: string | null;
};

/**
 * Find the next unpaid scheduled invoice after the actual debit of a paid
 * invoice. The provider keeps the future invoice schedule when a past invoice
 * is retried, so this boundary does not drift with the retry's debit_date.
 */
export function getNextUnpaidInstallmentDate(
  paidInvoice: { id: string | number; preapproval_id: string; debit_date: string },
  invoices: readonly ScheduledInstallment[],
): string | null {
  const paidInvoiceId = String(paidInvoice.id).trim();
  const preapprovalId = paidInvoice.preapproval_id.trim();
  const paidDebitTime = Date.parse(paidInvoice.debit_date);
  if (!paidInvoiceId || !preapprovalId || !Number.isFinite(paidDebitTime)) return null;

  const seenIds = new Set<string>();
  const candidates: Array<{ debitTime: number; debitDate: string }> = [];

  for (const invoice of invoices) {
    if (!invoice || invoice.id === null || invoice.id === undefined) return null;
    const id = String(invoice.id).trim();
    if (!id || seenIds.has(id)) return null;
    seenIds.add(id);

    if (id === paidInvoiceId || invoice.preapproval_id !== preapprovalId) continue;
    if (invoice.type !== "scheduled" || invoice.status !== "scheduled") continue;

    const debitDate = invoice.debit_date;
    if (typeof debitDate !== "string" || !Number.isFinite(Date.parse(debitDate))) return null;
    const debitTime = Date.parse(debitDate);
    if (debitTime <= paidDebitTime) continue;

    // Only a still-pending scheduled invoice is an unpaid billing boundary.
    // Unknown summary states are ambiguous and must not grant extra access.
    if (invoice.summarized !== "pending") return null;
    candidates.push({ debitTime, debitDate });
  }

  if (!candidates.length) return null;
  candidates.sort((left, right) => left.debitTime - right.debitTime);
  return candidates[0].debitDate;
}
