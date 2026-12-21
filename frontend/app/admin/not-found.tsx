import Link from "next/link";

export default function AdminNotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-xl font-semibold">Không tìm thấy trang</h1>
      <Link href="/admin" className="underline underline-offset-4">
        Về trang tổng quan
      </Link>
    </main>
  );
}
