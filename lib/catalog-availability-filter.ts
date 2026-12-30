/**
 * The staging inventory currently has no public-eligible upcoming or
 * source-pending records. These filters otherwise scan tens of thousands
 * of unverified placeholders and can exceed the database statement timeout.
 * Administrators retain the full review path.
 */
export function shouldReturnEmptyPublicAvailabilityPage(
  isAdmin: boolean,
  playback: string | null,
): boolean {
  return !isAdmin && (playback === "soon" || playback === "pending");
}

/** Visitors must not open an upcoming or pending title by guessing its UUID. */
export function shouldHideUnavailableTitleDetail(
  isAdmin: boolean,
  status: string | null | undefined,
): boolean {
  return !isAdmin && status !== "available";
}
