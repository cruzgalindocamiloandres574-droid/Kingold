// Compatibility entry point for Supabase confirmation and recovery email links.
// Keep one implementation for PKCE codes and token_hash OTP verification.
export { GET } from "../callback/route";
