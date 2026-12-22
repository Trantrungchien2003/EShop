# Sao lưu và khôi phục EShop

Mỗi ngày, lưu cùng nhau **toàn bộ cơ sở dữ liệu SQL Server** (đơn hàng, khách hàng, sản phẩm, tài khoản…) và **toàn bộ thư mục tải lên** mà API dùng qua `FileStorage:RootPath`. Cơ sở dữ liệu giữ thông tin và đường dẫn. Ảnh, tài liệu và trình điều khiển do nhân viên tải lên nằm trên đĩa. Thiếu một phần có thể khiến sản phẩm mất ảnh hoặc liên kết tải xuống bị hỏng.

**Bản sao có dữ liệu cá nhân. Tuyệt đối không đưa vào kho mã nguồn hoặc chia sẻ.** Áp dụng cả với tệp tạm, bản khôi phục thử và thư mục đồng bộ. Giới hạn người truy cập, mã hóa ổ lưu, giữ riêng cấu hình triển khai và bí mật của API. Script không mã hóa bản sao. Chỉ khôi phục từ nguồn tin cậy vì SHA-256 không phát hiện được người sửa cả tệp lẫn manifest.

## Chọn nơi lưu và lịch

- Mặc định chạy lúc **02:00 theo giờ máy chủ**, giữ **30 ngày**. Cửa hàng cần chốt số ngày và dung lượng. Bản sao SQL dùng COPY_ONLY nên không ảnh hưởng đến lịch sao lưu khác hay mốc sao lưu vi sai.
- Chọn giờ ít giao dịch. Script đếm số dòng từng bảng ngay trước và sau khi sao lưu SQL. Sau đó, script nén thư mục tải lên và đếm tệp trong uploads.tar.gz. Để dữ liệu SQL và tệp tải lên khớp nhau, tạm ngừng mọi thao tác ghi từ trước khi sao lưu cho tới khi xong.
- Dùng riêng một thư mục Destination cho mỗi cơ sở dữ liệu, tách khỏi thư mục tải lên và thư mục SQL. Ưu tiên NAS trên máy khác hoặc thư mục OneDrive / Google Drive có kiểm soát truy cập. Ổ đĩa thứ hai trên cùng máy chỉ giúp khi hỏng một ổ. Cần thêm bản ngoài máy để còn dữ liệu nếu mất cả máy. Kiểm tra đồng bộ khi không đăng nhập, bật lịch sử phiên bản hoặc giữ bản độc lập để tránh mất dữ liệu khi thao tác xóa cũng đồng bộ.
- Script chỉ dọn sau khi đổi tên thư mục thành YYYYMMDD-HHmmss và ghi OK vào backup.log. Script xét hạn theo ngày giờ trong tên, luôn giữ bản vừa tạo và bản hoàn chỉnh mới nhất. Thư mục dạng .YYYYMMDD-HHmmss.partial quá một ngày cũng bị xóa. Script bỏ qua junction và symbolic link. Thư mục OneDrive Files On-Demand vẫn được dọn theo hạn. Không để dữ liệu khác có các tên này ở đích.

## Cài đặt

1. Trên máy Windows chạy SQL Server 2025, kiểm tra có Windows PowerShell 5.1 hoặc PowerShell 7, ScheduledTasks của Windows, sqlcmd.exe (ODBC) trong PATH của tài khoản chạy và tar.exe của Windows trong C:\Windows\System32 (script không dùng tar của Git). Không cần SQL Server Agent, dùng được với Express. Giữ bốn tệp .ps1 cạnh nhau ở đường dẫn cố định, chỉ cho quản trị viên sửa. Mở PowerShell với quyền quản trị tại thư mục chứa script.
2. Dùng đường dẫn tuyệt đối ngoài kho Git. Script từ chối junction và symbolic link ở chính đường dẫn hoặc bất kỳ thư mục cha nào. Với NAS dùng đường dẫn UNC, tránh ổ mạng ánh xạ. Nếu SQL ở máy khác, WorkPath phải trỏ tới cùng nơi cho cả SQL và PowerShell. Mặc định là InstanceDefaultBackupPath. Tạo sẵn và kiểm tra dung lượng.
3. Cấp quyền cho tài khoản chạy tác vụ
   - Có quyền đăng nhập theo lô, đọc script và thư mục tải lên, ghi, đổi tên và xóa ở Destination, đọc và xóa tệp .bak ở WorkPath.
   - Có login SQL Server dùng xác thực Windows, vai trò db_backupoperator và db_datareader trên cơ sở dữ liệu. Nhờ DBA kiểm tra thêm quyền CREATE DATABASE cần cho RESTORE VERIFYONLY. Hai vai trò trên có thể chưa đủ để xác minh bản sao.
   - Riêng tài khoản dịch vụ SQL Server cần đọc và ghi ở WorkPath.
4. Thay các giá trị ví dụ bằng cấu hình thực tế, đặc biệt là thư mục tải lên. Đăng ký hoặc cập nhật lịch bằng lệnh sau.

~~~powershell
.\Register-EShopBackupTask.ps1 -UploadsPath 'D:\ShopFiles' -Destination '\\nas\shop\EShop' -SqlServer 'localhost' -Database 'EShop' -At '02:00' -KeepDays 30 -RunAsUser 'SHOP\backup'
~~~

Nhập mật khẩu khi được hỏi. Bỏ -RunAsUser để dùng SYSTEM, khi đó cần kiểm tra cả quyền truy cập mạng của máy. Với Express có thể dùng -SqlServer '.\SQLEXPRESS'. Tác vụ chạy cả khi đăng xuất và bỏ qua lần kích hoạt mới nếu lần trước chưa xong. Lịch dùng thư mục tạm mặc định của SQL. Nếu cần chỉ định WorkPath hoặc chấp nhận thư mục tải lên trống hay chưa tồn tại, chạy thủ công, ví dụ khi cửa hàng mới mở.

~~~powershell
.\Backup-EShop.ps1 -UploadsPath 'D:\ShopFiles' -Destination '\\nas\shop\EShop' -WorkPath 'D:\SqlBackup' -AllowEmptyUploads
~~~

## Kiểm tra hằng ngày

Trong Task Scheduler, chọn **EShop daily backup**, chọn Run để thử sau khi cài đặt. Kiểm tra Last Run Result bằng 0, dòng OK mới trong backup.log ở Destination và thư mục như 20261222-020000 chứa một tệp .bak, uploads.tar.gz và manifest.json. Kiểm tra cả bản đã đến nơi lưu ngoài máy.

Dòng OK có thêm “counts changed during backup” nếu số dòng thay đổi giữa hai lần đếm. Nếu ghi OK thất bại, script giữ bản vừa hoàn tất, bỏ qua bước dọn và trả mã 1. Nếu dọn thất bại, script giữ bản mới, ghi thêm ERROR với “cleanup failed” và trả mã 1.

Nếu có ERROR, mã 1, thiếu nhật ký hoặc chỉ thấy .partial, kiểm tra quyền, dung lượng, đường dẫn và lịch sử tác vụ. Nếu đích không ghi được, nhật ký cũng có thể không ghi được. Giữ bản tốt gần nhất, kiểm tra cả .bak còn sót ở WorkPath, sửa lỗi rồi chạy lại. Không tự đổi tên .partial.

## Khôi phục thử mỗi tháng

RESTORE VERIFYONLY kiểm tra tệp SQL. Để biết cửa hàng có thể hoạt động lại, mỗi tháng hãy thử trên máy hoặc cơ sở dữ liệu riêng.

1. Chọn thư mục hoàn chỉnh. Dùng tài khoản có quyền tạo và khôi phục cơ sở dữ liệu, đọc các bảng, sao chép và xóa tệp tạm, ghi thư mục tải lên mới. Dịch vụ SQL cần đọc .bak và ghi vào thư mục dữ liệu và nhật ký. Mặc định dùng InstanceDefaultDataPath và InstanceDefaultLogPath. Thêm -DataPath 'D:\SqlData' nếu muốn dùng chung một thư mục có sẵn.
2. Chọn tên cơ sở dữ liệu chưa tồn tại và thư mục thử mới hoặc trống. Không dùng -Replace khi thử. Tên tệp dữ liệu, tệp nhật ký và thư mục container đều có thêm thời điểm khôi phục, ví dụ EShopRestoreTest_20261222-093000.mdf. Trước khi khôi phục, script hỏi SQL Server về từng đường dẫn MOVE. Nếu đã có tệp hoặc thư mục ở đó, script dừng kể cả khi dùng -Replace.

~~~powershell
.\Restore-EShop.ps1 -BackupFolder '\\nas\shop\EShop\20261222-020000' -SqlServer 'localhost' -Database 'EShopRestoreTest' -UploadsPath 'D:\ShopRestoreTest'
$LASTEXITCODE
~~~

3. Yêu cầu mã 0 và toàn bộ cột Match là True cho Products, ProductImages, Orders, OrderItems, Leads và Uploads.
   - Với mỗi bảng, Expected là số dòng sau khi sao lưu SQL (rowCounts). Nếu số dòng trước khi sao lưu (rowCountsBefore) khác số sau, cột Range hiện khoảng cho phép. Số dòng sau khi khôi phục phải nằm trong khoảng này, kể cả hai đầu. Nếu hai số bằng nhau hoặc manifest cũ thiếu rowCountsBefore, số dòng phải khớp đúng với Expected.
   - Với Uploads, số tệp giải nén phải bằng uploadsFileCount trong manifest.
   - Mở thử ảnh và tài liệu, kiểm tra sản phẩm và đơn hàng. Nếu dùng API thử, cô lập với khách thật, tắt gửi thư, thanh toán và xử lý nền (BackgroundJobs__Enabled=false). Khi lệch, ghi nhận lỗi và điều tra trước khi dùng bản này. Lỗi sau khi SQL phục hồi có thể để lại cơ sở dữ liệu hoặc tệp đã giải nén.
4. Ghi kết quả bên dưới. Đóng các kết nối thử, xác nhận đúng máy và đúng tên rồi chạy trong SSMS trên master.

~~~sql
DROP DATABASE [EShopRestoreTest];
~~~

5. Xác nhận API thật không dùng thư mục thử rồi xóa riêng D:\ShopRestoreTest bằng File Explorer. Giữ nguyên bản sao lưu.

## Khôi phục để vận hành lại

1. Dừng API, các tác vụ ghi và đóng kết nối SQL. Giữ riêng dữ liệu hiện tại để có thể quay lại. Chọn bản tốt, lưu ý đơn hàng phát sinh sau thời điểm sao lưu có thể bị mất.
2. Ưu tiên làm theo các bước thử ở trên với tên mới như EShopRecovered và thư mục mới D:\ShopRecovered. Giữ lại dữ liệu vừa khôi phục. Nếu cần ghi đè tên gốc, kiểm tra kỹ máy và đường dẫn rồi dùng lệnh sau. **-Replace cho phép ghi đè cơ sở dữ liệu đang có và bắt buộc khi dùng tên gốc trong manifest**, kể cả khi tên đó chưa tồn tại. Thư mục tải lên vẫn phải mới hoặc trống.

~~~powershell
.\Restore-EShop.ps1 -BackupFolder '\\nas\shop\EShop\20261222-020000' -SqlServer 'localhost' -Database 'EShop' -UploadsPath 'D:\ShopRecovered' -Replace
~~~

3. Chỉ tiếp tục sau khi kiểm tra mã 0 và bảng đối chiếu. Trong cấu hình triển khai API, sửa Server và Database trong chuỗi kết nối đang dùng sang đúng máy và tên vừa phục hồi, ví dụ Database=EShopRecovered hoặc Database=EShop. Đặt biến môi trường FileStorage__RootPath thành D:\ShopRecovered. Kiểm tra tài khoản API có quyền trên cơ sở dữ liệu và quyền đọc ghi thư mục mới.
4. Kiểm tra hàng đợi gửi thư trước khi bật lại tác vụ nền. Khởi động API, kiểm tra đăng nhập, đơn hàng, ảnh và tải tệp. Cập nhật lại lịch sao lưu theo tên và đường dẫn thực tế, kiểm tra lần chạy kế tiếp.

## Đã thử khôi phục

| Ngày | Bản sao lưu đã dùng | Kết quả |
|---|---|---|
| 2026-12-22 | Máy phát triển, SQL Server 2025 (17.0.1000.7). Một CSDL thử dựng riêng: 33 sản phẩm mẫu, 2 ảnh tải lên qua trang quản trị, 1 đơn hàng, 1 yêu cầu báo giá. | Đạt. Mọi cột Match là True. API chạy trên bản khôi phục: đủ 33 sản phẩm, 2 ảnh giống từng byte, nhân viên đăng nhập được, đơn hàng, tra cứu đơn và yêu cầu báo giá còn nguyên. Bản quá 30 ngày và .partial quá một ngày bị xóa đúng. Script từ chối ghi đè tên gốc khi thiếu -Replace, giải nén vào thư mục có tệp, lưu vào kho mã và lưu qua junction trỏ vào kho mã. Đã thử lại sau khi sửa theo review (COPY_ONLY, tên tệp có thời điểm khôi phục, dọn sau khi bản mới xong): đạt. Chưa thử trên máy chủ thật. |
