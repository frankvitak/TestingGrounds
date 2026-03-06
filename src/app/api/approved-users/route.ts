import { NextRequest, NextResponse } from "next/server";
import { kv } from "@vercel/kv";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { getApprovedUsers, isAdminEmail } from "@/lib/auth";

const KV_KEY = "approved-users";

function isKvConfigured(): boolean {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function getCallerEmail(): Promise<string | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  return user.emailAddresses[0]?.emailAddress?.toLowerCase() ?? null;
}

export async function GET() {
  const email = await getCallerEmail();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Domain check short-circuits before any KV call — caredge.com/joinyaa.com can never be locked out
  if (isAdminEmail(email)) {
    const users = await getApprovedUsers().catch(() => [email]);
    return NextResponse.json({ users });
  }

  // External users must be in the KV list
  const kvAvailable = isKvConfigured();
  if (!kvAvailable) {
    return NextResponse.json({ error: "Not approved" }, { status: 403 });
  }
  const users = await getApprovedUsers();
  if (!users.includes(email)) {
    return NextResponse.json({ error: "Not approved" }, { status: 403 });
  }
  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const email = await getCallerEmail();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isKvConfigured()) {
    return NextResponse.json({ error: "KV not available in local dev" }, { status: 501 });
  }

  const users = await getApprovedUsers();
  if (!isAdminEmail(email) && !users.includes(email)) {
    return NextResponse.json({ error: "Not approved" }, { status: 403 });
  }

  const body = await req.json();
  const newEmail = (body.email as string)?.trim().toLowerCase();
  if (!newEmail || !newEmail.includes("@")) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  if (users.includes(newEmail)) {
    return NextResponse.json({ users });
  }

  const updated = [...users, newEmail];
  await kv.set(KV_KEY, updated);
  return NextResponse.json({ users: updated });
}

export async function DELETE(req: NextRequest) {
  const email = await getCallerEmail();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isKvConfigured()) {
    return NextResponse.json({ error: "KV not available in local dev" }, { status: 501 });
  }

  const users = await getApprovedUsers();
  if (!isAdminEmail(email) && !users.includes(email)) {
    return NextResponse.json({ error: "Not approved" }, { status: 403 });
  }

  const body = await req.json();
  const removeEmail = (body.email as string)?.trim().toLowerCase();

  if (removeEmail === email) {
    return NextResponse.json({ error: "Cannot remove yourself" }, { status: 400 });
  }

  const updated = users.filter((u) => u !== removeEmail);
  await kv.set(KV_KEY, updated);
  return NextResponse.json({ users: updated });
}
