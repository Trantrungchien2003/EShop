export function adminDeleteMessage(reason: string, staff: boolean) {
  switch (reason) {
    case "self":
      return "Bạn không thể xóa tài khoản của chính mình.";
    case "lastAdministrator":
      return "Phải còn ít nhất một quản trị viên chưa bị khóa.";
    case "hasHistory":
      return staff
        ? "Nhân viên này đã xử lý đơn, kho hoặc việc khác nên không xóa được. Hãy khóa tài khoản thay vào."
        : "Sản phẩm đã có đơn hàng, phiếu kho, serial hoặc câu hỏi nên không xóa được. Hãy ẩn sản phẩm thay vào.";
    case "hasProducts":
      return "Còn sản phẩm thuộc mục này. Hãy chuyển sản phẩm đi hoặc ẩn mục này.";
    case "hasChildren":
      return "Còn danh mục con.";
    case "hasOrder":
      return "Yêu cầu này đã có đơn hàng nên không xóa được.";
    default:
      return "Không thể xóa mục này.";
  }
}
