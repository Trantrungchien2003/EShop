export type SaveResult =
  | { status: "saved" }
  /** The fields whose value is already used, for example "vi.slug". */
  | { status: "duplicate"; fields: string[] }
  /** The fields that break a rule, for example "specs.connectivity". */
  | { status: "invalid"; fields: string[] }
  | { status: SaveError };

type SaveError = "signedOut" | "forbidden" | "notFound" | "outdated" | "failed";

const ERRORS_BY_STATUS: Record<number, SaveError> = {
  401: "signedOut",
  403: "forbidden",
  404: "notFound",
  412: "outdated",
};

const ERROR_MESSAGES: Record<Exclude<SaveResult["status"], "saved">, string> = {
  duplicate: "Có thông tin bị trùng. Vui lòng kiểm tra lại.",
  invalid: "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
  signedOut: "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi lưu lại.",
  forbidden: "Bạn không có quyền thực hiện việc này.",
  notFound: "Mục này không còn tồn tại.",
  outdated:
    "Mục này vừa thay đổi ở nơi khác, ví dụ có đơn hàng mới. Hãy tải lại trang rồi sửa lại.",
  failed: "Chưa lưu được. Vui lòng thử lại sau.",
};

/** Sends a form from the browser to the API. */
export async function saveToApi(
  method: "POST" | "PUT",
  path: string,
  body: unknown,
): Promise<SaveResult> {
  try {
    const response = await fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return { status: "saved" };
    if (response.status === 409) {
      const { fields } = await response.json();
      return { status: "duplicate", fields };
    }
    if (response.status === 400) {
      const { errors } = await response.json();
      return { status: "invalid", fields: Object.keys(errors ?? {}) };
    }
    return { status: ERRORS_BY_STATUS[response.status] ?? "failed" };
  } catch {
    return { status: "failed" };
  }
}

/** The message to show above the save button, or null when the form was saved. */
export function getSaveErrorMessage(result: SaveResult): string | null {
  return result.status === "saved" ? null : ERROR_MESSAGES[result.status];
}
