const ADMIN_DOMAINS = ["caredge.com", "joinyaa.com"];

export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const domain = email.split("@")[1]?.toLowerCase();
  return ADMIN_DOMAINS.includes(domain ?? "");
}
