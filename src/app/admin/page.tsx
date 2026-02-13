"use client";

import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isAdminEmail } from "@/lib/auth";
import { AdminClient } from "./admin-client";

export default function AdminPage() {
  const { user, isLoaded, isSignedIn } = useUser();
  const router = useRouter();

  const email = user?.primaryEmailAddress?.emailAddress;
  const isAdmin = isAdminEmail(email);

  useEffect(() => {
    if (isLoaded && (!isSignedIn || !isAdmin)) {
      router.replace("/");
    }
  }, [isLoaded, isSignedIn, isAdmin, router]);

  if (!isLoaded || !isSignedIn || !isAdmin) {
    return null;
  }

  return <AdminClient email={email || ""} />;
}
