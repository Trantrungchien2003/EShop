"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";

import { AchoenLogo } from "@/components/achoen-logo";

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
    <section
      aria-labelledby="admin-sign-in-heading"
      className="w-full max-w-[960px] rounded-[28px] bg-white p-3 text-neutral-900 shadow-[0_32px_90px_-24px_rgb(215_0_24/0.45),0_18px_48px_-20px_rgb(194_65_12/0.35)]"
    >
      <div className="grid grid-cols-1 md:min-h-[560px] md:grid-cols-2">
        <div className="relative hidden min-w-0 flex-col justify-center overflow-hidden rounded-[22px] bg-linear-to-br from-[#d70018] to-[#c2410c] p-6 md:flex lg:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-black/30 to-black/15"
          />
          <div className="relative z-10 flex h-full flex-col justify-between gap-8 rounded-[18px] border border-white/25 bg-white/12 p-6 backdrop-blur-md">
            <p className="font-heading text-[28px] leading-snug font-semibold tracking-tight text-white">
              Đơn hàng, kho hàng và khách hàng của ACHOEN, gọn trong một nơi.
            </p>
            <div className="mt-auto flex items-center justify-center rounded-2xl bg-white p-4 shadow-lg shadow-black/25">
              <AchoenLogo className="h-20 w-auto max-w-full lg:h-28" />
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-center px-5 py-8 sm:px-8 sm:py-10 md:px-10 md:py-12">
          <div className="mx-auto w-full max-w-[22rem]">
            <div className="flex flex-col items-center text-center">
              <h1
                id="admin-sign-in-heading"
                className="font-heading text-3xl font-bold tracking-tight text-neutral-900"
              >
                Chào mừng trở lại!
              </h1>
              <div className="mt-3 flex items-center justify-center gap-2.5">
                <AchoenLogo autoPlay={false} className="h-8 w-auto" />
                <span className="border-l border-neutral-300 pl-2.5 text-sm font-semibold text-neutral-700">
                  Quản trị
                </span>
              </div>
              <p className="mt-2 text-sm text-neutral-500">
                Dành cho nhân viên cửa hàng.
              </p>
            </div>

            {/* Without "post", submitting before JavaScript loads would put the password in the URL. */}
            <form
              method="post"
              onSubmit={handleSubmit}
              className="mt-8 space-y-6"
            >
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
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="button-sheen inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-linear-to-r from-[#d70018] to-[#c2410c] px-6 text-base font-semibold text-white shadow-[0_12px_24px_-10px_rgb(215_0_24/0.65)] transition-[filter,opacity,box-shadow] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d70018] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:brightness-100 motion-reduce:transition-none"
              >
                {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
              </button>
            </form>

            <div className="mt-6 space-y-2 text-center text-xs text-neutral-500">
              <p>Quên mật khẩu? Nhờ quản trị viên cấp lại.</p>
              <Link
                href="/vi"
                className="inline-flex min-h-11 items-center font-medium text-neutral-700 underline-offset-4 transition-colors hover:text-[#d70018] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d70018] motion-reduce:transition-none sm:min-h-0"
              >
                Về trang cửa hàng
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
