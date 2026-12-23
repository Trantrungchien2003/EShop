import { expect, it } from "vitest";
import { adminDeleteMessage } from "./admin-delete-message";
it.each([
  ["hasProducts", "chuyển sản phẩm"],
  ["hasChildren", "danh mục con"],
  ["hasHistory", "ẩn sản phẩm"],
  ["hasOrder", "đã có đơn hàng"],
  ["self", "chính mình"],
  ["lastAdministrator", "quản trị viên"],
])("explains %s", (reason, text) =>
  expect(adminDeleteMessage(reason, false)).toContain(text),
);
it("suggests locking a staff account with history", () =>
  expect(adminDeleteMessage("hasHistory", true)).toContain("khóa tài khoản"));
