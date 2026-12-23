import type { ImportErrorCode, ImportFileProblem } from "./import-types";

export const FILE_PROBLEM_MESSAGES: Record<ImportFileProblem, string> = {
  unreadable:
    "Không đọc được tệp. Hãy lưu lại thành .xlsx hoặc .csv rồi thử lại.",
  notUtf8:
    "Tệp CSV bị lỗi chữ tiếng Việt. Trong Excel hãy chọn Lưu thành → CSV UTF-8, hoặc dùng tệp .xlsx.",
  noSkuColumn: "Không thấy cột SKU ở dòng đầu tiên. Hãy dùng tệp mẫu.",
  repeatedColumn: "Có hai cột trùng tên. Hãy xóa bớt một cột.",
  noRows: "Tệp chưa có sản phẩm nào.",
  tooManyRows: "Tệp có quá 1.000 dòng. Hãy chia thành nhiều tệp.",
};

export const ROW_ERROR_MESSAGES: Record<ImportErrorCode, string> = {
  required: "bắt buộc nhập",
  invalidNumber: "không phải số hợp lệ",
  resellerPriceConflict:
    "Giá mới không phù hợp với giá đại lý. Hãy kiểm tra giá đại lý trong trang sửa sản phẩm.",
  priceTierConflict:
    "giá mới không phù hợp với các mức giá theo số lượng hiện có",
  invalidPrice: "giá phải lớn hơn 0, VND không có số lẻ, USD tối đa hai số lẻ",
  invalidYesNo: "chỉ nhập Có hoặc Không",
  invalidSku: "chỉ gồm chữ không dấu, số và các dấu . _ -",
  invalidSlug: "chỉ gồm chữ thường không dấu, số và dấu gạch ngang",
  invalidSpec: "tối đa 20 giá trị, mỗi giá trị tối đa 100 ký tự",
  invalidVideoUrl: "chỉ chấp nhận link YouTube hợp lệ",
  outOfRange: "số nằm ngoài khoảng cho phép",
  tooLong: "quá dài",
  unreadableCell: "ô bị lỗi công thức",
  unknownCategory: "không có danh mục này",
  unknownBrand: "không có thương hiệu này",
  repeatedSku: "SKU bị lặp trong tệp",
  slugTaken: "đường dẫn đã được dùng",
  slugReserved: "đường dẫn này dành riêng cho hệ thống",
  priceNotAllowed: "sản phẩm chỉ báo giá thì không nhập giá",
  onSale:
    "sản phẩm đang hoặc sắp khuyến mãi, không chuyển sang chỉ báo giá được",
  stockTracksSerials:
    "sản phẩm theo dõi số serial, tồn kho chỉ đổi qua nhập và xuất kho",
};
