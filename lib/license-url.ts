const CREATIVE_COMMONS_URL = "https://creativecommons.org/share-your-work/cclicenses/";
const PUBLIC_DOMAIN_MARK_URL = "https://creativecommons.org/publicdomain/mark/1.0/";
const CC0_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const COLOMBIAN_PUBLIC_DOMAIN_REFERENCE = "https://www.cancilleria.gov.co/normograma/compilacion/docs/ley_0023_1982.htm";

/**
 * Link to the exact Creative Commons license family declared by the catalogue.
 * Never turn an NC or ND license into a more permissive BY link.
 */
export function getLicenseUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return CREATIVE_COMMONS_URL;

  const primaryLicense = value.split(/[;|]/)[0].trim();
  if (/public\s+domain\s+mark|\bpdm\s*1\.0\b/i.test(primaryLicense)) {
    return PUBLIC_DOMAIN_MARK_URL;
  }
  if (/\bcc0\b/i.test(primaryLicense)) return CC0_URL;
  if (/public domain|dominio público/i.test(primaryLicense)) {
    return COLOMBIAN_PUBLIC_DOMAIN_REFERENCE;
  }

  const versionMatch = primaryLicense.match(/\b(1\.0|2\.0|2\.5|3\.0|4\.0)\b/);
  if (!versionMatch) return CREATIVE_COMMONS_URL;

  const normalizedLicense = primaryLicense.toLowerCase().replace(/[_\s]+/g, "-");
  const hasNonCommercial = /by-nc(?:-|$)|attribution-noncommercial/i.test(normalizedLicense);
  const hasNoDerivatives = /by-(?:nc-)?nd(?:-|$)|no-?derivatives|no-?derivs/i.test(normalizedLicense);
  const hasShareAlike = /by-(?:nc-)?sa(?:-|$)|sharealike/i.test(normalizedLicense);
  const hasAttribution = /\\bby(?:-|$)|\\battribution(?:-|$)/i.test(normalizedLicense);

  // A version number alone is not evidence of a Creative Commons BY license.
  if (!hasAttribution) return CREATIVE_COMMONS_URL;

  let family = "by";
  if (hasNonCommercial && hasNoDerivatives) family = "by-nc-nd";
  else if (hasNonCommercial && hasShareAlike) family = "by-nc-sa";
  else if (hasNonCommercial) family = "by-nc";
  else if (hasNoDerivatives) family = "by-nd";
  else if (hasShareAlike) family = "by-sa";

  const version = versionMatch[1];
  const jurisdiction = version === "3.0" && /\bUnited States\b|\bUS\b/i.test(primaryLicense) ? "us/" : "";
  return "https://creativecommons.org/licenses/" + family + "/" + version + "/" + jurisdiction;
}
