import { requireStaff } from "@/lib/auth/current-user";

export default async function AdminPage() {
  const { email } = await requireStaff();
  return (
    <>
      <h1 className="text-2xl font-bold">Tổng quan</h1>
      <p className="mt-2 text-muted-foreground">Xin chào {email}.</p>
    </>
  );
}
