"use client";

import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Lock } from "lucide-react";
import { useAuthModal } from "@/lib/hooks/use-auth-modal";

interface AuthGateProps {
  /** Content shown when user is signed in */
  children: React.ReactNode;
  /** CTA button text when signed out */
  ctaText?: string;
  /** Optional custom fallback instead of default CTA button */
  fallback?: React.ReactNode;
}

export function AuthGate({
  children,
  ctaText = "Sign in to unlock",
  fallback,
}: AuthGateProps) {
  const { isSignedIn, isLoaded } = useUser();
  const { openSignIn } = useAuthModal();

  if (!isLoaded) return null;

  if (!isSignedIn) {
    if (fallback) return <>{fallback}</>;
    return (
      <Button variant="outline" size="sm" onClick={openSignIn}>
        <Lock className="mr-1.5 size-3.5" />
        {ctaText}
      </Button>
    );
  }

  return <>{children}</>;
}
