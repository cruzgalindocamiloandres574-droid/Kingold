export type PremiumSubscription = {
  status?: unknown;
  current_period_end?: unknown;
};

const ENTITLED_STATUSES = new Set(["active", "trialing"]);

/**
 * Premium access is valid only while the billing provider reports an active
 * or trialing subscription whose current paid/trial period has not ended.
 * Missing or malformed expiration data fails closed.
 */
export function hasPremiumEntitlement(
  subscriptions: unknown,
  nowMilliseconds = Date.now(),
): boolean {
  if (!Array.isArray(subscriptions) || !Number.isFinite(nowMilliseconds)) return false;

  return subscriptions.some((candidate) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return false;
    const subscription = candidate as PremiumSubscription;
    if (typeof subscription.status !== "string" || !ENTITLED_STATUSES.has(subscription.status)) return false;
    if (typeof subscription.current_period_end !== "string") return false;

    const expiresAt = Date.parse(subscription.current_period_end);
    return Number.isFinite(expiresAt) && expiresAt > nowMilliseconds;
  });
}

/** Hide Premium inventory from viewers without a verified current entitlement. */
export function shouldHidePremiumContent(
  requiresPremium: unknown,
  hasEntitlement: boolean,
): boolean {
  return requiresPremium === true && !hasEntitlement;
}
