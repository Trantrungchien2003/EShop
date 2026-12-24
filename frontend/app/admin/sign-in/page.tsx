import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSafeReturnUrl } from "@/lib/auth/sign-in-url";

export const metadata: Metadata = { title: "Đăng nhập" };

type SignInPageProps = PageProps<"/admin/sign-in">;

export default function SignInPage({ searchParams }: SignInPageProps) {
  return (
    <main className="admin-sign-in-backdrop flex min-h-dvh items-center justify-center p-4">
      <Suspense>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SignIn({ searchParams }: Pick<SignInPageProps, "searchParams">) {
  const returnUrl = getSafeReturnUrl((await searchParams).returnUrl);
  const user = await getCurrentUser();
  if (user && user.roles.length > 0) redirect(returnUrl);
  return <SignInForm returnUrl={returnUrl} />;
}
