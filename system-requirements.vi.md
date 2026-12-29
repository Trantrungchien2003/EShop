# Yêu cầu hệ thống: Web bán thiết bị bán hàng tích hợp AI

Bản nháp 1 · 21/12/2026

## 1. Tổng quan

Website bán máy POS, POS cầm tay và PDA, máy quét mã vạch, máy in nhiệt, ngăn kéo đựng tiền và, từ ngày 2026-12-29, phụ kiện công nghệ: tai nghe, loa, bàn phím, chuột máy tính, củ sạc, pin dự phòng và cáp. Web cho phép xem, so chọn, đặt hàng hoặc yêu cầu báo giá, và có trợ lý AI tư vấn.

- **Mục tiêu:** tạo đơn hàng và khách tiềm năng, giảm thời gian tư vấn lặp lại, hỗ trợ sau bán.
- **Khách hàng:** chủ cửa hàng, quán ăn/cafe, siêu thị mini, kho hàng, văn phòng, đại lý; người mua để làm việc, học tập, chơi game và đi lại.
- **Ngôn ngữ, tiền tệ:** tiếng Việt và tiếng Anh; VND cho Việt Nam, USD cho nước ngoài.
- **Công nghệ:** C# .NET cho backend, SQL Server cho database, Next.js cho frontend.
- **Ngoài phạm vi:** ứng dụng di động riêng, sàn nhiều người bán, phần mềm quản lý bán hàng chạy trên máy POS.

### Hai thị trường: Việt Nam và quốc tế

Một website, một mã nguồn và một database phục vụ cả hai thị trường.

| Hạng mục | Việt Nam | Quốc tế |
|---|---|---|
| Ngôn ngữ mặc định | Tiếng Việt, `/vi` | Tiếng Anh, `/en` |
| Tiền tệ | VND | USD |
| Thanh toán | COD, QR, VNPay, MoMo | PayPal, thẻ, chuyển khoản quốc tế; không COD |
| Vận chuyển | GHN, GHTK | DHL, FedEx hoặc báo phí riêng |
| Liên hệ | Zalo | WhatsApp, email |
| Chứng từ | Hóa đơn VAT điện tử | Hóa đơn thương mại, hồ sơ hải quan |

- Khách đổi ngôn ngữ bất kỳ lúc nào. Tiền tệ đi theo nước nhận hàng, không theo ngôn ngữ.
- Web gợi ý thị trường theo vị trí truy cập và chốt theo địa chỉ nhận khi đặt hàng.
- Giá VND và USD nhập riêng, không tự quy đổi theo tỷ giá. Cột tiền dùng `decimal(18,2)`.
- Báo cáo tách VND và USD, không cộng chung.
- AI trả lời theo ngôn ngữ của khách và báo giá đúng loại tiền.
- Đơn quốc tế cần kiểm tra loại phích cắm và điều kiện gửi thiết bị có pin lithium.
- Dữ liệu thêm: `ProductPrices` (ProductId, CurrencyCode, Price), `ProductTranslations` (ProductId, Language, Name, Slug, Description, SearchName), `CategoryTranslations` (CategoryId, Language, Name, Slug).
- Đợt 1: hai ngôn ngữ, hai bảng giá, bán tại Việt Nam; khách nước ngoài gửi yêu cầu báo giá. Đợt 2: thanh toán và giao hàng quốc tế.
- Pháp lý: hỏi người tư vấn về việc hiển thị giá USD trước khi mở cho khách nước ngoài.

### Công nghệ và kiến trúc

| Phần | Lựa chọn |
|---|---|
| Backend | ASP.NET Core Web API, .NET 10 (LTS), C# |
| Truy cập dữ liệu | Entity Framework Core 10, code-first migrations |
| Database | SQL Server 2025 |
| Frontend | Next.js 16 (React, TypeScript), Tailwind CSS, shadcn/ui |
| Đăng nhập | ASP.NET Core Identity, cookie HttpOnly |
| Tác vụ nền | Hangfire: gửi email, thông báo đơn |
| Trợ lý AI | Gọi từ .NET qua Microsoft.Extensions.AI, có function calling |
| Tìm không dấu | Cột SearchName viết thường, đã bỏ dấu, đổi cả đ thành d |

Luồng xử lý: trình duyệt → Next.js → ASP.NET Core API → SQL Server. Frontend không truy cập database trực tiếp.

```
backend/
  Shop.Domain/            entity và quy tắc, không phụ thuộc gì
    Common/
    Products/             Product.cs, ProductPrice.cs
    Orders/               Order.cs, OrderItem.cs, OrderStatus.cs
  Shop.Application/       nghiệp vụ, DTO, interface cho dữ liệu và dịch vụ ngoài
    Common/
    Products/             ProductService.cs, ProductDto.cs, IProductRepository.cs
    Orders/               OrderService.cs, CreateOrderRequest.cs, IOrderRepository.cs
  Shop.Infrastructure/    cài đặt các interface của Application
    Persistence/          ShopDbContext.cs, Configurations/, Repositories/, Migrations/
    Email/  Payments/  Ai/
  Shop.Api/               HTTP, xác thực, cấu hình, đăng ký dịch vụ
    Controllers/          ProductsController.cs, Admin/
  Shop.Tests/             thư mục theo đúng project được test
frontend/
  app/                    chỉ chứa route: (shop)/[lang]/ trang khách, admin/ trang quản trị
  features/               mỗi chức năng một thư mục: products/, cart/, orders/
    products/             components/, api/, types.ts
  components/             component dùng chung; ui/ chứa shadcn/ui
  lib/                    gọi API, định dạng, cấu hình
```

### Quy tắc Clean Architecture

Phụ thuộc luôn hướng vào trong: Api → Infrastructure → Application → Domain.

- **Domain** không tham chiếu project nào khác và không dùng gói NuGet. Quy tắc nghiệp vụ nằm ở đây.
- **Application** chỉ tham chiếu Domain. Không dùng EF Core hay ASP.NET Core; chỉ khai báo interface như `IOrderRepository`.
- **Infrastructure** cài đặt các interface đó. Ánh xạ EF Core đặt trong `Configurations/`, không đặt trong entity.
- **Api:** controller chỉ gọi Application và trả về DTO, không trả entity. Chỉ `Program.cs` dùng Infrastructure, để đăng ký dịch vụ.
- **Frontend:** `app` dùng `features`, cả hai được dùng `components` và `lib`. Một feature không import feature khác.

### Tên file và thư mục

| Phạm vi | Quy ước | Ví dụ |
|---|---|---|
| C#: file | Trùng tên kiểu bên trong, mỗi file một kiểu cấp cao nhất | `OrderService.cs`, `IOrderRepository.cs` |
| C#: thư mục | PascalCase, namespace trùng đường dẫn | `Shop.Domain/Orders` → `Shop.Domain.Orders` |
| C#: thư mục chức năng | Danh từ số nhiều | `Products`, `Orders`, `Leads` |
| C#: hậu tố theo vai trò | Service, Repository, Controller, Configuration, Dto, Request, Tests | `ProductConfiguration.cs`, `OrderServiceTests.cs` |
| Frontend: file và thư mục | kebab-case | `product-card.tsx`, `use-cart.ts` |
| Frontend: file của Next.js | Theo tên Next.js bắt buộc | `page.tsx`, `layout.tsx`, `[slug]` |
| Frontend: test | Cùng tên, thêm `.test` | `product-card.test.tsx` |
| Tài liệu, ảnh | kebab-case | `system-requirements.en.md` |

### Quy ước đặt tên

Mọi mã nguồn của dự án phải theo bảng này.

| Phạm vi | Quy ước | Ví dụ |
|---|---|---|
| C#: namespace, class, record, enum, method, property, hằng số | PascalCase | `OrderService`, `ProductDto`, `MaxItems` |
| C#: interface | I + PascalCase | `IOrderService` |
| C#: biến cục bộ, tham số | camelCase | `totalPrice` |
| C#: field private | _camelCase | `_dbContext` |
| C#: method bất đồng bộ | hậu tố Async | `CreateOrderAsync` |
| TypeScript: biến, hàm, thuộc tính | camelCase | `isLoggedIn`, `calculateTotalPrice` |
| TypeScript: type, interface, React component | PascalCase | `UserProfile`, `ProductCard` |
| TypeScript: hằng số toàn cục | UPPER_SNAKE_CASE | `API_BASE_URL` |
| SQL Server: bảng, cột | PascalCase | `OrderItems.UnitPrice` |
| JSON của API | camelCase | `unitPrice` |
| URL | chữ thường, nối bằng gạch ngang | `/san-pham/may-in-nhiet` |
| Từ viết tắt | viết như một từ thường | `userId`, `HttpClient`, `ApiUrl` |

Kiểm tra tự động bằng `.editorconfig`, .NET analyzers và test kiến trúc cho backend, ESLint và Prettier cho frontend.

## 2. Vai trò và quyền

| Vai trò | Quyền |
|---|---|
| Khách vãng lai | Xem, tìm kiếm, chat AI, bỏ hàng vào giỏ, gửi yêu cầu báo giá, tra cứu đơn; tra bảo hành, gửi và theo dõi yêu cầu sửa chữa (đợt 3). Đặt hàng cần tài khoản đã xác nhận email (quyết định ngày 2026-12-25) |
| Khách có tài khoản | Thêm thông tin đã lưu, lịch sử đơn và yêu thích; sau này có đánh giá |
| Nhân viên bán hàng | Xử lý đơn, khách tiềm năng, hội thoại chuyển từ AI, xem đơn chờ serial và gán serial cho đơn, tra serial và phiếu sửa chữa |
| Nhân viên kho, kỹ thuật | Nhập xuất kho, ngưỡng sắp hết hàng, xem đơn chờ serial và gán serial (không thấy thông tin khách), tra serial và phiếu sửa chữa |
| Quản trị viên | Toàn quyền, gồm sản phẩm, giá, người dùng, cấu hình |

## 3. Chức năng phía khách

| Mã | Yêu cầu | Đợt |
|---|---|---|
| KH-01 | Trang chủ: banner, danh mục, chọn theo ngành và nhu cầu, bán chạy, form tư vấn | 1 |
| KH-02 | Danh mục: lọc theo giá, hãng, cổng kết nối, khổ giấy, loại mã 1D/2D; sắp xếp, phân trang | 1 |
| KH-03 | Tìm kiếm theo tên, mã, hãng, gõ được không dấu | 1 |
| KH-04 | Trang sản phẩm: ảnh, video, giá, thông số, tương thích, driver, phụ kiện mua kèm | 1 |
| KH-05 | Giỏ hàng và đặt hàng; đặt hàng cần tài khoản khách đã xác nhận email (quyết định ngày 2026-12-25) | 1 |
| KH-06 | Việt Nam: COD và chuyển khoản QR (xác nhận thủ công) | 1 |
| KH-07 | Tra cứu đơn bằng mã đơn và số điện thoại | 1 |
| KH-08 | Form yêu cầu báo giá, nút chat Zalo | 1 |
| KH-09 | Trang chính sách, giới thiệu, liên hệ | 1 |
| KH-10 | VND: VNPay (đã làm bản sandbox ngày 22/12/2026) hoặc MoMo, phí GHN hoặc GHTK. USD: PayPal hoặc cổng thẻ, phí DHL hoặc FedEx | 2 |
| KH-11 | Ghép combo thiết bị, xuất báo giá PDF (đã làm ngày 22/12/2026) | 2 |
| KH-12 | Tài khoản, lịch sử và trạng thái đơn hàng (đưa từ đợt 3 lên ngày 22/12/2026) | 1 |
| KH-13 | Tra cứu bảo hành theo serial, gửi yêu cầu sửa chữa | 3 |
| KH-14 | So sánh, yêu thích (hai phần này làm sớm ngày 22/12/2026), đánh giá, hỏi đáp | 4 |
| KH-15 | Mã giảm giá, giá theo số lượng và giá đại lý | 4 |
| KH-16 | Blog, bài hướng dẫn, kết nối Zalo OA | 4 |
| KH-17 | Giảm giá theo % cho sản phẩm giá cố định: giá đã giảm, giá gốc gạch ngang, nhãn "-X%", ngày kết thúc; danh sách "Đang giảm giá"; giỏ hàng hiện số tiền tiết kiệm | 1 |

## 4. Chức năng quản trị

| Mã | Yêu cầu | Đợt |
|---|---|---|
| QT-01 | Đăng nhập, phân quyền theo vai trò | 1 |
| QT-02 | Thêm, sửa, ẩn sản phẩm, danh mục, hãng; tải ảnh và driver | 1 |
| QT-03 | Nhập sản phẩm hàng loạt từ Excel/CSV | 1 |
| QT-04 | Xử lý đơn, ghi chú, lịch sử đổi trạng thái | 1 |
| QT-05 | Danh sách yêu cầu báo giá, gán nhân viên phụ trách; nhân viên tạo đơn từ yêu cầu sau khi thống nhất giá với khách | 1 |
| QT-06 | Xem hội thoại AI, tiếp nhận khách được chuyển | 2 |
| QT-07 | Kho: nhập, xuất, serial, cảnh báo sắp hết | 3 |
| QT-08 | Phiếu bảo hành, sửa chữa; hóa đơn điện tử sau khi cửa hàng chọn nhà cung cấp (xem mục 11) | 3 |
| QT-09 | Khuyến mãi, banner, bài viết | 4 |
| QT-10 | Hồ sơ khách hàng, lịch chăm sóc | 4 |
| QT-11 | Báo cáo doanh thu, sản phẩm bán chạy, tỷ lệ chuyển đổi (đã làm ngày 22/12/2026) | 4 |
| QT-12 | AI viết nháp mô tả sản phẩm, người duyệt trước khi đăng | 4 |
| QT-13 | Đặt % giảm kèm thời gian bắt đầu và kết thúc cho một hoặc nhiều sản phẩm; xem chương trình sắp chạy, đang chạy, đã kết thúc | 1 |
| QT-14 | Quản lý tài khoản nhân viên: thêm, đổi vai trò, khóa, đặt lại mật khẩu; nhân viên tự đổi mật khẩu của mình | 1 |

## 5. Trợ lý AI bán hàng (đợt 2)

### Chức năng

- **AI-01:** hỏi ngành hàng, ngân sách, phần mềm và thiết bị đang dùng, rồi gợi ý tối đa 3 lựa chọn kèm lý do.
- **AI-02:** trả lời về thông số và độ tương thích dựa trên dữ liệu sản phẩm.
- **AI-03:** hướng dẫn cài driver, xử lý lỗi thường gặp dựa trên tài liệu đã tải lên.
- **AI-04:** tạo yêu cầu báo giá khi khách đồng ý để lại thông tin.
- **AI-05:** chuyển cho nhân viên khi khách yêu cầu, khiếu nại, xin giảm giá, hoặc AI không có dữ liệu.

AI-01, AI-02, AI-04 và AI-05 đã làm ngày 22/12/2026; AI-03 chờ có tài liệu driver mà AI đọc được. Trợ lý chạy bằng Claude (Anthropic) hoặc Gemini (Google) theo lựa chọn trong phần cài đặt và mặc định tắt cho đến khi cửa hàng bật lên. Ngày 22/12/2026, cửa hàng chọn gói miễn phí của Gemini cho đến khi có khách thật. Với AI-04, trợ lý điền sẵn form báo giá bằng phần tóm tắt cuộc trò chuyện, và khách tự gửi.

### Hàm AI được gọi

| Hàm | Đầu vào | Kết quả |
|---|---|---|
| search_products | từ khóa, danh mục, giá cao nhất, chỉ hàng đang giảm, cổng kết nối, khổ giấy, loại mã vạch | Tối đa 8 sản phẩm đang hiện: giá (sản phẩm chỉ báo giá thì không có), giảm giá, còn hàng hay hết, thông số |
| get_product | slug sản phẩm | Giá, giảm giá, thông số, thiết bị tương thích, bảo hành, tài liệu, còn hàng hay hết |
| list_categories | không có | Các danh mục đang hiện |
| get_store_contact | không có | Tên cửa hàng, điện thoại, Zalo, email và địa chỉ |
| request_staff | lý do, tóm tắt | Khách nhận form báo giá đã điền sẵn phần tóm tắt; từ đợt 3, máy hỏng, bảo hành hoặc sửa chữa thì nhận form yêu cầu sửa chữa thay vào đó |

### Quy tắc

- Giá, tồn kho, khuyến mãi chỉ lấy từ database. AI không tự đoán và không tự hứa giảm giá.
- Không tiết lộ giá nhập, dữ liệu khách khác hay cấu hình hệ thống.
- Chỉ trả lời về sản phẩm và dịch vụ của cửa hàng.
- Khung chat ghi rõ khách đang nói chuyện với AI và luôn có nút gặp nhân viên.
- API key chỉ nằm ở server. Giới hạn: 30 tin nhắn của khách mỗi cuộc trò chuyện và 10 tin mỗi phút từ một địa chỉ. Cuộc trò chuyện bị xóa sau 90 ngày; nhân viên bán hàng đọc được trong trang quản trị.
- Khi dịch vụ AI lỗi, hiện form liên hệ và nút Zalo.

## 6. Dữ liệu

Mọi cột tiền đều dùng `decimal(18,2)` theo VND hoặc USD.

| Bảng | Trường chính | Đợt |
|---|---|---|
| Users (ASP.NET Core Identity) | Email, PhoneNumber, PasswordHash, Role (chỉ nhân viên); khách có thêm FullName, ConsentAt; ResellerLevel (1-3 với đại lý, để trống với khách khác) (đợt 4) | 1 |
| Categories, Brands | Name, Slug, IsActive; Categories có thêm SortOrder | 1 |
| Products | Sku, CategoryId, BrandId, Stock, Specs (json), WarrantyMonths, IsQuoteOnly, IsActive, Version, YouTubeVideoId; TracksSerials (bật theo dõi serial) và LowStockLevel (ngưỡng sắp hết hàng, để trống là không cảnh báo) (đợt 3) | 1 |
| ProductDiscounts | ProductId, Percent, StartAt, EndAt | 1 |
| ProductPriceTiers | ProductId, CurrencyCode, MinQuantity, Price (đơn giá thấp hơn khi mua từ một số lượng trở lên, theo từng loại tiền) | 4 |
| ProductResellerPrices | ProductId, Level, CurrencyCode, Price (đơn giá cho đại lý cấp 1, 2 hoặc 3, theo từng loại tiền) | 4 |
| ProductImages | ProductId, Url, SortOrder | 1 |
| Downloads | ProductId, Title, FileName, SizeBytes, Url | 1 |
| ProductAccessories | ProductId, AccessoryId, SortOrder | 1 |
| StoreSettings | StoreName, AddressVi, AddressEn, Phone, ZaloPhone, WhatsAppPhone, Email, TaxCode, NotificationEmail, BankBin, BankName, BankAccountNumber, BankAccountName (một dòng) | 1 |
| Orders | Code, RequestId, UserId (có thể trống), CustomerName, Phone, Email (có thể trống), Province, Address, Note, Language, ConsentAt, ShippingFee (trống đến khi nhân viên xác nhận), PaidAmount, Total, Status, PaymentMethod, PaymentStatus, CountryCode, CurrencyCode, LeadId (có thể trống); từ đợt 4 thêm DiscountCodeId, DiscountCode (mã như đã nhập, giữ lại khi mã bị xóa) và DiscountAmount (số tiền mã đã giảm) | 1 |
| OrderItems | OrderId, ProductId, Sku, ProductName, Quantity, OriginalUnitPrice, DiscountPercent, UnitPrice; WarrantyMonths (số tháng bảo hành chép từ sản phẩm lúc đặt đơn, như giá; đơn cũ lấy theo sản phẩm hiện tại khi chuyển đổi dữ liệu) (đợt 3); CodeDiscount (số tiền mã giảm giá đã giảm trên dòng này, 0 khi giá riêng của sản phẩm thấp hơn) TierMinQuantity (mức giá theo số lượng đã dùng, nếu có) và ResellerLevel (giá đại lý đã dùng, nếu có) (đợt 4) | 1 |
| OrderLogs | OrderId, Kind (trạng thái, phí vận chuyển, thanh toán hoặc ghi chú), Status, Amount, UserId, Note, CreatedAt | 1 |
| Leads | RequestId, Language, Name, Phone, Email (bắt buộc số điện thoại hoặc email), CountryCode, Message, ProductId, Quantity, Source, Status, StaffNote, AssignedToId, ConsentAt, Version; ChatSessionId cho yêu cầu gửi từ khung chat AI (đợt 2) | 1 |
| ChatSessions, ChatMessages | Number (số cho nhân viên; mã Id chỉ khách giữ), Language, Currency, UserMessageCount, HandoffReason, HandoffSummary, CreatedAt, UpdatedAt; mỗi tin nhắn: SessionId, Role, Content, CreatedAt | 2 |
| OnlinePayments | OrderId, Provider, Reference, Amount, CurrencyCode, Status, ResponseCode, TransactionNo, BankCode, CreatedAt, CompletedAt, Version | 2 |
| WishlistItems | UserId, ProductId (không trùng cặp), CreatedAt | 4 |
| StockMovements | ProductId, Quantity (dương là nhập, âm là xuất), Kind (Opening, Receipt, Removal, Correction, OrderConfirmed, OrderCancelled), Reason (khi xuất: Damaged, Lost, ReturnedToSupplier, Other), Note, OrderId (với hai loại của đơn hàng), UserId, StockAfter (tồn sau lần này), CreatedAt | 3 |
| Serials | ProductId, SerialNumber (duy nhất trong toàn bộ cửa hàng, lưu chữ in hoa và bỏ khoảng trắng hai đầu), Status (InStock, Sold, Removed), ReceiptMovementId, RemovalMovementId, OrderItemId, CreatedAt, Version (row version, để hai đơn không bao giờ lấy cùng một serial) | 3 |
| Warranties | SerialId (duy nhất), OrderItemId, StartDate, EndDate, CreatedAt | 3 |
| RepairTickets | Code, RequestId, Language, SerialNumber (khách nhập), SerialId (khi tìm thấy), ProductId, ProductText (khách tự mô tả khi không có serial), Problem, CustomerName, Phone, Email (không bắt buộc), ConsentAt, Status, StaffNote, ChatSessionId (cho yêu cầu gửi từ khung chat AI), CreatedAt, UpdatedAt, Version | 3 |
| RepairTicketLogs | TicketId, Status, Note, UserId, CreatedAt | 3 |
| DiscountCodes | Code (duy nhất, lưu đã cắt khoảng trắng và viết hoa), Kind (Percent hoặc Amount), Percent, AmountVnd, AmountUsd, MinOrderVnd, MinOrderUsd, StartAt, EndAt, MaxUses (trống = không giới hạn), UsedCount, IsActive, Note (cho nhân viên), CreatedAt, Version | 4 |
| ProductReviews | ProductId, UserId, OrderId (đơn đã hoàn thành cho phép đánh giá), Rating (1-5), Comment, DisplayName (tạo từ tên khách lúc viết, ví dụ "N. V. An"), CreatedAt, IsHidden, HiddenNote, HiddenAt, HiddenByUserId, Version; mỗi khách một đánh giá cho mỗi sản phẩm | 4 |
| ProductQuestions | ProductId, RequestId, AskerName, DisplayName, Email (không bắt buộc, chỉ để gửi câu trả lời), Question, Language, ConsentAt, CreatedAt, Status (pending, answered, rejected), Answer, AnsweredAt, AnsweredByUserId, Version | 4 |
| Banners | ImagePath, MobileImagePath (không bắt buộc), StartAt, EndAt, SortOrder, IsActive, CreatedAt, Version | 4 |
| BannerTranslations | BannerId, Language, Title (tên tab và chữ thay thế của ảnh), Subtitle, LinkPath (không bắt buộc, một trang của cửa hàng bằng ngôn ngữ đó) | 4 |
| Articles | Kind (News hoặc Guide), CoverImagePath (không bắt buộc), IsPublished, PublishedAt (lần đầu đăng), CreatedAt, UpdatedAt, Version | 4 |
| ArticleTranslations | ArticleId, Language, Title, Slug (không trùng trong mỗi ngôn ngữ), Summary (mô tả cho công cụ tìm kiếm và danh sách), Body | 4 |
| ArticleImages | ArticleId, Path, CreatedAt (ảnh tải lên cho nội dung bài) | 4 |
| CustomerNotes | Phone (đã chuẩn hóa) hoặc Email (chữ thường), đúng một trong hai; Text; FollowUpOn (ngày theo giờ Việt Nam, không bắt buộc); FollowUpDoneAt; CreatedByUserId; CreatedAt; UpdatedAt; Version | 4 |

## 7. API chính

| Phương thức và đường dẫn | Công dụng |
|---|---|
| GET /api/products | Danh sách, lọc, tìm kiếm |
| GET /api/products/filters | Thương hiệu và thông số dùng để lọc, kèm số sản phẩm |
| GET /api/categories | Các danh mục đang hiển thị |
| GET /api/categories/menu | Mọi danh mục đang hiện kèm bộ lọc, sản phẩm mới nhất và sản phẩm rẻ nhất, cho menu và trang chủ |
| GET /api/products/best-sellers | Sản phẩm bán chạy đang hiển thị, cho trang chủ |
| GET /api/products/compare | Tối đa 4 sản phẩm đang hiện đặt cạnh nhau: giá, giảm giá, còn hàng hay không, thương hiệu, danh mục, bảo hành và thông số |
| GET /api/products/{slug} | Chi tiết sản phẩm |
| GET /api/products/{id}/accessories | Phụ kiện đang hiển thị của sản phẩm |
| POST /api/cart/summary | Giá, tổng tiền và tình trạng hàng hiện tại của giỏ hàng; từ đợt 4 nhận thêm mã giảm giá (không bắt buộc) và trả về số tiền mã giảm hoặc lý do mã không dùng được (giới hạn số lần mỗi phút) |
| POST /api/orders | Tạo đơn, từ đợt 4 kèm mã giảm giá (không bắt buộc) |
| GET /api/banners | Các banner đang chạy, theo thứ tự, cho phần hero trang chủ (đợt 4) |
| GET, POST /api/admin/banners; GET, PUT, DELETE /api/admin/banners/{id}; PUT, DELETE /api/admin/banners/{id}/image | Banner (quản trị viên): xem danh sách, tạo, sửa, xóa, tải lên hoặc gỡ ảnh cho máy tính và điện thoại (đợt 4) |
| GET /api/articles; GET /api/articles/{slug} | Các bài đã đăng, mới nhất trước, theo loại; một bài đã đăng theo slug ở một trong hai ngôn ngữ, kèm các sản phẩm đang hiện mà bài nhắc tới (đợt 4) |
| GET, POST /api/admin/articles; GET, PUT, DELETE /api/admin/articles/{id}; GET /api/admin/articles/{id}/preview; PUT, DELETE /api/admin/articles/{id}/cover; POST /api/admin/articles/{id}/images; DELETE /api/admin/articles/{id}/images/{imageId} | Bài viết (quản trị viên): xem danh sách, viết, đăng hoặc ẩn, xóa, xem trước khi đăng, ảnh bìa và ảnh trong bài (đợt 4) |
| GET /api/admin/customers; GET /api/admin/customers/profile; GET /api/admin/customers/follow-ups; POST /api/admin/customers/notes; PUT, DELETE /api/admin/customers/notes/{id} | Khách hàng (nhân viên bán hàng và quản trị viên): tìm theo tên, số điện thoại hoặc email; tài khoản, đơn, yêu cầu báo giá, cuộc trò chuyện và ghi chú của một khách theo số điện thoại hoặc email; việc chăm sóc tới hạn; thêm, sửa, đánh dấu xong hoặc xóa ghi chú (đợt 4) |
| GET /api/admin/customer-accounts; GET, PUT, DELETE /api/admin/customer-accounts/{id}; POST /api/admin/customer-accounts/{id}/lock, /unlock, /reset-link | Tài khoản khách (quản trị viên): xem và tìm, xem một tài khoản, sửa tên và số điện thoại, xóa như khách tự xóa, khóa và mở khóa, gửi email link đặt lại mật khẩu (đợt 4) |
| GET /api/admin/products/description-draft/status; POST /api/admin/products/description-draft | Nháp mô tả bằng AI (quản trị viên): có dùng được không; bản nháp hai ngôn ngữ từ dữ liệu trong form sản phẩm, không lưu gì (đợt 4, giới hạn số lần mỗi phút) |
| PUT /api/admin/staff/{id}/email; DELETE /api/admin/staff/{id}; DELETE /api/admin/categories/{id}, /brands/{id}, /products/{id}; DELETE /api/admin/leads/{id} | Xóa và đổi email nhân viên (đợt 4): từ chối bằng 409 kèm lý do khi bản ghi đã có lịch sử |
| GET /api/products/{id}/questions; POST /api/products/{id}/questions | Các câu hỏi đã trả lời của sản phẩm, câu trả lời mới nhất trước; gửi câu hỏi (đợt 4) |
| GET /api/admin/questions; PUT /api/admin/questions/{id} | Câu hỏi (nhân viên bán hàng và quản trị viên): xem và lọc, trả lời, sửa câu trả lời hoặc từ chối (đợt 4) |
| GET /api/products/{id}/reviews | Các đánh giá đang hiện của sản phẩm, mới nhất trước, có phân trang (đợt 4) |
| GET /api/account/reviews/eligibility; POST /api/account/reviews | Khách đang đăng nhập có được đánh giá sản phẩm không, và gửi đánh giá (đợt 4) |
| GET /api/admin/reviews; PUT /api/admin/reviews/{id}/visibility | Đánh giá (nhân viên bán hàng và quản trị viên): xem và lọc, ẩn kèm ghi chú hoặc hiện lại (đợt 4) |
| GET /api/admin/resellers; PUT /api/admin/resellers/{userId} | Đại lý (quản trị viên): tìm tài khoản khách theo email hoặc tên, xem danh sách đại lý, cấp cấp 1, 2 hoặc 3 hoặc gỡ quyền đại lý (đợt 4) |
| GET /api/account/reseller-prices | Giá của đại lý đang đăng nhập cho các sản phẩm và loại tiền được hỏi, không bao giờ được lưu đệm (đợt 4) |
| GET, POST /api/admin/discount-codes; GET, PUT, DELETE /api/admin/discount-codes/{id} | Mã giảm giá (quản trị viên): xem danh sách kèm số lần dùng, tạo, sửa, xóa mã chưa dùng lần nào (đợt 4) |
| POST /api/orders/lookup | Tra cứu đơn bằng mã đơn và số điện thoại (dùng POST để số điện thoại không nằm trong địa chỉ và nhật ký) |
| GET /api/store | Thông tin liên hệ của cửa hàng |
| POST /api/leads | Gửi yêu cầu báo giá |
| POST /api/quotes/pdf | Báo giá PDF cho một bộ sản phẩm, server tính giá (không lưu gì) |
| GET /api/chat/status | Trợ lý AI có đang bật không |
| POST /api/chat | Gửi tin nhắn cho trợ lý AI |
| GET /api/payments/vnpay/status | Trang đặt hàng có cho chọn VNPay không |
| POST /api/payments/vnpay | Link VNPay cho số tiền còn phải trả của đơn đã xác nhận, tìm theo mã đơn và số điện thoại hoặc trong tài khoản của khách |
| POST /api/payments/vnpay/return | Ghi nhận và báo kết quả VNPay ở trang VNPay đưa khách quay về |
| GET /api/payments/vnpay/ipn | Máy chủ VNPay báo từng giao dịch, có chữ ký; địa chỉ này khai trong trang quản lý merchant của VNPay |
| POST /api/auth/sign-in, /api/auth/sign-out | Đăng nhập, đăng xuất |
| GET /api/auth/me | Người dùng hiện tại và vai trò |
| PUT /api/auth/password | Tự đổi mật khẩu |
| POST /api/account/register, /api/account/sign-in, /api/account/sign-out | Khách đăng ký, đăng nhập, đăng xuất, bằng cookie riêng với nhân viên |
| GET /api/account/me | Khách đang đăng nhập; trả về rỗng (204) với khách vãng lai |
| PUT /api/account/profile, /api/account/password | Đổi họ tên và số điện thoại, hoặc mật khẩu |
| POST /api/account/forgot-password, /api/account/reset-password | Gửi email link đặt mật khẩu mới; đặt mật khẩu mới |
| POST /api/account/delete | Tự xóa tài khoản sau khi nhập mật khẩu |
| GET /api/account/orders, /api/account/orders/{code} | Đơn hàng của chính khách đang đăng nhập |
| GET /api/account/wishlist, GET .../ids, PUT và DELETE .../{productId} | Danh sách yêu thích của khách đang đăng nhập |
| GET /api/sitemap | Slug của danh mục và sản phẩm đang hiển thị ở cả hai ngôn ngữ, cho sitemap |
| GET /api/files/images/{name}, /api/files/downloads/{name} | Ảnh và driver đã tải lên |
| POST /api/warranty/lookup | Tra cứu bảo hành theo serial (dùng POST để serial không nằm trong địa chỉ và nhật ký; giới hạn số lần mỗi phút) |
| POST /api/repairs | Gửi yêu cầu sửa chữa (dùng POST để serial và số điện thoại không nằm trong địa chỉ và nhật ký; giới hạn số lần mỗi phút) |
| POST /api/repairs/lookup | Theo dõi phiếu sửa chữa bằng mã phiếu và số điện thoại (dùng POST để số điện thoại không nằm trong địa chỉ và nhật ký; giới hạn số lần mỗi phút) |
| GET /api/admin/reports/sales | Báo cáo bán hàng theo khoảng thời gian, chỉ quản trị viên: doanh thu theo từng loại tiền, đơn theo trạng thái, yêu cầu báo giá và số đã thành đơn, số đơn theo ngày, sản phẩm bán chạy |
| GET /api/admin/stock | Danh sách tồn kho, lọc sản phẩm sắp hết |
| GET /api/admin/stock/{productId}/movements | Lịch sử nhập xuất của một sản phẩm |
| POST /api/admin/stock/receipts, POST /api/admin/stock/removals | Nhập kho, xuất kho |
| PUT /api/admin/stock/{productId}/low-stock-level | Đặt ngưỡng sắp hết hàng của sản phẩm |
| GET /api/admin/stock/orders | Các đơn đã xác nhận còn thiếu serial cho sản phẩm có theo dõi serial; hiện mã đơn, sản phẩm, số lượng và serial đã gán, không bao giờ hiện tên, số điện thoại hay địa chỉ của khách |
| PUT /api/admin/stock/orders/{orderId}/items/{itemId}/serials | Gán serial cho một dòng của đơn (dùng cho cả trang kho và trang đơn hàng của nhân viên bán hàng) |
| GET /api/admin/serials/{serialNumber} | Tra một serial |
| GET /api/admin/repairs, GET /api/admin/repairs/{id}, POST /api/admin/repairs/{id}/status, PUT /api/admin/repairs/{id}/note | Danh sách và chi tiết phiếu sửa chữa, đổi trạng thái và cập nhật ghi chú nội bộ |
| /api/admin/* | Quản trị, bắt buộc đăng nhập và đúng quyền. Quản trị viên có toàn quyền, gồm sản phẩm (cả bật hoặc tắt theo dõi serial) và tài khoản nhân viên (`/api/admin/staff`: tạo, đổi vai trò, khóa, đặt lại mật khẩu). Nhân viên bán hàng: đơn hàng (trạng thái, phí vận chuyển, thanh toán, ghi chú), hai route `/api/admin/stock/orders...` (đơn chờ serial và gán serial, dùng luôn từ trang đơn hàng), yêu cầu báo giá và tạo đơn từ yêu cầu, các cuộc trò chuyện với AI (`/api/admin/chats`), tra serial và phiếu sửa chữa. Nhân viên kho và kỹ thuật: mọi route `/api/admin/stock...` (danh sách tồn kho, lịch sử nhập xuất, nhập xuất kho, ngưỡng sắp hết hàng, đơn chờ serial không kèm thông tin khách và gán serial), tra serial và phiếu sửa chữa. Các route `/api/admin/stock...` ngoài `/api/admin/stock/orders...` chỉ mở cho nhân viên kho và quản trị viên |

## 8. Quy tắc nghiệp vụ

- Trạng thái đơn: mới → đã xác nhận → đang giao → hoàn tất. Được hủy trước khi giao.
- Server tự tính giá và tổng tiền, không nhận số tiền từ trình duyệt của khách. Ngoại lệ duy nhất là đơn giá đã thống nhất do nhân viên đã đăng nhập nhập cho sản phẩm chỉ báo giá; tổng tiền vẫn do server tính.
- Đơn hàng giữ nguyên đơn giá, mã và tên sản phẩm tại lúc đặt, và từ đợt 3 cả số tháng bảo hành, dù sản phẩm đổi sau đó.
- Khách chỉ đặt hàng trực tuyến khi giao tại Việt Nam; nước khác thì gửi yêu cầu báo giá. Lúc đặt chưa có phí vận chuyển: nhân viên nhập phí khi xác nhận đơn.
- Chuyển khoản: mã QR chứa số tiền còn phải trả và mã đơn. Nhân viên xác nhận đã nhận tiền thủ công.
- VNPay (đơn bằng VND giao tại Việt Nam): khách chọn VNPay khi đặt hàng và trả toàn bộ số tiền còn phải trả sau khi nhân viên xác nhận đơn và phí vận chuyển. Mỗi link thanh toán dùng được 15 phút và đòi đúng số tiền còn phải trả lúc tạo link. Chỉ những kết quả có chữ ký bằng mã bí mật VNPay của cửa hàng mới được tính, và chỉ với đúng số tiền link đó đòi. Đơn được ghi đã thanh toán một lần, bởi thông báo nào đến trước: thông báo từ máy chủ VNPay hay lúc khách quay về trang cửa hàng.
- Trợ lý AI: chỉ nêu thông tin lấy từ dữ liệu cửa hàng qua các hàm của nó, không bao giờ nói số lượng tồn kho, giá nhập hay dữ liệu của khách khác. Báo giá, giá sản phẩm chỉ báo giá, chiết khấu, đơn số lượng lớn, đơn quốc tế, khiếu nại và bảo hành đều được chuyển cho nhân viên qua form báo giá; từ đợt 3, khi chuyển cho nhân viên vì máy hỏng, yêu cầu bảo hành hoặc sửa chữa, nút mở form yêu cầu sửa chữa kèm tóm tắt thay vì form báo giá.
- Sản phẩm có giá thay đổi theo ngày được đánh dấu chỉ báo giá (`IsQuoteOnly`). Web hiện nút "Yêu cầu báo giá" thay cho giá, server từ chối đơn đặt trực tiếp, và AI tạo yêu cầu báo giá thay vì nêu giá.
- Sản phẩm có giá cố định được đặt mua trực tiếp. Với sản phẩm chỉ báo giá: khách gửi yêu cầu → nhân viên trao đổi và thống nhất giá → nhân viên tạo đơn, gắn với yêu cầu qua `LeadId`. Khách không tự tạo được đơn loại này.
- Sản phẩm giá cố định phải có cả giá VND và giá USD. Sản phẩm chỉ báo giá không lưu giá.
- Server từ chối lưu sản phẩm nếu sản phẩm đã thay đổi sau khi mở ra sửa, ví dụ vì có đơn hàng vừa trừ tồn kho.
- Ảnh sản phẩm: JPG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh, 20 ảnh mỗi sản phẩm; ảnh đầu tiên là ảnh chính. Driver và tài liệu: ZIP, RAR, 7Z, EXE, MSI hoặc PDF, tối đa 200 MB mỗi tệp, 20 tệp mỗi sản phẩm. Server nhận diện loại tệp bằng nội dung, không dựa vào tên.
- Link driver vẫn dùng được khi sản phẩm bị ẩn, để khách đã mua còn cài đặt được. Xóa driver thì link ngừng hoạt động.
- Mỗi sản phẩm có tối đa một video, nhập bằng link YouTube. Trang không tải gì từ YouTube cho đến khi khách bấm xem. Thiết bị tương thích là văn bản theo từng ngôn ngữ, mỗi dòng một mục. Quản trị viên chọn tối đa 20 phụ kiện theo thứ tự; chọn B cho A không có nghĩa là chọn A cho B.
- Nhập hàng loạt: tệp .xlsx hoặc CSV UTF-8, tối đa 5 MB và 1.000 dòng, SKU là cột bắt buộc. SKU đã có thì cập nhật, SKU mới thì thêm. Khi cập nhật, ô trống và cột không có trong tệp giữ nguyên giá trị cũ. Nhân viên xem trước từng thay đổi và từng lỗi rồi mới nhập; dòng lỗi bị bỏ qua, các dòng còn lại được lưu cùng lúc.
- Giảm giá theo % chỉ áp dụng cho sản phẩm giá cố định, dùng cùng một mức % cho VND và USD. Chương trình tự bắt đầu và tự kết thúc; mỗi sản phẩm chỉ có tối đa một chương trình tại một thời điểm.
- Giá đã giảm = giá gốc × (100 − %) / 100, làm tròn đến 1.000 VND hoặc 0,01 USD gần nhất. Server tính lại khi khách đặt hàng; nếu giá đã đổi so với lúc mở giỏ, khách phải xác nhận giá mới.
- Đợt giảm giá không được bắt đầu trong quá khứ. Đợt sắp diễn ra được sửa hoặc xóa; đợt đang chạy chỉ được đổi giờ kết thúc hoặc kết thúc sớm; đợt đã kết thúc được giữ làm lịch sử. Tạo một đợt cho nhiều sản phẩm thì lưu tất cả hoặc không lưu sản phẩm nào.
- Lọc và sắp xếp theo giá dùng giá đã giảm.
- Kết hợp các mức giảm (cửa hàng quyết định ngày 23/12/2026): các mức giảm không bao giờ cộng dồn trên cùng một sản phẩm; khách luôn được mức có lợi nhất. Giá riêng của sản phẩm là giá thấp nhất trong giá khuyến mãi, từ đợt 4 thêm giá theo số lượng trong giỏ và, với đại lý đã đăng nhập, giá đại lý. Mã giảm giá được so với giá riêng theo từng dòng: mã theo phần trăm giảm phần trăm đó trên giá gốc của mỗi dòng; mã theo số tiền được chia cho các dòng theo tỉ lệ giá trị tính bằng giá gốc, dòng cuối nhận phần lẻ do làm tròn. Mỗi dòng trả mức thấp hơn giữa giá riêng và giá gốc trừ phần mã. Số tiền mã giảm thêm so với giá riêng là số tiền giảm của mã trên đơn; nếu mã không giảm thêm được gì thì mã bị từ chối vì giá hiện tại đã tốt hơn.
- Banner (đợt 4): quản trị viên thêm banner khuyến mãi vào phần hero trang chủ: một ảnh (và tùy chọn một ảnh thứ hai cắt riêng cho điện thoại), tiêu đề và dòng phụ ngắn bằng hai ngôn ngữ, link tùy chọn tới một trang của cửa hàng, ngày bắt đầu và kết thúc, thứ tự và công tắc bật/tắt. Banner chỉ hiện từ lúc bắt đầu tới lúc kết thúc, khi đang bật và đã có ảnh, đứng trước các slide tạo từ danh mục, tối đa 5 banner cùng lúc. Ảnh phủ kín slide và tự mang nội dung quảng cáo, nên tiêu đề là chữ thay thế của ảnh và tên của tab. Ảnh qua cùng các bước kiểm tra như ảnh sản phẩm (JPG, PNG hoặc WebP, nhận theo nội dung, tối đa 5 MB); form ghi kích thước vừa slide trên máy tính (1600 x 600) và điện thoại (800 x 1000, ảnh dọc, chữ đặt ở giữa). Banner chạy cùng các slide của hero và theo cùng quy tắc tự chạy và giảm chuyển động. Link chỉ dẫn tới trang của cửa hàng, không bao giờ ra trang web khác.
- Bài viết (đợt 4): quản trị viên viết tin tức và bài hướng dẫn mua hàng, mỗi bài bằng hai ngôn ngữ với tiêu đề, địa chỉ và đoạn tóm tắt riêng, một ảnh bìa không bắt buộc và nội dung. Nội dung là chữ thường với vài ký hiệu: tiêu đề `## ` và `### `, danh sách `- ` và `1. `, `**chữ đậm**`, link tới trang của cửa hàng hoặc tới trang `https://` (mở trong tab mới và công cụ tìm kiếm không đi theo), một ảnh đã tải lên cho bài trên một dòng riêng (`![mô tả](địa chỉ)`) và một thẻ sản phẩm trên một dòng riêng (`[[product:SKU]]`). Trang web hiện thẻ sản phẩm với giá và khuyến mãi hiện tại, giống thẻ trong danh mục; sản phẩm bị ẩn hoặc đã xóa thì tự biến khỏi bài. Khi lưu, hệ thống từ chối SKU không có, ảnh không tải lên cho bài và các link khác. Bài chỉ hiện khi đã đăng; ẩn bài thì bài rời trang web và sitemap ngay, còn xem trước cho thấy bài đã lưu như khách sẽ thấy, dù đã đăng hay chưa. Khách đọc danh sách ở `/{lang}/articles` (tất cả, tin tức hoặc hướng dẫn) và một bài ở `/{lang}/articles/{slug}`, có đoạn tóm tắt làm mô tả, dữ liệu có cấu trúc `Article` và địa chỉ hai ngôn ngữ, và có trong sitemap.
- Hồ sơ khách hàng (đợt 4): nhân viên bán hàng tìm khách theo tên, số điện thoại hoặc email trong tài khoản, đơn hàng và yêu cầu báo giá. Khách vãng lai không có tài khoản, nên mỗi khách được nhận biết bằng một số điện thoại hoặc một email: mỗi kết quả là một số điện thoại hoặc một email, kèm các tên đã dùng, có tài khoản mang số hoặc email đó không, số đơn, số yêu cầu và lần hoạt động gần nhất. Hồ sơ của một số điện thoại hoặc email gom tài khoản, đơn hàng, yêu cầu báo giá và các cuộc trò chuyện AI đã chuyển cho nhân viên qua các yêu cầu đó, kèm link tới các số điện thoại và email khác xuất hiện trên chúng, nhưng không gộp lại. Trang đơn hàng và trang yêu cầu báo giá có link tới hồ sơ của số điện thoại. Nhân viên thêm ghi chú vào hồ sơ, mỗi ghi chú có thể kèm ngày chăm sóc; trang tổng quan liệt kê các việc chăm sóc tới hạn hôm nay và quá hạn, và nhân viên đánh dấu xong. Xóa tài khoản khách thì xóa luôn các ghi chú theo email và số điện thoại của tài khoản đó trong cùng một bước; đơn hàng vẫn giữ thông tin như trước.
- Quản lý trong trang quản trị (đợt 4, cửa hàng quyết định ngày 23/12/2026): quản trị viên quản lý tài khoản khách ở một trang riêng: tìm theo tên, email hoặc số điện thoại, mở một tài khoản kèm các đơn và link tới hồ sơ khách, sửa tên và số điện thoại (email vẫn là tên đăng nhập của khách), khóa (khách bị đăng xuất ngay và không đăng nhập được tới khi mở khóa), gửi email link đặt lại mật khẩu theo ngôn ngữ đã chọn, và xóa đúng như khách tự xóa (giữ đơn, xóa ghi chú và đánh giá). Quản trị viên cũng đổi email của nhân viên (nhân viên đó bị đăng xuất) và xóa tài khoản nhân viên chưa từng xử lý việc gì; danh mục, thương hiệu và sản phẩm chỉ xóa được khi không còn gì tham chiếu tới (danh mục hoặc thương hiệu không còn sản phẩm, sản phẩm chưa có đơn, phiếu kho, serial hay câu hỏi), và nhân viên bán hàng xóa được yêu cầu báo giá chưa có đơn. Khi không xóa được, trang nói lý do và gợi ý khóa hoặc ẩn thay vào, để không bao giờ mất lịch sử. Phiếu kho và đơn hàng cố ý không có sửa hay xóa: phiếu nhập hoặc xuất sai được sửa bằng một phiếu ngược lại, còn đơn hàng thì hủy.
- Nháp mô tả bằng AI (QT-12, đợt 4): form sản phẩm có một nút gửi dữ liệu đang có trong form (tên, thương hiệu, danh mục, SKU, thông số, bảo hành, có phải sản phẩm báo giá không) tới nhà cung cấp AI chọn trong `Ai:Provider` và điền bản nháp vào hai ô mô tả, có hỏi trước khi ô đã có chữ. Hướng dẫn cho AI chỉ cho dùng những dữ liệu đó: không thêm thông số, con số, giá, tồn kho, chứng nhận, so sánh hay lời hứa, và không có thông tin liên hệ. Máy chủ liệt kê mọi con số trong bản nháp không có trong dữ liệu, và form hiện chúng để kiểm tra. Không lưu gì cả: nhân viên đọc, sửa rồi lưu như thường. Nút ẩn khi AI đang tắt; khi lỗi hoặc vượt giới hạn, form báo lại và giữ nguyên các ô.
- Giao diện và trang tổng quan quản trị (QT-01, QT-11, đợt 4, cửa hàng chọn giao diện ngày 2026-12-23): khu nhân viên và trang đăng nhập của nó dùng màu nhấn đỏ ACHOEN và quầng đỏ nhẹ cho việc cần làm, ở cả giao diện sáng và tối mô tả bên dưới. Chữ đạt độ tương phản WCAG AA và luôn thấy được vị trí đang chọn bằng bàn phím. Trang tổng quan chỉ cho mỗi vai trò thấy những gì vai trò đó được mở: nhân viên bán hàng thấy đơn chờ xác nhận và chờ giao, yêu cầu báo giá mới, câu hỏi chờ trả lời, đánh giá 1-2 sao đang hiện, phiếu sửa chữa đang mở, đơn chờ gán serial, đơn theo trạng thái và lịch chăm sóc khách trong ngày; nhân viên kho thấy hàng sắp hết, phiếu sửa chữa đang mở và đơn chờ gán serial; quản trị viên thấy tất cả, cộng thêm số đơn và doanh thu hôm nay và, trong 30 ngày gần nhất, doanh thu theo ngày (VND và USD ở hai biểu đồ riêng, không bao giờ chung một trục), đơn theo trạng thái và sản phẩm bán chạy. Mỗi con số dẫn tới danh sách của nó, con số nào không tải được thì báo như vậy mà không làm mất các số khác, và mỗi biểu đồ có dạng bảng.
- Giao diện sáng và tối (cửa hàng quyết định ngày 2026-12-25): trang khách và khu nhân viên đều có giao diện sáng (nền trang xanh nước biển nhạt chuyển dần về trắng, thẻ trắng) và giao diện tối (gần đen, với đỏ ACHOEN và màu cam của trang đăng nhập nhân viên). Công tắc trên đầu trang của mỗi khu dùng để chọn; lựa chọn được lưu trong trình duyệt, khi người xem chưa chọn thì theo chế độ sáng hoặc tối của thiết bị. Trang mở ra đúng giao diện đã chọn, không chớp sang giao diện kia. Ở cả hai giao diện, ảnh sản phẩm luôn trên nền trắng, nút chính luôn màu đỏ ACHOEN, chữ đạt độ tương phản WCAG AA và luôn thấy vị trí đang chọn bằng bàn phím.
- Hướng dẫn lắp đặt (KH-16, đợt 4, cửa hàng quyết định ngày 2026-12-25): khách đọc, bằng hai ngôn ngữ, hướng dẫn cho từng loại thiết bị cửa hàng bán (máy in nhiệt in hóa đơn và tem nhãn, máy quét mã vạch, máy POS bán hàng, máy POS cầm tay, ngăn kéo đựng tiền, tai nghe, loa, bàn phím, chuột, sạc pin) và hướng dẫn cài UltraViewer để nhân viên hỗ trợ từ xa, tại `/{lang}/guides`. Mỗi hướng dẫn liệt kê những thứ cần chuẩn bị, các bước đánh số kèm hình minh họa vẽ riêng cho cửa hàng, mẹo xử lý lỗi thường gặp và link tới liên hệ, yêu cầu sửa chữa và hỗ trợ từ xa; hướng dẫn UltraViewer chỉ đưa khách tới trang chính thức và nhắc chỉ cho người tin tưởng điều khiển máy. Trang sản phẩm dẫn tới hướng dẫn của danh mục. Hướng dẫn có thể kèm video, chỉ hiện sau khi cửa hàng duyệt, và không tải gì từ YouTube cho tới khi bấm phát. Các hướng dẫn có trong sitemap.
- Hỏi đáp (đợt 4): bất kỳ ai, đã đăng nhập hay chưa, hỏi về một sản phẩm với tên, email không bắt buộc để nhận câu trả lời và sự đồng ý, có giới hạn số lần và ô ẩn website. Câu hỏi chỉ hiện khi nhân viên bán hàng đã trả lời, dưới tên rút gọn của người hỏi như đánh giá, không bao giờ kèm email; nhân viên cũng có thể từ chối câu hỏi, câu đó không bao giờ hiện, hoặc sửa câu trả lời. Khi người hỏi để lại email, họ nhận câu trả lời qua email bằng ngôn ngữ họ đã hỏi, một lần, khi câu hỏi được trả lời lần đầu.
- Đánh giá (đợt 4): khách đã đăng nhập tài khoản được chấm sản phẩm từ 1 đến 5 sao, kèm nhận xét không bắt buộc, một lần, khi một đơn của chính họ có sản phẩm đó đã hoàn thành. Khách vãng lai không đánh giá được, vì đơn đặt không có tài khoản không gắn với ai. Đánh giá hiện ngay dưới tên rút gọn của khách (chữ cái đầu và từ cuối, như "N. V. An"), không bao giờ kèm email hay số điện thoại; khách không sửa hay xóa được, và xóa tài khoản thì xóa luôn đánh giá của họ. Nhân viên bán hàng và quản trị viên ẩn đánh giá kèm ghi chú, hoặc hiện lại; đánh giá đã ẩn không còn trong danh sách và điểm trung bình. Trang sản phẩm hiện điểm trung bình, số đánh giá và các đánh giá, và dữ liệu có cấu trúc Product có điểm đánh giá.
- Giá đại lý (đợt 4): quản trị viên cho một tài khoản khách làm đại lý cấp 1, 2 hoặc 3, và nhập trong form sản phẩm đơn giá tùy chọn cho từng cấp và từng loại tiền của mỗi sản phẩm giá cố định, thấp hơn giá của sản phẩm. Đại lý đã đăng nhập thấy giá của cấp mình trên trang sản phẩm và trả giá đó trong giỏ và đơn hàng, khi nó thấp hơn các giá khác của sản phẩm. Giá đại lý chỉ do trình duyệt của chính đại lý đang đăng nhập đọc, nên không bao giờ nằm trong trang được lưu sẵn để phục vụ người khác, sitemap, dữ liệu có cấu trúc, trợ lý AI hay báo giá PDF (vì đại lý có thể gửi báo giá cho khách của họ). Đơn nhân viên tạo từ yêu cầu báo giá dùng giá đã thỏa thuận hoặc giá công khai.
- Giá theo số lượng (đợt 4): quản trị viên đặt cho sản phẩm giá cố định tối đa 5 mức đơn giá thấp hơn cho mỗi loại tiền, mỗi mức tính từ số lượng 2 đến 9.999, ngay trong form sản phẩm; số lượng lớn hơn thì giá thấp hơn, và mọi mức đều thấp hơn giá của sản phẩm. Mức giá nhập riêng cho VND và USD, không quy đổi. Trang sản phẩm liệt kê các mức; giỏ hàng, đơn hàng, báo giá PDF và trang ghép bộ dùng mức giá ứng với số lượng của từng dòng. Lọc và sắp xếp theo giá vẫn dùng giá khuyến mãi.
- Mã giảm giá (đợt 4): quản trị viên tạo mã theo phần trăm (1 đến 90, dùng cho cả hai loại tiền) hoặc theo số tiền VND và/hoặc USD (không bao giờ quy đổi), có ngày bắt đầu, ngày kết thúc, đơn tối thiểu theo từng loại tiền (không bắt buộc) và số lần dùng (không bắt buộc). Mã không phân biệt chữ hoa thường, dài 3 đến 30 ký tự gồm chữ, số, "-" hoặc "_", và không trùng. Mỗi đơn dùng một mã. Đơn tối thiểu so với giỏ hàng tính theo giá riêng, không tính phí giao hàng. Mã bị từ chối kèm lý do: không có hoặc đã tắt, chưa bắt đầu, đã hết hạn, hết lượt dùng, chưa đủ đơn tối thiểu (kèm mức tối thiểu), không dùng cho loại tiền này, hoặc không tốt hơn giá hiện tại. Khi đặt đơn, mã được kiểm tra lại và tính một lượt dùng; nếu mã không còn dùng được thì đơn không được lưu và khách thấy tổng tiền mới cùng lý do. Hủy đơn trả lại lượt dùng. Mã đã dùng không xóa được, chỉ tắt hoặc cho hết hạn; sửa mã không làm thay đổi các đơn đã đặt. Mã chỉ áp dụng cho sản phẩm giá cố định khách tự đặt, không cho báo giá, báo giá PDF hay đơn nhân viên tạo từ yêu cầu báo giá. Trợ lý AI không bao giờ tiết lộ hay bịa mã.
- Ẩn danh mục hoặc thương hiệu sẽ bỏ mục đó khỏi menu và bộ lọc; sản phẩm thuộc mục đó vẫn bán. Muốn ngừng bán một sản phẩm thì ẩn chính sản phẩm đó.
- Tồn kho: tồn kho trừ khi xác nhận đơn và hoàn lại khi hủy đơn. Mọi thay đổi tồn kho, gồm cả xác nhận và hủy đơn, đều ghi một dòng `StockMovements` trong cùng giao dịch. Tồn kho luôn bằng tổng các lần nhập xuất và không bao giờ âm.
- Chuyển sang đợt 3: mỗi sản phẩm đang có hàng nhận một dòng `Opening` bằng tồn hiện tại.
- Nhập và xuất kho: nhập kho ghi số lượng và ghi chú. Xuất kho cần lý do; lý do `Other` cần ghi chú. Xuất nhiều hơn tồn bị từ chối.
- Sửa tồn trên sản phẩm: quản trị viên vẫn sửa được tồn trong form sản phẩm và khi nhập từ Excel hoặc CSV; mỗi lần đổi ghi một dòng `Correction` với người sửa. Sản phẩm theo dõi serial không đổi tồn theo cách này, chỉ qua nhập và xuất kho.
- Cảnh báo sắp hết hàng: ngưỡng sắp hết hàng được đặt ở trang kho, không nằm trong form sản phẩm. Mỗi sáng 07:00 giờ Việt Nam, hệ thống gửi email tới địa chỉ nhận thông báo của cửa hàng danh sách sản phẩm đang bán có tồn bằng hoặc dưới ngưỡng; danh sách trống thì không gửi.
- Theo dõi serial: chỉ quản trị viên được bật hoặc tắt theo dõi serial của sản phẩm, và chỉ khi tồn bằng 0, không còn serial nào trong kho và không có đơn đã xác nhận nào chứa sản phẩm đó. Muốn bật cho hàng đang có, xuất kho với lý do `Other` kèm ghi chú, rồi nhập lại kèm serial.
- Nhập và xuất serial: nhập kho sản phẩm theo dõi serial cần đúng một serial cho mỗi đơn vị; serial trùng nhau hoặc đã có trong cửa hàng làm cả lần nhập bị từ chối. Xuất kho chọn các serial đang trong kho. Mỗi lần nhập hoặc xuất có tối đa 500 serial; một dòng đơn nhận tối đa bằng số lượng của nó, lưu dần được, và mỗi lần lưu thay toàn bộ danh sách cũ.
- Serial cho đơn hàng: đơn đã xác nhận trừ tồn như hiện nay. Trước khi chuyển sang đang giao, mỗi dòng có sản phẩm theo dõi serial phải được gán đủ serial đang trong kho của đúng sản phẩm đó; thiếu thì không chuyển được. Nhân viên kho xem các đơn đã xác nhận còn thiếu serial (mã đơn, sản phẩm, số lượng và serial đã gán) và gán serial mà không thấy tên, số điện thoại hay địa chỉ của khách; nhân viên bán hàng gán serial từ trang đơn hàng cũng qua cùng route đó. Hủy một đơn đã xác nhận trả các serial đã gán về kho.
- Tra serial cho nhân viên: tra một serial cho nhân viên thấy sản phẩm, trạng thái, mã đơn (nếu đã bán) và bảo hành; không bao giờ hiện tên, số điện thoại hay địa chỉ của khách ở đây. Nhân viên bán hàng mở đơn từ mã đơn như thường.
- Bảo hành: bảo hành bắt đầu từ ngày giao hàng — tức ngày đơn chuyển sang hoàn tất (giờ Việt Nam) — và kéo dài `WarrantyMonths` của dòng đơn. Lúc đó mỗi serial của đơn nhận một dòng `Warranties`. Còn bảo hành hay không chỉ tính theo ngày: hôm nay (theo giờ Việt Nam) nằm trong khoảng từ `StartDate` đến `EndDate`, tính cả hai ngày. Với sản phẩm không theo dõi serial, nhân viên tra bảo hành theo đơn hàng.
- Tra bảo hành cho khách: tra theo serial chỉ hiện sản phẩm, ngày bắt đầu, ngày kết thúc và còn bảo hành hay không; không bao giờ hiện thông tin người mua hay mã đơn. Serial chưa bán hoặc không có hiện như không tìm thấy.
- Yêu cầu sửa chữa: khách gửi serial (hoặc mô tả sản phẩm khi không có serial), mô tả lỗi, tên, số điện thoại (bắt buộc, để theo dõi phiếu), email nếu muốn, và đồng ý cho lưu dữ liệu. Form có trường ẩn `website` chống bot và `requestId` để gửi lại không tạo phiếu thứ hai, như yêu cầu báo giá. Phiếu chỉ giữ cuộc trò chuyện (`ChatSessionId`) khi cuộc trò chuyện đó đã chuyển cho nhân viên; khi cuộc trò chuyện bị xóa sau 90 ngày thì bỏ liên kết và vẫn giữ phiếu, như `Leads`.
- Trạng thái phiếu sửa chữa: `Received` → `Checking` → `Repairing` → `Ready` → `Returned`; được chuyển sang `Rejected` hoặc `Cancelled` kèm ghi chú khi chưa trả máy. Mỗi lần đổi ghi một dòng `RepairTicketLogs` với người đổi, và khi cập nhật phải gửi lại `version` như đơn hàng (412 khi đã cũ).
- Kiểm tra bảo hành khi sửa chữa: nhân viên thấy máy còn bảo hành hay không, tính từ dòng `Warranties` của serial.
- Theo dõi phiếu sửa chữa: khách theo dõi phiếu bằng mã phiếu và số điện thoại, như đơn hàng; chỉ thấy trạng thái, ngày và còn bảo hành hay không, không thấy ghi chú nội bộ hay tên nhân viên.
- Thông báo phiếu sửa chữa: phiếu mới gửi email cho nhân viên; khách có nhập email sẽ nhận email xác nhận.
- So sánh: tối đa 4 sản phẩm một lần, lưu trong trình duyệt và trong địa chỉ trang để gửi cho người khác; chỉ cho biết còn hàng hay không, không bao giờ cho biết số lượng.
- Yêu thích: chỉ cho khách đã đăng nhập, tối đa 100 sản phẩm, lưu theo tài khoản và bị xoá cùng tài khoản. Sản phẩm bị ẩn vẫn được lưu nhưng không hiện cho đến khi hiện lại.
- Tài khoản khách: email và mật khẩu từ 12 ký tự, kèm đồng ý với chính sách bảo mật. Chỉ tài khoản đã xác nhận email mới đặt hàng được (cửa hàng quyết định ngày 2026-12-25): đăng ký xong khách được đăng nhập và nhận email có link xác nhận hiệu lực 24 giờ, có thể xin gửi lại; khi chưa xác nhận, trang thanh toán nhắc khách xác nhận. Khách chưa đăng nhập vẫn xem hàng, bỏ vào giỏ, gửi yêu cầu báo giá, tải báo giá PDF và tra cứu đơn bằng mã đơn và số điện thoại. Khi cửa hàng chưa có email gửi đi, người vận hành xác nhận tài khoản bằng lệnh `confirm-customer-email`. Đơn đặt khi đã đăng nhập thuộc về tài khoản đó, và khách chỉ xem được đơn của mình. Tài khoản nhân viên không đăng nhập được ở trang khách, tài khoản khách không đăng nhập được ở trang quản trị.
- Quên mật khẩu: link đặt lại được gửi qua email và dùng được trong 60 phút; đặt mật khẩu mới thì tài khoản bị đăng xuất ở mọi nơi. Form trả lời giống nhau dù email có tài khoản hay không.
- Xóa tài khoản sẽ xóa họ tên, email, số điện thoại và mật khẩu của khách. Đơn hàng vẫn được giữ cho sổ sách và bảo hành của cửa hàng, không còn gắn với tài khoản nào; đơn vẫn chứa thông tin giao hàng khách đã nhập lúc đặt.
- Ghép combo: khách chọn sản phẩm theo từng danh mục; bộ đã chọn nằm trong địa chỉ trang nên gửi cho người khác được. Tổng tiền do server tính, như giỏ hàng.
- Báo giá PDF (từ trang ghép combo hoặc giỏ hàng) do server tính giá như giỏ hàng và không lưu lại. Sản phẩm hết hàng vẫn có giá kèm ghi chú; sản phẩm báo giá theo ngày ghi "Liên hệ" và không cộng vào tổng. Báo giá ghi rõ giá tính tại ngày lập và chưa gồm phí vận chuyển; không bao giờ in thông tin tài khoản ngân hàng.
- Báo cáo tính đơn theo ngày đặt, giờ Việt Nam, tối đa 366 ngày. Doanh thu là tổng tiền các đơn đã hoàn tất, gồm phí vận chuyển; bên cạnh có giá trị đơn đang xử lý và số tiền đã thu, mỗi loại tiền tính riêng. Sản phẩm bán chạy tính các đơn chưa hủy. Một yêu cầu báo giá được tính là đã thành đơn khi có đơn hàng chưa hủy.

## 9. Yêu cầu phi chức năng

- **Giao diện:** ưu tiên điện thoại, chạy tốt trên Chrome, Safari, Edge.
- **Tốc độ (đề xuất):** nội dung chính hiện trong 2,5 giây trên 4G.
- **Bảo mật:** HTTPS, mật khẩu được băm, kiểm tra dữ liệu đầu vào, chống spam và thử mật khẩu liên tục.
- **Dữ liệu cá nhân:** xin đồng ý trước khi lưu, nêu rõ mục đích, cho phép yêu cầu xóa; khách tự xóa tài khoản trong trang tài khoản.
- **Sao lưu:** hằng ngày, có thử khôi phục. Gồm cả database và thư mục tệp tải lên. Script và các bước nằm trong `ops/backup`; đã thử khôi phục trên máy phát triển ngày 22/12/2026. Bản quá 30 ngày bị xóa, trừ khi cửa hàng chọn số ngày khác.
- **SEO:** đường dẫn thân thiện, tiêu đề, mô tả, sitemap, dữ liệu cấu trúc Product.
- **Pháp lý:** đối chiếu quy định về khuyến mãi (gồm mức giảm tối đa), Luật Thương mại điện tử, Nghị định 248/2026/NĐ-CP, quy định bảo vệ dữ liệu cá nhân và quy định về ngoại tệ trước khi chạy chính thức.
- **Trợ lý AI trên gói miễn phí của Gemini:** điều khoản của Google chỉ cho dùng trong ứng dụng không phục vụ người dùng ở Khu vực Kinh tế châu Âu (EEA), Thụy Sĩ hay Vương quốc Anh và không có khả năng được người dưới 18 tuổi sử dụng, đồng thời yêu cầu không gửi dữ liệu cá nhân. Google được dùng nội dung chat để cải thiện sản phẩm, và người của Google có thể đọc nội dung đó. Trước khi có khách thật, chấp nhận các giới hạn này hoặc chuyển sang gói trả phí, gói này không dùng nội dung chat.

## 10. Tiêu chí nghiệm thu

**Đợt 1**

- [x] Khách đặt được đơn trên điện thoại và tra cứu lại được.
- [x] Quản trị viên thêm sản phẩm mới và thấy ngay trên web.
- [x] Sửa giá trong request không làm đổi tổng tiền của đơn.
- [x] Người chưa đăng nhập không gọi được API quản trị.

Đã kiểm tra trên trình duyệt ngày 22/12/2026. Trước khi chạy thật: máy chủ web HTTPS, lịch sao lưu hằng ngày trên máy chủ kèm một bản để ngoài máy, thử khôi phục ở đó, và các kiểm tra pháp lý ở mục 9.

**Tài khoản khách (KH-12, đưa lên đợt 1)**

- [x] Khách đăng ký, đăng nhập, đăng xuất, sửa thông tin, đổi mật khẩu và xem được các đơn đã đặt khi đăng nhập cùng trạng thái.
- [x] Khách không mở được đơn của người khác; tài khoản nhân viên và tài khoản khách không đăng nhập được ở phía của nhau.
- [x] Quên mật khẩu thì đặt lại được qua link trong email, và các phiên đăng nhập khác kết thúc.
- [x] Khách xóa được tài khoản; đơn hàng của khách vẫn còn cho cửa hàng.

Đã kiểm tra trên trình duyệt và bằng test API ngày 22/12/2026. Email đặt lại mật khẩu chỉ đến được khách sau khi nhập cấu hình SMTP.

**Đợt 2**

- [x] Khách ghép được một bộ từ nhiều danh mục, gửi được link của bộ, thêm cả bộ vào giỏ và tải báo giá PDF tiếng Việt hoặc tiếng Anh có giá khớp với giỏ hàng.
- [x] Bộ 30 câu hỏi mẫu: giá và thông số AI trả lời khớp database.
- [x] Hỏi sản phẩm không bán, AI nói không có và không bịa.
- [x] Yêu cầu gặp nhân viên tạo được thông báo.
- [x] Thanh toán thử thành công và thất bại đều cập nhật đúng đơn.

Thông báo cho nhân viên đã được kiểm tra bằng test API: yêu cầu gửi từ chat đưa email cho nhân viên vào hàng đợi, email dẫn tới cuộc trò chuyện theo số của nó (23/12/2026). Ngày 23/12/2026 đã thanh toán qua sandbox VNPay bằng tài khoản thử của cửa hàng: giao dịch thành công ghi đơn đã trả đúng một lần (tải lại trang kết quả không ghi thêm), giao dịch bị hủy giữ đơn chưa trả cho đến khi khách trả lại. Địa chỉ IPN sẽ nhập trong cổng merchant khi website có địa chỉ HTTPS công khai (#50).

**So sánh và yêu thích (KH-14, làm sớm từ đợt 4)**

- [x] Khách thêm được tối đa 4 sản phẩm để so sánh từ thẻ sản phẩm hoặc trang sản phẩm, mở bảng so sánh, gửi được địa chỉ bảng cho người khác, lọc chỉ điểm khác nhau và thêm sản phẩm vào giỏ từ bảng.
- [x] Khách đã đăng nhập lưu được sản phẩm bằng nút trái tim trên thẻ hoặc trang sản phẩm và xem lại trong tài khoản; khách chưa đăng nhập được đưa đến trang đăng nhập rồi quay lại. Mỗi khách chỉ thấy danh sách của mình.

Đã kiểm tra trên trình duyệt và bằng test API ngày 22/12/2026.

**Báo cáo (QT-11, làm sớm từ đợt 4)**

- [x] Quản trị viên xem được, theo khoảng thời gian chọn, doanh thu VND và USD tách riêng, đơn theo trạng thái, yêu cầu báo giá và tỷ lệ thành đơn, số đơn theo ngày và sản phẩm bán chạy; nhân viên bán hàng không mở được báo cáo.

Đã kiểm tra trên trình duyệt và bằng test API ngày 22/12/2026.

**Đợt 3**

- [x] Nhân viên kho nhập kho và xuất kho có lý do; mọi thay đổi tồn kho, gồm cả đơn hàng, đều hiện trong lịch sử của sản phẩm kèm người thực hiện và thời gian.
- [x] Tồn kho không bao giờ âm và luôn bằng tổng các lần nhập xuất.
- [x] Nhập kho sản phẩm theo dõi serial cần đúng một serial cho mỗi đơn vị, và một serial không bao giờ được nhập hai lần.
- [x] Đơn hàng không chuyển sang đang giao được cho tới khi mỗi dòng có sản phẩm theo dõi serial đã được gán đủ serial; nhân viên tra được sản phẩm và mã đơn của bất kỳ serial nào, không kèm thông tin khách.
- [x] Nhân viên thấy danh sách sản phẩm có tồn bằng hoặc dưới ngưỡng sắp hết, và email hằng ngày chỉ gửi danh sách này khi có ít nhất một sản phẩm.
- [x] Khách tra cứu serial thì thấy sản phẩm và thời hạn bảo hành, không bao giờ thấy thông tin người mua.
- [x] Khách gửi được yêu cầu sửa chữa và theo dõi bằng mã phiếu với số điện thoại; nhân viên thấy máy còn bảo hành hay không và mọi lần đổi trạng thái đều được ghi nhật ký.
- [x] Khi trợ lý AI chuyển khách cho nhân viên vì máy hỏng, yêu cầu bảo hành hoặc sửa chữa, nút chuyển mở form yêu cầu sửa chữa kèm tóm tắt thay vì form báo giá.
- [x] Nhân viên kho chỉ mở được các trang kho, serial và sửa chữa, và thấy danh sách đơn chờ serial mà không thấy tên, số điện thoại hay địa chỉ của khách; test phân quyền quản trị kiểm tra mọi đường dẫn mới.

Đã kiểm tra trên trình duyệt và bằng test API ngày 23/12/2026.

**Đợt 4**

Thứ tự làm (cửa hàng quyết định ngày 23/12/2026): mã giảm giá trước.

- [x] Mã giảm giá hợp lệ giảm tổng tiền theo quy tắc của mã; mã sai, hết hạn, hết lượt hoặc chưa đủ đơn tối thiểu đều nói rõ lý do (#58).
- [x] Đơn hàng lưu mã và số tiền mã đã giảm, và hủy đơn trả lại lượt dùng (#58).
- [x] Mã giảm giá, giá khuyến mãi, giá theo số lượng và giá đại lý không bao giờ cộng dồn trên cùng một sản phẩm; khách trả mức thấp nhất (#58, #59, #60).
- [x] Server áp giá theo số lượng có trong giỏ và đơn, và trang sản phẩm hiện các mức giá (#59).
- [x] Đại lý đã đăng nhập thấy và trả giá đại lý; người khác không thấy, và giá đại lý không bao giờ nằm trong trang được lưu đệm, sitemap hay dữ liệu có cấu trúc (#60).
- [x] Chỉ khách đã nhận hàng mới đánh giá được sản phẩm, mỗi người một lần; trang sản phẩm hiện các đánh giá và điểm trung bình, và nhân viên ẩn được đánh giá (#56).
- [x] Khách đặt câu hỏi trên trang sản phẩm có xin đồng ý và giới hạn số lần; chỉ câu đã trả lời mới hiện (#57).
- [x] Quản trị viên viết, xem trước, đăng và ẩn bài viết bằng hai ngôn ngữ, có trong sitemap kèm dữ liệu có cấu trúc (#61).
- [x] Banner khuyến mãi chỉ hiện trong khoảng ngày của nó và theo quy tắc của banner chính (#62).
- [x] Nhân viên bán hàng tìm khách theo tên, số điện thoại hoặc email và thấy đơn, yêu cầu, cuộc trò chuyện, ghi chú và lịch chăm sóc (#63).
- [x] AI soạn mô tả sản phẩm chỉ từ dữ liệu của sản phẩm, và lưu vẫn do nhân viên bấm (#64).
- [x] Khu nhân viên và trang đăng nhập dùng giao diện tối với chữ đạt WCAG AA và vị trí chọn luôn thấy được, và trang tổng quan cho mỗi vai trò số liệu thật của mình, với biểu đồ có dạng bảng và cách hiển thị khi giảm chuyển động (#67).
- [ ] Khi có Zalo Official Account của cửa hàng, khách đồng ý sẽ nhận cập nhật đơn qua Zalo (#65).
- [x] Quản trị viên quản lý tài khoản khách, đổi email nhân viên và xóa nhân viên, danh mục, thương hiệu, sản phẩm và yêu cầu báo giá chưa có lịch sử; những cái còn lại nói lý do (#68).
- [x] Khách và nhân viên chuyển giữa giao diện sáng và tối, cả hai đạt độ tương phản WCAG AA và thấy rõ vị trí đang chọn (quyết định ngày 2026-12-25).
- [x] Chỉ tài khoản khách đã xác nhận email mới đặt hàng được; khách chưa đăng nhập được đưa đến trang đăng nhập hoặc đăng ký rồi quay lại thanh toán, và link xác nhận có thể gửi lại (quyết định ngày 2026-12-25).
- [x] Mỗi loại thiết bị có hướng dẫn lắp đặt kèm hình minh họa, có link từ trang sản phẩm, cùng hướng dẫn UltraViewer; video chỉ hiện khi cửa hàng đã duyệt (quyết định ngày 2026-12-25).

Đã kiểm tra lại cùng lúc trên trình duyệt và bằng test API ngày 24/12/2026, trên bản có mọi thay đổi của đợt 4 (#66). Tiêu chí Zalo chờ cửa hàng có Zalo Official Account (#65).

## 11. Cần chốt thêm

- Đơn quốc tế giao tới những nước nào?
- Số lượng sản phẩm lúc ra mắt, đã có ảnh và thông số chưa?
- Trợ lý AI giữ gói miễn phí của Gemini khi có khách thật (cửa hàng quyết định ngày 23/12/2026); chính sách bảo mật và lời nhắc trong khung chat đã nói Google có thể đọc các cuộc trò chuyện. Chuyển sang gói trả phí hoặc Claude thì phải sửa cả hai (xem mục 9).
- Kho không đồng bộ với phần mềm khác (cửa hàng quyết định ngày 25/12/2026): EShop là nơi duy nhất ghi tồn kho. Nếu sau này cần đồng bộ, sẽ làm bằng cách nhập các lần nhập xuất.
- Những sản phẩm nào có số serial? Giả định tạm dùng cho tới khi cửa hàng xác nhận: mỗi sản phẩm có cài đặt "theo dõi số serial" riêng, và cửa hàng sẽ cho biết sản phẩm nào cần.
- Cửa hàng chọn nhà cung cấp hóa đơn điện tử nào? Giả định tạm dùng cho tới khi cửa hàng xác nhận: hóa đơn điện tử (phần còn lại của QT-08) chờ cửa hàng chọn nhà cung cấp và không nằm trong thiết kế đợt 3 này.
- Giữ bản sao lưu bao nhiêu ngày, và bản để ngoài máy chủ đặt ở đâu?
