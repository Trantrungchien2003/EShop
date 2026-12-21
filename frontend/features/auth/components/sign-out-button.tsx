"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { SIGN_IN_PATH } from "@/lib/auth/sign-in-url";

import { signOut } from "../api/auth-api";

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    setFailed(false);
    setPending(true);

    const ok = await signOut();
    if (ok) {
      // A full page load clears the pages kept in memory for this user.
      window.location.assign(SIGN_IN_PATH);
      return;
    }

    setFailed(true);
    setPending(false);
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        onClick={handleClick}
        disabled={pending}
      >
        <LogOut aria-hidden="true" />
        Đăng xuất
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Chưa đăng xuất được. Vui lòng thử lại.
        </p>
      )}
    </div>
  );
}
