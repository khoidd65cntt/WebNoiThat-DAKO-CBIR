# Nội Thất DAKO — Website Bán Hàng Hỗ Trợ Tìm Kiếm Bằng Hình Ảnh (CBIR)

Đồ án Thực tập Tốt nghiệp — Khoa Công nghệ Thông tin, Trường Đại học Nha Trang.
- **Sinh viên thực hiện:** Đỗ Đăng Khôi (MSSV: 65131510)
- **Giáo viên hướng dẫn:** ThS.GV. Nguyễn Thị Hương Lý

## Công nghệ sử dụng
- **Backend:** ASP.NET Core MVC (.NET 8), Entity Framework Core
- **Cơ sở dữ liệu:** Microsoft SQL Server (QLBanHangNoiThat_CBIR)
- **AI Tìm kiếm hình ảnh (CBIR):** Microsoft.ML.OnnxRuntime + MobileNetV2 (mobilenetv2-12.onnx) kết hợp HSV và độ tương đồng Cosine
- **Xác thực:** Cookie Authentication, Google & Facebook OAuth 2.0
- **Giao diện quản trị:** Admin Dashboard v7 (Glassy UI)

## Hướng dẫn cài đặt và chạy dự án
1. Clone repository: git clone https://github.com/khoidd65cntt/WebNoiThat-DAKO-CBIR.git
2. Khôi phục cơ sở dữ liệu QLBanHangNoiThat_CBIR trên SQL Server.
3. Đổi tên WebNoiThat/appsettings.Example.json thành WebNoiThat/appsettings.json và cập nhật ConnectionStrings cùng khóa OAuth/Email.
4. Đảm bảo file model AI nằm tại WebNoiThat/App_Data/models/mobilenetv2-12.onnx.
5. Mở file .sln bằng Visual Studio 2022 và nhấn F5 để chạy.
