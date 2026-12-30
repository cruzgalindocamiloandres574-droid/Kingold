export const PASSWORD_MIN_LENGTH = 12;

// Keep this list aligned with the symbols accepted by Supabase Auth.
const PASSWORD_SYMBOLS = "!@#$%^&*()_+-=[]{};':\"\\\\|<>?,./`~";

/** Client-side guidance for new passwords; Supabase Auth remains the server-side authority. */
export function getPasswordPolicyError(password: string): string | null {
  if (Array.from(password).length < PASSWORD_MIN_LENGTH) {
    return "La contraseña debe tener al menos 12 caracteres.";
  }
  if (!/[a-z]/.test(password)) {
    return "Incluye al menos una letra minúscula.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Incluye al menos una letra mayúscula.";
  }
  if (!/[0-9]/.test(password)) {
    return "Incluye al menos un número.";
  }
  if (!Array.from(password).some((character) => PASSWORD_SYMBOLS.includes(character))) {
    return "Incluye al menos un símbolo permitido, como ! o #.";
  }
  return null;
}
