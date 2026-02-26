"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Loader2 } from "lucide-react";

interface UsersTabProps {
  currentEmail: string;
}

export function UsersTab({ currentEmail }: UsersTabProps) {
  const [users, setUsers] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/approved-users")
      .then((r) => r.json())
      .then((data) => setUsers(data.users ?? []))
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async () => {
    const email = newEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) return;
    setAdding(true);
    try {
      const res = await fetch("/api/approved-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.users) setUsers(data.users);
      setNewEmail("");
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (email: string) => {
    setRemovingEmail(email);
    try {
      const res = await fetch("/api/approved-users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } finally {
      setRemovingEmail(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <h2 className="mb-4 text-lg font-medium">Approved Users</h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Only these users can access the admin panel.
      </p>

      <div className="flex gap-2 mb-6">
        <Input
          type="email"
          placeholder="user@example.com"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
        />
        <Button onClick={handleAdd} disabled={adding || !newEmail.trim()}>
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          <span className="ml-1.5">Add</span>
        </Button>
      </div>

      <div className="space-y-2">
        {users.map((email) => (
          <div
            key={email}
            className="flex items-center justify-between rounded-lg border p-3"
          >
            <span className="text-sm">{email}</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={email === currentEmail.toLowerCase() || removingEmail === email}
              onClick={() => handleRemove(email)}
            >
              {removingEmail === email ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4 text-muted-foreground" />
              )}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
