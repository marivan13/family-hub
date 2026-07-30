// Pure helpers — safe to import from Server Components.
// Dev login is intentionally local-only and never enabled in production builds.

export function isDevLoginAllowed(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.DEV_LOGIN_ENABLED === "true"
  );
}

export function getDevLoginEmail(): string | null {
  if (!isDevLoginAllowed()) return null;
  const email = process.env.DEV_LOGIN_EMAIL?.trim().toLowerCase();
  return email || null;
}
