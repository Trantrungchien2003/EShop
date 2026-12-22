import { AuthCardSkeleton } from "@/features/account/components/auth-card-skeleton";

export default function SignInLoading() {
  return <AuthCardSkeleton tabs rows={4} />;
}
