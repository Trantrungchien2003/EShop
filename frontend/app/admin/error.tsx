"use client";

import { Button } from "@/components/ui/button";

/** Shown when the API does not answer, among others. */
export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-xl font-semibold">Không tải được trang</h1>
      <p className="text-muted-foreground">
        Máy chủ đang bận hoặc tạm ngừng. Vui lòng thử lại sau ít phút.
      </p>
      <Button onClick={retry}>Thử lại</Button>
    </main>
  );
}
