export function getSafeNext(value: string | null, origin: string): string {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/cuenta";
  }

  try {
    const resolved = new URL(value, origin);
    const expectedOrigin = new URL(origin).origin;
    if (resolved.origin !== expectedOrigin || resolved.pathname.startsWith("//")) return "/cuenta";
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/cuenta";
  }
}
