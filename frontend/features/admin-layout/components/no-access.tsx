export function NoAccess() {
  return (
    <section className="mx-auto max-w-md space-y-2 py-12 text-center">
      <h1 className="text-xl font-semibold">
        Bạn không có quyền xem trang này
      </h1>
      <p className="text-sm text-muted-foreground">
        Nếu cần dùng chức năng này, hãy liên hệ quản trị viên.
      </p>
    </section>
  );
}
