const RATE_LIMIT_MESSAGE =
  "Too many attempts. Please wait about a minute before trying again.";
const INVALID_CREDENTIALS_MESSAGE =
  "Email or password is incorrect. Check the account exists in Supabase Auth.";
const EMAIL_NOT_CONFIRMED_MESSAGE =
  "Please confirm your email address before signing in.";
const AUTH_RATE_LIMIT_STORAGE_KEY = "flight-booking-auth-rate-limit-until";

export const AUTH_RATE_LIMIT_COOLDOWN_MS = 60_000;

type SupabaseAuthError = {
  message?: string;
  status?: number;
  code?: string;
};

export function isRateLimitError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const { code, message, status } = error as SupabaseAuthError;
  const normalizedMessage = message?.toLowerCase() ?? "";

  return (
    status === 429 ||
    code === "over_request_rate_limit" ||
    normalizedMessage.includes("too many requests") ||
    normalizedMessage.includes("rate limit")
  );
}

export function getAuthErrorMessage(error: unknown, fallbackAction: "login" | "signup") {
  if (isRateLimitError(error)) {
    return RATE_LIMIT_MESSAGE;
  }

  if (error && typeof error === "object" && "message" in error) {
    const { code, message } = error as SupabaseAuthError;
    const normalizedMessage = message?.toLowerCase() ?? "";

    if (
      code === "invalid_credentials" ||
      normalizedMessage.includes("invalid login credentials")
    ) {
      return INVALID_CREDENTIALS_MESSAGE;
    }

    if (code === "email_not_confirmed") {
      return EMAIL_NOT_CONFIRMED_MESSAGE;
    }

    if (message) {
      return message;
    }
  }

  return `An error occurred during ${fallbackAction}. Please try again.`;
}

export function getStoredAuthRateLimitRemainingMs() {
  if (typeof window === "undefined") {
    return 0;
  }

  const rateLimitUntil = Number(window.localStorage.getItem(AUTH_RATE_LIMIT_STORAGE_KEY));

  if (!Number.isFinite(rateLimitUntil)) {
    window.localStorage.removeItem(AUTH_RATE_LIMIT_STORAGE_KEY);
    return 0;
  }

  const remainingMs = rateLimitUntil - Date.now();

  if (remainingMs <= 0) {
    window.localStorage.removeItem(AUTH_RATE_LIMIT_STORAGE_KEY);
    return 0;
  }

  return remainingMs;
}

export function storeAuthRateLimitCooldown(cooldownMs = AUTH_RATE_LIMIT_COOLDOWN_MS) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    AUTH_RATE_LIMIT_STORAGE_KEY,
    String(Date.now() + cooldownMs)
  );
}
