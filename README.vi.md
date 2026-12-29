# ACHOEN

[English](README.md)

Cửa hàng trực tuyến bán thiết bị bán hàng (POS) và phụ kiện công nghệ, có tiếng Việt và tiếng Anh, kèm khu quản trị để vận hành: đơn hàng, kho, số serial, bảo hành, sửa chữa và báo cáo.

**Xem web chạy thật: [achoen-shop.vercel.app](https://achoen-shop.vercel.app/vi)**. Web nằm trên máy chủ miễn phí nên lần mở đầu có thể mất vài giây.

Đây là dự án cá nhân. Cửa hàng không bán thật: giá, tồn kho và khách hàng đều là dữ liệu mẫu.

![Trang chủ](docs/images/home.jpg)

| Giao diện tối | Trợ lý AI |
|---|---|
| ![Trang chủ ở giao diện tối](docs/images/home-dark.jpg) | ![Trợ lý AI gợi ý hai máy in](docs/images/ai-assistant.jpg) |
| **Tổng quan của nhân viên** | **Đơn hàng** |
| ![Tổng quan với doanh thu 30 ngày](docs/images/admin-overview.jpg) | ![Danh sách đơn hàng](docs/images/admin-orders.jpg) |

## Chức năng

### Cho khách hàng

| Phần | Chức năng |
|---|---|
| Tìm sản phẩm | Tìm không cần gõ dấu, lọc theo thông số, thương hiệu và giá, sắp xếp, giá khuyến mãi có đếm ngược, so sánh tối đa 4 sản phẩm, danh sách yêu thích |
| Trang sản phẩm | Ảnh, video, thông số, tải driver, phụ kiện đi kèm, giá giảm khi mua nhiều, đánh giá của người đã mua, hỏi đáp |
| Đặt hàng | Giỏ hàng, mã giảm giá, trả tiền khi nhận, chuyển khoản bằng mã VietQR, VNPay, tra cứu đơn bằng mã đơn và số điện thoại |
| Báo giá | Ghép trọn bộ thiết bị, tải báo giá PDF, hỏi giá sản phẩm không niêm yết giá |
| Sau khi mua | Tra bảo hành theo số serial, gửi yêu cầu sửa chữa và theo dõi tiến độ |
| Hỗ trợ | Trợ lý AI lấy giá và tồn kho từ cơ sở dữ liệu, nút Zalo, WhatsApp và gọi điện, hướng dẫn cài đặt có hình, bài tư vấn mua hàng |
| Tài khoản | Đăng ký, xác nhận email, đặt lại mật khẩu, lịch sử đơn hàng, xóa tài khoản, giá riêng cho đại lý |
| Ngôn ngữ và giao diện | Tiếng Việt và tiếng Anh, VND và USD, sáng và tối, điện thoại và máy tính |

### Cho nhân viên

| Vai trò | Chức năng |
|---|---|
| Bán hàng | Xử lý đơn từ xác nhận tới giao hàng, chuyển yêu cầu báo giá thành đơn, hỏi đáp, đánh giá, xem hội thoại AI, hồ sơ khách kèm ghi chú và ngày hẹn |
| Kho | Nhập xuất kho có lịch sử đầy đủ, số serial, gán serial cho từng đơn, cảnh báo sắp hết hàng, phiếu sửa chữa |
| Quản trị | Tất cả các mục trên, thêm: danh mục, thương hiệu, sản phẩm, nhập từ Excel hoặc CSV, AI viết nháp mô tả sản phẩm, khuyến mãi, mã giảm giá, banner, bài viết, đại lý, tài khoản khách và nhân viên, báo cáo doanh thu, thông tin cửa hàng |

Email, VNPay và trợ lý AI cần tài khoản riêng, chưa cài đặt thì phần đó tắt.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Trang web | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| API | ASP.NET Core trên .NET 10, EF Core 10, ASP.NET Core Identity, Hangfire |
| Cơ sở dữ liệu | SQL Server 2025 |
| Kiểm thử | xUnit (1.232 bài, phần API chạy trên SQL Server thật) và Vitest (1.016 bài) |

## Cách tổ chức

```
Trình duyệt → Next.js (frontend/) → ASP.NET Core API (backend/) → SQL Server
```

Backend theo Clean Architecture, có bài kiểm thử báo lỗi khi một project phá thứ tự các lớp:

- `Shop.Domain`: thực thể và quy tắc nghiệp vụ, không dùng thư viện ngoài
- `Shop.Application`: các tình huống sử dụng và interface chúng cần
- `Shop.Infrastructure`: EF Core, tệp, email, thanh toán, AI
- `Shop.Api`: controller trả về DTO, không bao giờ trả về thực thể

Vài quyết định đáng xem:

- **Máy chủ tự tính mọi giá tiền.** Tổng tiền trình duyệt gửi lên chỉ để so sánh. Nếu lệch, đơn bị từ chối và khách thấy giỏ hàng mới. Xem [`CartCalculator`](backend/Shop.Application/Carts/CartCalculator.cs).
- **Tồn kho luôn bằng tổng các lần nhập xuất.** Xác nhận đơn thì trừ kho, hủy đơn thì trả lại, và cột phiên bản chặn hai người sửa cùng một sản phẩm cùng lúc.
- **VND và USD không bao giờ trộn lẫn.** Mỗi loại có giá riêng, chọn theo nước giao hàng chứ không theo ngôn ngữ, và báo cáo tách riêng.
- **Hai phiên đăng nhập tách biệt.** Nhân viên và khách có cookie HttpOnly riêng. Vai trò nhân viên được kiểm tra lại ở mỗi yêu cầu, và có bài kiểm thử gọi mọi đường dẫn quản trị bằng mọi vai trò.
- **Giao diện và chuyển động dễ tiếp cận.** Có giao diện sáng và tối, mọi chuyển động đều có bản đứng yên cho người tắt hiệu ứng.

Yêu cầu đầy đủ nằm trong [system-requirements.vi.md](system-requirements.vi.md), phần thiết kế trong [DESIGN.md](DESIGN.md).

## Chạy trên máy của bạn

Cần .NET 10 SDK, Node.js 26 và SQL Server 2025 đăng nhập bằng tài khoản Windows.

```bash
# Cơ sở dữ liệu, sản phẩm mẫu và một tài khoản nhân viên (in ra mật khẩu)
dotnet tool restore
dotnet ef database update --project backend/Shop.Infrastructure --startup-project backend/Shop.Api
dotnet run --project backend/Shop.Api -- seed
dotnet run --project backend/Shop.Api -- staff-account admin@example.com Administrator

# API
dotnet run --project backend/Shop.Api --launch-profile http

# Trang web, mở ở cửa sổ lệnh thứ hai
cd frontend
npm install
npm run dev
```

Mở http://localhost:3000 để xem cửa hàng và http://localhost:3000/admin để vào khu quản trị.

Chạy kiểm thử bằng `dotnet test backend/Shop.slnx`, và `npm test` trong thư mục `frontend/`.

## Ghi nguồn

- Tên, logo và ảnh sản phẩm OCOM thuộc về chủ sở hữu, ở đây chỉ dùng làm dữ liệu mẫu.
- Phụ kiện ACHOEN không có thật. Ảnh được tạo bằng AI.
- Các thành phần giao diện của bên thứ ba được liệt kê trong [THIRD_PARTY_NOTICES.md](frontend/THIRD_PARTY_NOTICES.md).
