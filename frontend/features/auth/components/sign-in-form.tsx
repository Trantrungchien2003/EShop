"use client";

import { useId, useState, type FormEvent } from "react";

import { AchoenLogo } from "@/components/achoen-logo";
import { Button } from "@/components/ui/button";

import { signIn, type SignInResult } from "../api/auth-api";

const ERROR_MESSAGES: Record<Exclude<SignInResult, "success">, string> = {
  wrongCredentials:
    "Email hoặc mật khẩu không đúng, hoặc tài khoản đang tạm khóa.",
  tooManyAttempts:
    "Bạn đã thử quá nhiều lần. Vui lòng đợi một phút rồi thử lại.",
  failed: "Không kết nối được máy chủ. Vui lòng thử lại sau.",
};

export function SignInForm({ returnUrl }: { returnUrl: string }) {
  const emailId = useId();
  const passwordId = useId();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    const result = await signIn(email, password);
    if (result === "success") {
      // A full page load clears the pages kept in memory for the previous user.
      window.location.assign(returnUrl);
      return;
    }

    setError(ERROR_MESSAGES[result]);
    setSubmitting(false);
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <AchoenLogo className="h-12 w-auto" />
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Đăng nhập quản trị
          </h1>
          <p className="text-sm text-muted-foreground">
            Dành cho nhân viên cửa hàng.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border bg-card/90 p-6 shadow-[0_24px_60px_-28px_rgb(215_0_24/0.55)]">
        {/* Without "post", submitting before JavaScript loads would put the password in the URL. */}
        <form method="post" onSubmit={handleSubmit} className="space-y-4">
          <div className="admin-float-field">
            <input
              id={emailId}
              type="email"
              name="email"
              placeholder=" "
              autoComplete="username"
              required
              maxLength={256}
              autoFocus
            />
            <label htmlFor={emailId}>Email</label>
          </div>
          <div className="admin-float-field">
            <input
              id={passwordId}
              type="password"
              name="password"
              placeholder=" "
              autoComplete="current-password"
              required
              maxLength={128}
            />
            <label htmlFor={passwordId}>Mật khẩu</label>
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full rounded-xl text-base"
            disabled={submitting}
          >
            {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
          </Button>
        </form>
      </div>
    </div>
  );
}
