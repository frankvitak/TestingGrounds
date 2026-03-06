import { kv } from "@vercel/kv";

const ADMIN_DOMAINS = ["caredge.com", "joinyaa.com"];
const KV_KEY = "approved-users";
const SEED_EMAIL = "frank.vitak@caredge.com";

export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const domain = email.split("@")[1]?.toLowerCase();
  return ADMIN_DOMAINS.includes(domain ?? "");
}

function isKvConfigured(): boolean {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

export async function getApprovedUsers(): Promise<string[]> {
  if (!isKvConfigured()) {
    // KV not available (local dev) — return empty; callers should fall back to domain check
    return [];
  }
  const list = await kv.get<string[]>(KV_KEY);
  if (!list) {
    const seed = [SEED_EMAIL];
    await kv.set(KV_KEY, seed);
    return seed;
  }
  return list;
}

export async function isApprovedUser(email: string | undefined | null): Promise<boolean> {
  if (!email) return false;
  // Domain check always wins — caredge.com / joinyaa.com can never be locked out by KV
  if (isAdminEmail(email)) return true;
  // Fall back to domain check when KV isn't configured (local dev)
  if (!isKvConfigured()) return false;
  const list = await getApprovedUsers();
  return list.includes(email.toLowerCase());
}
