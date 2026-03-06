"use client";

import { useUser } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import { AdminClient } from "./admin-client";
import { Shield } from "lucide-react";

const ADMIN_DOMAINS = ["caredge.com", "joinyaa.com"];

function isDomainAdmin(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase();
  return ADMIN_DOMAINS.includes(domain ?? "");
}

export default function AdminPage() {
  const { user, isLoaded, isSignedIn } = useUser();
  const [approved, setApproved] = useState<boolean | null>(null);

  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    // Domain users are always approved — skip the API call entirely
    if (isDomainAdmin(email)) {
      setApproved(true);
      return;
    }
    fetch("/api/approved-users")
      .then((r) => {
        if (r.status === 403) {
          setApproved(false);
        } else if (r.ok) {
          setApproved(true);
        } else {
          setApproved(false);
        }
      })
      .catch(() => setApproved(false));
  }, [isLoaded, isSignedIn, email]);

  if (!isLoaded) return null;

  if (!isSignedIn) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="text-center">
          <Shield className="mx-auto mb-4 size-10 text-muted-foreground" />
          <h1 className="text-lg font-semibold mb-2">Admin Access Required</h1>
          <p className="text-sm text-muted-foreground">Please sign in to continue.</p>
        </div>
      </div>
    );
  }

  if (approved === null) return null;

  if (!approved) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <Shield className="mx-auto mb-4 size-10 text-muted-foreground" />
          <h1 className="text-lg font-semibold mb-2">Access Denied</h1>
          <p className="text-sm text-muted-foreground mb-1">
            Your account ({email}) is not on the approved users list.
          </p>
          <p className="text-sm text-muted-foreground">
            Contact <span className="font-medium text-foreground">Frank Vitak</span> to request access.
          </p>
        </div>
      </div>
    );
  }

  return <AdminClient email={email} />;
}
