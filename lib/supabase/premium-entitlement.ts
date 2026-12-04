import { createClient } from "@/lib/supabase/server";
import { hasPremiumEntitlement } from "@/lib/premium-entitlement";

/**
 * Check only the signed-in user's own subscription rows through the regular
 * session client and the table's own-user RLS policy. Never use service_role
 * for a viewer entitlement check. Any query failure denies Premium access.
 */
export async function hasPremiumEntitlementForUser(userId: string): Promise<boolean> {
  if (!userId) return false;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("subscriptions")
      .select("status,current_period_end")
      .eq("user_id", userId)
      .in("status", ["active", "trialing"]);

    if (error) return false;
    return hasPremiumEntitlement(data);
  } catch {
    return false;
  }
}
