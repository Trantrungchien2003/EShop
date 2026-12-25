import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ThemeSwitch } from "@/components/theme-switch";
import { CosmicBackdrop } from "@/features/auth/components/cosmic-backdrop";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSafeReturnUrl } from "@/lib/auth/sign-in-url";

export const metadata: Metadata = { title: "Đăng nhập" };

type SignInPageProps = PageProps<"/admin/sign-in">;

export default function SignInPage({ searchParams }: SignInPageProps) {
  return (
    <main className="admin-sign-in-backdrop relative flex min-h-dvh w-full items-center justify-center overflow-x-clip px-4 pt-16 pb-20 sm:p-6">
      <div className="relative z-10 flex w-full justify-center">
        <Suspense>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </div>
      {/* After the form, so screen readers and the Tab key reach the form before the theme and effects controls. */}
      <ThemeSwitch label="Giao diện tối" className="fixed top-4 right-4 z-20" />
      <CosmicBackdrop />
    </main>
  );
}

async function SignIn({ searchParams }: Pick<SignInPageProps, "searchParams">) {
  const returnUrl = getSafeReturnUrl((await searchParams).returnUrl);
  const user = await getCurrentUser();
  if (user && user.roles.length > 0) redirect(returnUrl);
  return <SignInForm returnUrl={returnUrl} />;
}
