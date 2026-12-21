"use client";

import { useId, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
    <Card className="w-full max-w-sm">
      <CardHeader>
        <h1 className="font-heading text-lg leading-snug font-semibold">
          Đăng nhập quản trị
        </h1>
      </CardHeader>
      <CardContent>
        {/* Without "post", submitting before JavaScript loads would put the password in the URL. */}
        <form method="post" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={emailId}>Email</Label>
            <Input
              id={emailId}
              type="email"
              name="email"
              autoComplete="username"
              required
              maxLength={256}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={passwordId}>Mật khẩu</Label>
            <Input
              id={passwordId}
              type="password"
              name="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
