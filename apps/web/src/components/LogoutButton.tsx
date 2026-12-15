"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

export function LogoutButton({ label = false }: { label?: boolean }) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      title="Sign out"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await fetch("/api/auth/logout", { method: "POST" });
        } finally {
          window.location.href = "/auth/login";
        }
      }}
      className="flex items-center gap-2 rounded-md p-2 hover:bg-accent transition-colors disabled:opacity-50"
    >
      <LogOut className="h-4 w-4" />
      {label && <span className="text-sm">Sign out</span>}
    </button>
  );
}
