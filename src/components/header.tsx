"use client";

import Image from "next/image";
import Link from "next/link";
import { useUser, useClerk } from "@clerk/nextjs";
import { User, LogOut, Shield, FileText } from "lucide-react";
import { isAdminEmail } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthModal } from "@/lib/hooks/use-auth-modal";

function getUserInitials(user: {
  firstName?: string | null;
  lastName?: string | null;
  primaryEmailAddress?: { emailAddress: string } | null;
}): string {
  const first = user.firstName?.[0] ?? "";
  const last = user.lastName?.[0] ?? "";
  const initials = (first + last).toUpperCase();
  if (initials) return initials;
  return user.primaryEmailAddress?.emailAddress?.[0]?.toUpperCase() ?? "?";
}

export function Header() {
  const { user, isSignedIn, isLoaded } = useUser();
  const { signOut } = useClerk();
  const { openSignIn } = useAuthModal();
  const isAdmin = isAdminEmail(user?.primaryEmailAddress?.emailAddress);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b bg-white">
      <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/">
          <Image
            src="/ce-logo-blue.svg"
            alt="CarEdge"
            width={140}
            height={32}
            priority
          />
        </Link>

        {/* OTD & Auth area */}
        <div className="flex items-center gap-2">
          {!isLoaded ? (
            <div className="size-9 animate-pulse rounded-full bg-muted" />
          ) : isSignedIn && user ? (
            <>
              {/* OTD Button - Desktop */}
              <Link href="/otd" className="hidden sm:block">
                <Button variant="outline" size="sm">
                  <FileText className="mr-2 h-4 w-4" />
                  Check on your OTD's
                </Button>
              </Link>
              {/* OTD Button - Mobile */}
              <Link href="/otd" className="sm:hidden">
                <Button variant="outline" size="icon">
                  <FileText className="h-4 w-4" />
                </Button>
              </Link>
            </>
          ) : null}
          {!isLoaded ? (
            <div className="size-9 animate-pulse rounded-full bg-muted" />
          ) : isSignedIn && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                >
                  <Avatar className="size-8">
                    <AvatarImage
                      src={user.imageUrl}
                      alt={user.fullName ?? "User"}
                    />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                      {getUserInitials(user)}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{user.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {user.primaryEmailAddress?.emailAddress}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/otd">
                    <FileText className="mr-2 size-4" />
                    My OTD's
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/admin">
                        <Shield className="mr-2 size-4" />
                        Admin
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut({ redirectUrl: window.location.href })}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="ghost" size="sm" onClick={openSignIn}>
              <User className="mr-1.5 size-4" />
              Sign in
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
