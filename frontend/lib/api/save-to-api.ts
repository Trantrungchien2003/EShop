export type SaveResult<T = unknown> =
  /** The API's answer, undefined when it is empty. */
  | { status: "saved"; data?: T }
  /** The fields whose value is already used, for example "vi.slug". */
  | { status: "duplicate"; fields: string[] }
  /** A domain conflict with a reason code, for example "notEnoughStock". */
  | { status: "conflict"; reason: string; data: Record<string, unknown> }
  /** The fields that break a rule, for example "specs.connectivity". */
  | { status: "invalid"; fields: string[]; errors: Record<string, string[]> }
  | { status: SaveError };

type SaveError =
  "signedOut" | "forbidden" | "notFound" | "outdated" | "tooLarge" | "failed";

const ERRORS_BY_STATUS: Record<number, SaveError> = {
  401: "signedOut",
  403: "forbidden",
  404: "notFound",
  412: "outdated",
  413: "tooLarge",
};

const ERROR_MESSAGES: Record<Exclude<SaveResult["status"], "saved">, string> = {
  duplicate: "Có thông tin bị trùng. Vui lòng kiểm tra lại.",
  conflict: "Không thể thực hiện do xung đột dữ liệu. Hãy tải lại trang.",
  invalid: "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
  signedOut: "Phiên đăng nhập đã hết. Hãy mở tab mới, đăng nhập rồi lưu lại.",
  forbidden: "Bạn không có quyền thực hiện việc này.",
  notFound: "Mục này không còn tồn tại.",
  outdated:
    "Mục này vừa thay đổi ở nơi khác, ví dụ có đơn hàng mới. Hãy tải lại trang rồi sửa lại.",
  tooLarge: "Tệp quá lớn.",
  failed: "Chưa lưu được. Vui lòng thử lại sau.",
};

/** Sends a form or a change from the browser to the API: files as FormData, anything else as JSON. */
export async function saveToApi<T = unknown>(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<SaveResult<T>> {
  try {
    const response = await fetch(path, { method, ...encodeBody(body) });
    if (response.ok) {
      const text = await response.text();
      return { status: "saved", data: text ? JSON.parse(text) : undefined };
    }
    if (response.status === 409) {
      const payload = (await response.json().catch(() => ({}))) as {
        fields?: string[];
        reason?: string;
        [key: string]: unknown;
      };
      if (typeof payload.reason === "string") {
        return { status: "conflict", reason: payload.reason, data: payload };
      }
      return {
        status: "duplicate",
        fields: Array.isArray(payload.fields) ? payload.fields : [],
      };
    }
    if (response.status === 400) {
      const payload = (await response.json()) as {
        errors?: Record<string, string[]>;
      };
      const errors = payload.errors ?? {};
      return { status: "invalid", fields: Object.keys(errors), errors };
    }
    return { status: ERRORS_BY_STATUS[response.status] ?? "failed" };
  } catch {
    return { status: "failed" };
  }
}

function encodeBody(body: unknown): RequestInit {
  if (body === undefined) return {};
  // The browser sets the content type itself, because it contains the boundary between the parts.
  if (body instanceof FormData) return { body };
  return {
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  };
}

/** The message to show above the save button, or null when the form was saved. */
export function getSaveErrorMessage(result: SaveResult): string | null {
  return result.status === "saved" ? null : ERROR_MESSAGES[result.status];
}
