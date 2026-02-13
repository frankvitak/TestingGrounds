"use client";

import { useClerk } from "@clerk/nextjs";
import { useCallback } from "react";

export function useAuthModal() {
  const { openSignIn, openSignUp } = useClerk();

  const open = useCallback(
    (options?: { redirectUrl?: string; isSignUp?: boolean }) => {
      const redirectUrl =
        options?.redirectUrl ??
        (typeof window !== "undefined" ? window.location.href : "/");

      if (options?.isSignUp) {
        openSignUp({ redirectUrl });
      } else {
        openSignIn({ redirectUrl });
      }
    },
    [openSignIn, openSignUp]
  );

  return {
    openSignIn: () => open(),
    openSignUp: () => open({ isSignUp: true }),
    open,
  };
}
