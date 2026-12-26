<div align="center">

# 🛋️ NỘI THẤT DAKO — Website Bán Hàng Hỗ Trợ Tìm Kiếm Sản Phẩm Bằng Hình Ảnh (CBIR)

**Báo cáo Thực tập Tốt nghiệp · Chuyên ngành Công nghệ Phần mềm**  
**Trường Đại học Nha Trang — Khoa Công nghệ Thông tin (2026)**

<br/>

![Giao diện Trang chủ Nội Thất DAKO](docs/images/storefront/home.png)

</div>

---

## 📑 Mục lục

1. [Thông tin đề tài](#1-thông-tin-đề-tài)
2. [Tổng quan & Mục tiêu](#2-tổng-quan--mục-tiêu)
3. [Công nghệ sử dụng](#3-công-nghệ-sử-dụng)
4. [Phân tích & Thiết kế hệ thống](#4-phân-tích--thiết-kế-hệ-thống)
   - [Sơ đồ phân cấp chức năng (BFD)](#41-sơ-đồ-phân-cấp-chức-năng-bfd)
   - [Sơ đồ luồng dữ liệu (DFD)](#42-sơ-đồ-luồng-dữ-liệu-dfd)
   - [Kiến trúc tổng thể hệ thống](#43-kiến-trúc-tổng-thể-hệ-thống)
   - [Thiết kế cơ sở dữ liệu (ERD)](#44-thiết-kế-cơ-sở-dữ-liệu-erd)
5. [Module Tìm kiếm sản phẩm bằng hình ảnh (CBIR)](#5-module-tìm-kiếm-sản-phẩm-bằng-hình-ảnh-cbir)
6. [Tính năng & Giao diện hệ thống](#6-tính-năng--giao-diện-hệ-thống)
7. [Kiểm thử & Đánh giá thực nghiệm](#7-kiểm-thử--đánh-giá-thực-nghiệm)
8. [Cấu trúc thư mục dự án](#8-cấu-trúc-thư-mục-dự-án)
9. [Hướng dẫn cài đặt & Khởi chạy](#9-hướng-dẫn-cài-đặt--khởi-chạy)
10. [Tài khoản kiểm thử mặc định](#10-tài-khoản-kiểm-thử-mặc-định)
11. [Hạn chế & Hướng phát triển](#11-hạn-chế--hướng-phát-triển)

---

## 1. Thông tin đề tài

| Hạng mục | Chi tiết |
| :--- | :--- |
| **Tên đề tài** | Xây dựng website bán hàng hỗ trợ tìm kiếm sản phẩm bằng hình ảnh |
| **Thương hiệu hệ thống** | Website Nội Thất **DAKO** (`WebNoiThat_CBIR`) |
| **Sinh viên thực hiện** | **Đỗ Đăng Khôi** — MSSV: `65131510` — Lớp: `65.CNTT-2` |
| **Giáo viên hướng dẫn** | **ThS.GV. Nguyễn Thị Hương Lý** |
| **Đơn vị thực tập** | Khoa Công nghệ Thông tin — Trường Đại học Nha Trang |
| **Năm học** | 2026 |

---

## 2. Tổng quan & Mục tiêu

Đối với ngành hàng giàu tính trực quan như **đồ nội thất**, việc tìm kiếm thuần túy bằng từ khóa thường gây khó khăn khi khách hàng chỉ có hình ảnh mẫu mà không rõ tên gọi, chất liệu hay phong cách thiết kế.

Dự án **Nội Thất DAKO** giải quyết trực tiếp bài toán này bằng cách xây dựng một hệ thống thương mại điện tử hoàn chỉnh tích hợp nội bộ kỹ thuật **Tìm kiếm hình ảnh dựa trên nội dung (Content-Based Image Retrieval — CBIR)**:

- **Vận hành độc lập, gọn nhẹ trên CPU:** Chạy mô hình học sâu **MobileNetV2 (ONNX)** ngay trong ứng dụng ASP.NET Core MVC (không cần tách dịch vụ Python hay GPU chuyên dụng).
- **Xếp hạng Top-K theo độ tương đồng vector:** Không phân loại cứng theo danh mục; kết hợp đa đặc trưng thị giác **MobileNetV2 + HOG + HSV (1.320 chiều chuẩn hóa L2)** và so khớp Cosine chính xác trong RAM.
- **Quy mô dữ liệu thực nghiệm:** 100 sản phẩm nội thất thuộc 05 nhóm danh mục chính với 115 ảnh đa góc chụp/đa bối cảnh, đi kèm bộ **50 ảnh truy vấn kiểm thử** (`TestQueries/`) thuộc 04 nhóm điều kiện biến đổi thực tế.
- **Đầy đủ nghiệp vụ thương mại điện tử:** Tách biệt phân hệ **Khách hàng (Storefront)** và phân hệ **Quản trị viên (`DAKO Admin`)**, hỗ trợ thanh toán COD & VietQR, ưu đãi 3 tầng, gửi email xác nhận và đăng nhập Google / Facebook OAuth 2.0.

---

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ / Thư viện | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| **Backend & Web** | ASP.NET Core MVC (C# / .NET 8) | Xây dựng mô hình MVC tách biệt Storefront và `Areas/Admin`, xác thực Cookie + Google/Facebook OAuth 2.0 |
| **Frontend** | HTML5, CSS3, JavaScript, Bootstrap | Giao diện cửa hàng Nội Thất DAKO Responsive, khung tải ảnh CBIR và DAKO Admin Dashboard |
| **Cơ sở dữ liệu** | Microsoft SQL Server + Entity Framework Core | Quản lý 08 bảng nghiệp vụ (`QLBanHangNoiThat_CBIR`) kèm ràng buộc toàn vẹn và khóa ngoại |
| **AI / Thị giác máy tính** | `Microsoft.ML.OnnxRuntime`, `SixLabors.ImageSharp`, MobileNetV2 (`mobilenetv2-12.onnx`) | Tiền xử lý ảnh, trích xuất đa đặc trưng (Semantic + HOG + HSV), lưu chỉ mục JSON và tính Cosine Similarity |
| **Lưu trữ cục bộ** | `cbir-vectors.json`, `dako-admin-extra.json` | Cache kho vector đặc trưng đồng bộ gia tăng qua `LastWriteTicks` và cấu hình vận hành mở rộng |
| **Công cụ phát triển** | Visual Studio 2022, SSMS, Git & GitHub | Lập trình, quản trị CSDL, kiểm thử và quản lý phiên bản |

---

## 4. Phân tích & Thiết kế hệ thống

### 4.1. Sơ đồ phân cấp chức năng (BFD)

Hệ thống được phân rã thành **06 nhóm chức năng chính** gồm 18 chức năng chi tiết: Quản lý tài khoản, Quản lý danh mục & sản phẩm, Tìm kiếm & Hiển thị SP, Giỏ hàng & Đặt hàng, Quản lý đơn hàng và Thống kê & Báo cáo.

![Sơ đồ phân cấp chức năng BFD](docs/images/diagrams/bfd.png)

### 4.2. Sơ đồ luồng dữ liệu (DFD)

#### Hình 3.2 — DFD chức năng Tìm kiếm sản phẩm bằng hình ảnh (CBIR)

![DFD Tìm kiếm sản phẩm bằng hình ảnh](docs/images/diagrams/dfd-cbir.png)

- **Luồng chính:** Khách hàng tải ảnh truy vấn (`F1`) → kiểm tra định dạng `.jpg/.jpeg/.png/.webp` & dung lượng `≤ 10 MB` (`F2`) → `CbirService` trích xuất vector 1.320 chiều (`F3`) → so khớp Cosine với 115 vector nạp trong RAM từ `cbir-vectors.json` (`F4`) → gom nhóm theo `MaSanPham` lấy Top-K (`F5`) → truy vấn chi tiết từ SQL Server (`F6`) → hiển thị kết quả kèm `%` độ khớp (`F7`).

#### Hình 3.3 — DFD chức năng Quản lý sản phẩm và đồng bộ hình ảnh (Admin)

![DFD Quản lý sản phẩm và hình ảnh](docs/images/diagrams/dfd-admin-product.png)

- **Luồng chính:** Quản trị viên nhập thông tin & ảnh sản phẩm (`F1`) → lưu tệp vào `wwwroot/uploads/products/` và ghi bảng `SanPham`, `HinhAnhSanPham` (`F2`, `F3`) → phát hiện ảnh mới/thay đổi qua `LastWriteTicks` chuyển sang `CbirService` (`F4`) → trích xuất vector 1.320 chiều chuẩn hóa L2 (`F5`) → cập nhật `cbir-vectors.json` (`F6`) và đánh dấu `DaTrichXuatVector = 1` (`F7`).

#### Hình 3.4 — DFD chức năng Đặt hàng và Quản lý đơn hàng

![DFD Đặt hàng và Quản lý đơn hàng](docs/images/diagrams/dfd-order.png)

- **Luồng chính:** Khách hàng gửi giỏ hàng, địa chỉ, mã giảm giá & điểm thưởng (`F1`) → kiểm tra hạng thành viên, voucher và trừ `DiemTichLuy` (`F2`) → kiểm tra `HienThi` và trừ `SoLuongTon` (`F3`) → lưu `DonHang` & `ChiTietDonHang` đóng băng đơn giá (`F4`) → thông báo mã đơn `#DK-xxxx` & gửi email (`F5`). Quản trị viên duyệt/chuyển trạng thái đơn hàng (`F6`–`F8`).

### 4.3. Kiến trúc tổng thể hệ thống

![Sơ đồ kiến trúc tổng thể hệ thống](docs/images/diagrams/architecture.png)

### 4.4. Thiết kế cơ sở dữ liệu (ERD)

Cơ sở dữ liệu **`QLBanHangNoiThat_CBIR`** gồm **08 bảng quan hệ** trên SQL Server (`NguoiDung`, `DanhMuc`, `SanPham`, `HinhAnhSanPham`, `DonHang`, `ChiTietDonHang`, `YeuThich`, `DanhGia`) kết hợp cùng 02 tệp lưu trữ JSON cục bộ (`App_Data/cbir-vectors.json` và `App_Data/dako-admin-extra.json`).

![Sơ đồ thực thể kết hợp ERD](docs/images/diagrams/erd.png)

---

## 5. Module Tìm kiếm sản phẩm bằng hình ảnh (CBIR)

![Luồng xử lý Module CbirService](docs/images/diagrams/cbir-pipeline.png)

Module được cài đặt trực tiếp trong `Services/CbirService.cs` theo 2 pha **Lập chỉ mục ngoại tuyến (Offline Indexing)** và **Truy vấn trực tuyến (Online Querying)**:

1. **Tiền xử lý giữ tỷ lệ khung hình:** Tự động xoay ảnh (`AutoOrient`), tính màu trung bình 4 cạnh viền và thu phóng về `224 × 224` bằng chế độ đệm viền (`ResizeMode.Pad`) để không làm méo kiểu dáng đồ nội thất.
2. **Trích xuất đa đặc trưng (1.320 chiều chuẩn hóa L2):**
   - **Ngữ nghĩa — MobileNetV2 ONNX (1.000 chiều · trọng số `0,55`):** Chuẩn hóa theo ImageNet, suy luận bằng `OnnxRuntime`, lọc thưa Top-30 chiều kích hoạt nổi bật (`v >= maxVal - 8.0`, lũy thừa `v^1.2`) rồi chuẩn hóa L2.
   - **Hình dáng biên cạnh — HOG (128 chiều · trọng số `0,30`):** Chuyển ảnh xám `64 × 64`, chia lưới `4 × 4` ô × `8` bin góc hướng `[0°, 180°)` (lọc nhiễu biên `M < 8`).
   - **Màu sắc vật liệu — HSV vùng trung tâm (192 chiều · trọng số `0,15`):** Chỉ quét vùng tâm `18%–82%` để giảm nhiễu phông nền, lượng tử hóa `12 Hue × 4 Saturation × 4 Value` và giảm trọng số nền trắng sáng xuống `0,25`.
3. **Tổng hợp độ tương đồng Cosine & Xếp hạng Top-K:**
   ```text
   S(q, d) = 0.55 × Cosine(Embedding_q, Embedding_d)
           + 0.30 × Cosine(HOG_q, HOG_d)
           + 0.15 × Cosine(HSV_q, HSV_d)
   ```
   Gộp kết quả theo `MaSanPham` (giữ điểm cao nhất cho các sản phẩm có nhiều góc chụp), lọc trùng ảnh và trả về nhóm khớp chính xác (`≥ 95%`) hoặc Top-12 sản phẩm tương đồng nhất.
4. **Đồng bộ chỉ mục gia tăng (Incremental Indexing):** Lưu dấu thời gian `LastWriteTicks` và `Version = 3` trong `App_Data/cbir-vectors.json` — khi Admin thêm hoặc thay ảnh mới, hệ thống chỉ trích xuất đúng ảnh vừa thay đổi thay vì chạy lại toàn bộ kho ảnh.

---

## 6. Tính năng & Giao diện hệ thống

### 6.1. Tìm kiếm sản phẩm bằng hình ảnh (CBIR)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/storefront/cbir-upload.png" alt="Tải ảnh tìm kiếm"/><br/>
      <sub><b>Tải / dán / kéo thả ảnh truy vấn</b> (hỗ trợ JPG, PNG, WebP ≤ 10 MB)</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/storefront/cbir-result.png" alt="Kết quả tìm kiếm CBIR"/><br/>
      <sub><b>Trang kết quả tìm kiếm AI</b> kèm % độ khớp và thời gian quét</sub>
    </td>
  </tr>
</table>

### 6.2. Phân hệ Khách hàng (Storefront DAKO)

- Duyệt sản phẩm theo **05 danh mục nội thất**, tìm kiếm từ khóa, lọc theo khoảng giá, sắp xếp và phân trang 12 sản phẩm/trang.
- Xem chi tiết sản phẩm đa góc chụp, chọn biến thể màu sắc/kích thước, tham khảo **đánh giá công khai của người mua trước** (tổng điểm sao, lọc theo mức sao, bình luận, hình ảnh thực tế), thêm vào yêu thích và gửi đánh giá sau khi đơn hàng **Hoàn thành**.
- Giỏ hàng kiểm tra ràng buộc tồn kho `SoLuongTon` theo thời gian thực; thanh toán **COD** hoặc **Chuyển khoản VietQR (Agribank)** kèm gửi email xác nhận đơn qua SMTP.
- **Ưu đãi 3 tầng nối tiếp:** Chiết khấu hạng thành viên (VIP `-5%` từ 30 triệu, Thân thiết `-3%` từ 10 triệu) → Mã giảm giá (`DAKOFREE`, `NOITHAT10`, `VIP20`) → Quy đổi điểm tích lũy (`1 điểm = 1.000đ`).
- Xác thực tài khoản cục bộ (mã hóa mật khẩu) kết hợp đăng nhập **Google / Facebook OAuth 2.0**.

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/images/storefront/login.png" alt="Đăng nhập tài khoản"/><br/><sub>Đăng nhập tài khoản (cục bộ & Google/Facebook OAuth)</sub></td>
    <td width="50%" align="center"><img src="docs/images/storefront/register.png" alt="Đăng ký tài khoản"/><br/><sub>Đăng ký tài khoản khách hàng mới</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/storefront/catalog.png" alt="Danh mục sản phẩm"/><br/><sub>Danh mục & Bộ lọc sản phẩm</sub></td>
    <td width="50%" align="center"><img src="docs/images/storefront/product-detail.png" alt="Chi tiết sản phẩm"/><br/><sub>Chi tiết sản phẩm</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/storefront/product-reviews.png?v=2" alt="Đánh giá công khai sản phẩm"/><br/><sub>Đánh giá công khai chất lượng sản phẩm</sub></td>
    <td width="50%" align="center"><img src="docs/images/storefront/cart.png" alt="Giỏ hàng"/><br/><sub>Giỏ hàng</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/storefront/checkout.png" alt="Thông tin đơn hàng"/><br/><sub>Thông tin giao hàng & áp dụng ưu đãi</sub></td>
    <td width="50%" align="center"><img src="docs/images/storefront/vietqr.png" alt="Thanh toán VietQR"/><br/><sub>Xác nhận thanh toán VietQR</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/storefront/order-success.png" alt="Đặt hàng thành công"/><br/><sub>Đặt hàng thành công</sub></td>
    <td width="50%" align="center"><img src="docs/images/storefront/order-history.png" alt="Lịch sử đặt hàng"/><br/><sub>Lịch sử đặt hàng</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/storefront/my-reviews.png" alt="Đánh giá của tôi"/><br/><sub>Lịch sử đánh giá của khách hàng</sub></td>
    <td width="50%" align="center"><img src="docs/images/storefront/wishlist.png" alt="Danh sách yêu thích"/><br/><sub>Danh sách sản phẩm yêu thích</sub></td>
  </tr>
</table>

### 6.3. Phân hệ Quản trị (`Areas/Admin` — DAKO Admin)

- **Tổng quan & Cảnh báo kho tức thì:** Thống kê doanh thu, lãi gộp `(DonGia - GiaNhap) × SoLuong`, đơn hàng, cảnh báo hàng sắp hết (`SoLuongTon ≤ 5`) và hàng tồn đọng (`≥ 20`).
- **Quản lý nghiệp vụ cốt lõi:** CRUD Danh mục, Sản phẩm & đồng bộ ảnh CBIR tự động, duyệt & chuyển trạng thái Đơn hàng (hỗ trợ xuất CSV), quản lý Khách hàng, kiểm duyệt & phản hồi Đánh giá.
- **Vận hành mở rộng:** Phân tích số liệu kinh doanh, theo dõi Mục tiêu KPI, bảng Kế hoạch & Lộ trình (Kanban 5 cột), Lịch vận hành & Sự kiện, Gói dịch vụ Thiết kế & Thi công, Mã giảm giá & Khuyến mãi.

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/admin/dashboard.png" alt="DAKO Admin Dashboard"/><br/>
      <sub><b>Tổng quan DAKO Admin</b> & Cảnh báo tồn kho tức thì</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/admin/analytics.png" alt="Phân tích kinh doanh"/><br/>
      <sub><b>Phân tích kinh doanh</b> & Biểu đồ doanh thu theo ngày</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/admin/products.png" alt="Quản lý Sản phẩm"/><br/><sub>Quản lý Sản phẩm & Đồng bộ ảnh CBIR</sub></td>
    <td width="50%" align="center"><img src="docs/images/admin/categories.png" alt="Quản lý Danh mục"/><br/><sub>Quản lý Danh mục</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/admin/orders.png" alt="Quản lý Đơn hàng"/><br/><sub>Quản lý Đơn hàng & Xuất CSV</sub></td>
    <td width="50%" align="center"><img src="docs/images/admin/customers.png" alt="Danh sách Khách hàng"/><br/><sub>Danh sách Khách hàng & Hạng thành viên</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/admin/reviews.png" alt="Đánh giá khách hàng"/><br/><sub>Kiểm duyệt & Phản hồi Đánh giá</sub></td>
    <td width="50%" align="center"><img src="docs/images/admin/goals.png" alt="Mục tiêu kinh doanh"/><br/><sub>Mục tiêu kinh doanh (KPI)</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/admin/kanban.png" alt="Kế hoạch Kanban"/><br/><sub>Kế hoạch & Lộ trình (Kanban 5 cột)</sub></td>
    <td width="50%" align="center"><img src="docs/images/admin/calendar.png" alt="Lịch vận hành"/><br/><sub>Lịch vận hành & Sự kiện</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/images/admin/plans.png" alt="Gói dịch vụ"/><br/><sub>Gói dịch vụ Thiết kế & Thi công</sub></td>
    <td width="50%" align="center"><img src="docs/images/admin/coupons.png" alt="Mã giảm giá"/><br/><sub>Mã giảm giá & Khuyến mãi</sub></td>
  </tr>
</table>

---

## 7. Kiểm thử & Đánh giá thực nghiệm

### 7.1. Cấu trúc bộ dữ liệu hình ảnh sản phẩm (100 sản phẩm · 115 ảnh)

| Nhóm dữ liệu ảnh | Phạm vi `MaHinhAnh` | Số bản ghi | Đặc điểm |
| :--- | :---: | :---: | :--- |
| Ảnh sản phẩm đa góc chụp | `1 – 33` | 33 | 15 sản phẩm có 2 góc chụp (`-1`, `-2`) + 3 ảnh đơn, khung vuông (`AspectRatio = 1.0`) |
| Ảnh nội thất đặt tên theo mẫu | `34 – 48` | 15 | Ảnh chụp thực tế giường, tủ quần áo, hệ tủ cánh kính LED, sofa (`0.75 – 1.43`) |
| Bộ sưu tập mở rộng (`online_1..35`) | `49 – 115` | 67 | Ảnh đa bối cảnh phòng thật, ánh sáng tự nhiên & đèn nội thất (`0.56 – 1.78`) |
| **Tổng cộng** | **`1 – 115`** | **115** | **100% liên kết SQL Server & lập chỉ mục vector v3** |

### 7.2. Đánh giá hiệu quả tìm kiếm CBIR trên 50 ảnh kiểm thử (04 điều kiện thực tế)

| Nhóm điều kiện ảnh truy vấn | Số ảnh test | Precision@5 (P@5) | Hit Rate@1 (HR@1) | Hit Rate@5 (HR@5) | Thời gian TB (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 1. Thay đổi góc chụp | 15 | 57,3% | 93,3% | 100,0% | 119,5 |
| 2. Thay đổi kích thước / cắt cúp | 10 | 64,0% | 100,0% | 100,0% | 81,1 |
| 3. Thay đổi ánh sáng / màu sắc | 10 | 74,0% | 100,0% | 100,0% | 112,3 |
| 4. Nền thực tế phức tạp | 15 | 49,3% | 80,0% | 86,7% | 81,9 |
| **Trung bình toàn tập** | **50** | **59,6%** | **92,0%** | **96,0%** | **99,1** |

### 7.3. So sánh đơn đặc trưng MobileNetV2 và kết hợp đa đặc trưng

| Phương pháp trích xuất đặc trưng | Số chiều vector | Precision@5 | Hit Rate@5 | Thời gian TB (ms) |
| :--- | :---: | :---: | :---: | :---: |
| Chỉ dùng MobileNetV2 (ONNX) | 1.000 | 67,6% | 94,0% | 99,0 |
| **MobileNetV2 + HOG + HSV (Hệ thống đề tài)** | **1.320** | **59,6%** | **96,0%** | **99,1** |

> **Nhận xét nhanh:** Kết hợp thêm HOG và HSV giúp nâng **Hit Rate@5 từ 94,0% lên 96,0%** trong khi chi phí thời gian gần như không đổi (`+0,1 ms`, đạt **~99,1 ms/truy vấn** trên CPU phổ thông, vượt xa mục tiêu `< 3 giây`).

### 7.4. Kết quả kiểm thử chức năng nghiệp vụ (`10/10 Đạt`)

| Mã TC | Chức năng kiểm thử | Kết quả mong đợi | Trạng thái |
| :---: | :--- | :--- | :---: |
| `TC01` | Đăng ký & Đăng nhập tài khoản | Tạo tài khoản, mã hóa mật khẩu, hỗ trợ Google/Facebook OAuth, phân đúng quyền `KhachHang` | ✅ Đạt |
| `TC02` | Xem danh mục & lọc sản phẩm | Lọc đúng theo 05 danh mục, khoảng giá, từ khóa; tải trang `< 2 giây` | ✅ Đạt |
| `TC03` | Tìm kiếm CBIR — ảnh hợp lệ | Trả về Top-K sản phẩm tương đồng kèm `%` độ khớp, không trùng sản phẩm | ✅ Đạt |
| `TC04` | Tìm kiếm CBIR — tệp không hợp lệ | Từ chối `.txt`/`.pdf` hoặc ảnh `> 10 MB` và báo lỗi rõ ràng | ✅ Đạt |
| `TC05` | Quản lý giỏ hàng & mã giảm giá | Cập nhật tổng tiền và mức giảm theo mã `DAKOFREE` / `NOITHAT10` | ✅ Đạt |
| `TC06` | Đặt hàng & kiểm tra tồn kho | Chặn vượt `SoLuongTon`; lưu `DonHang` + `ChiTietDonHang`, trừ kho & gửi email | ✅ Đạt |
| `TC07` | Phân quyền trang quản trị | Chặn `KhachHang` truy cập `/Admin`; chỉ cho phép vai trò `QuanTri` | ✅ Đạt |
| `TC08` | Thêm sản phẩm & đồng bộ CBIR | Lưu ảnh `/uploads/products/`, ghi SQL, cập nhật `cbir-vectors.json` & `DaTrichXuatVector = 1` | ✅ Đạt |
| `TC09` | Quản lý trạng thái đơn hàng | Chuyển `Chờ xác nhận → Đang giao hàng → Hoàn thành` & đồng bộ KPI Dashboard | ✅ Đạt |
| `TC10` | Quản trị mở rộng Admin | Duyệt/phản hồi đánh giá, bật/tắt coupon, kéo thả Kanban, thêm lịch sự kiện ổn định | ✅ Đạt |

---

## 8. Cấu trúc thư mục dự án

```text
WebNoiThat-DAKO-CBIR/
├── SQLQueryNoiThat.sql                 # Kịch bản tạo CSDL QLBanHangNoiThat_CBIR (8 bảng + 100 SP + 115 ảnh)
├── WebNoiThat.sln                      # Tệp giải pháp Visual Studio 2022
├── TestQueries/                        # Bộ 50 ảnh kiểm thử định lượng CBIR
│   ├── 1_GocChup/                      #   15 ảnh thay đổi góc chụp
│   ├── 2_CatCup/                       #   10 ảnh cắt cúp / đổi kích thước
│   ├── 3_AnhSang/                      #   10 ảnh thay đổi ánh sáng / màu sắc
│   └── 4_NenPhucTap/                   #   15 ảnh nền phòng thực tế phức tạp
├── docs/images/                        # Sơ đồ phân tích & ảnh chụp giao diện cho README
└── WebNoiThat_CBIR/
    ├── Areas/Admin/                    # Phân hệ Quản trị (DashboardController, Views DAKO Admin)
    ├── Controllers/                    # Home, GioHang, TaiKhoan, TimKiemAnh
    ├── Data/AppDbContext.cs            # Entity Framework Core DbContext
    ├── Models/                         # 08 Entity CSDL + 03 ViewModel
    ├── Services/CbirService.cs         # Module CBIR (MobileNetV2 ONNX + HOG + HSV + Cosine)
    ├── App_Data/
    │   ├── models/mobilenetv2-12.onnx  # Mô hình học sâu tiền huấn luyện
    │   ├── cbir-vectors.json           # Kho chỉ mục 115 vector đặc trưng (Version 3)
    │   └── dako-admin-extra.json       # Cấu hình coupon, gói dịch vụ, KPI, Kanban, lịch sự kiện
    ├── Views/                          # Giao diện Razor phía khách hàng
    ├── wwwroot/                        # CSS, JS, mã VietQR & uploads/products/ (115 ảnh SP)
    ├── appsettings.Example.json        # Tệp cấu hình mẫu (đã ẩn khóa bảo mật)
    └── Program.cs                      # Khởi tạo ứng dụng, DI, Cookie Auth & OAuth 2.0
```

---

## 9. Hướng dẫn cài đặt & Khởi chạy

### Yêu cầu môi trường
- **Hệ điều hành:** Windows 10 / 11 (chạy mượt trên CPU phổ thông, không cần GPU rời).
- **Công cụ lập trình:** [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) và Visual Studio 2022 (hoặc .NET CLI).
- **Cơ sở dữ liệu:** Microsoft SQL Server & SQL Server Management Studio (SSMS).

### Các bước triển khai

**Bước 1 — Clone kho mã nguồn:**
```bash
git clone [https://github.com/khoidd65cntt/WebNoiThat-DAKO-CBIR.git](https://github.com/khoidd65cntt/WebNoiThat-DAKO-CBIR.git)
cd WebNoiThat-DAKO-CBIR
```

**Bước 2 — Khởi tạo cơ sở dữ liệu:**
1. Mở **SQL Server Management Studio (SSMS)** và kết nối tới SQL Server cục bộ.
2. Mở tệp `SQLQueryNoiThat.sql` và nhấn **Execute (`F5`)** để tạo tự động CSDL `QLBanHangNoiThat_CBIR` cùng 08 bảng, ràng buộc và dữ liệu mẫu (05 danh mục, 100 sản phẩm, 115 ảnh).

**Bước 3 — Cấu hình tệp `appsettings.json`:**
Sao chép `WebNoiThat_CBIR/appsettings.Example.json` thành `WebNoiThat_CBIR/appsettings.json` và chỉnh `Server` theo máy của bạn (mặc định `.\SQLEXPRESS`):
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.\\SQLEXPRESS;Database=QLBanHangNoiThat_CBIR;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "EmailSettings": {
    "Email": "your-email@gmail.com",
    "AppPassword": "DIEN_APP_PASSWORD_GMAIL",
    "DisplayName": "Nội Thất DAKO"
  },
  "Authentication": {
    "Google": {
      "ClientId": "DIEN_GOOGLE_CLIENT_ID",
      "ClientSecret": "DIEN_GOOGLE_CLIENT_SECRET"
    },
    "Facebook": {
      "AppId": "DIEN_FACEBOOK_APP_ID",
      "AppSecret": "DIEN_FACEBOOK_APP_SECRET"
    }
  }
}
```
> *Lưu ý: Tệp `appsettings.json` được loại trừ trong `.gitignore` để bảo mật thông tin Email và khóa OAuth.*

**Bước 4 — Kiểm tra tài nguyên AI và khởi chạy ứng dụng:**
Đảm bảo các tệp `App_Data/models/mobilenetv2-12.onnx`, `App_Data/cbir-vectors.json`, `App_Data/dako-admin-extra.json` và thư mục `wwwroot/uploads/products/` có mặt đầy đủ, sau đó mở `WebNoiThat.sln` nhấn **`F5`** hoặc chạy bằng CLI:
```bash
cd WebNoiThat_CBIR
dotnet restore
dotnet run
```

---

## 10. Tài khoản kiểm thử mặc định

| Phân quyền | Email / Tài khoản | Mật khẩu |
| :--- | :--- | :--- |
| **Quản trị viên (`QuanTri`)** | `dako@gmail.com` | `0246813579` |
| **Khách hàng (`KhachHang`)** | `dung@gmail.com` | `0123456` |

---

## 11. Hạn chế & Hướng phát triển

- **Cắt vùng đối tượng (Crop) & tách nền thông minh:** Cho phép người dùng khoanh vùng sản phẩm hoặc tích hợp mô hình phát hiện vật thể nhẹ (YOLOv8 ONNX) nhằm khắc phục nhiễu nền ở nhóm ảnh bối cảnh phức tạp (hiện đạt `HR@1 = 80,0%`, `P@5 = 49,3%`).
- **Nâng cấp mô hình đa phương thức:** Nghiên cứu ứng dụng **CLIP** / **SigLIP** (ONNX lượng tử hóa) để nâng cao độ chính xác kiểu dáng, chất liệu và hỗ trợ tìm kiếm kết hợp ảnh + văn bản.
- **Mở rộng quy mô dữ liệu & chỉ mục ANN:** Mở rộng lên 500–2.000 sản phẩm đa góc chụp và áp dụng tìm kiếm gần đúng **HNSW** khi kho vector tăng lên hàng chục nghìn ảnh.
- **Chuẩn hóa lưu trữ & thanh toán tự động:** Chuyển dữ liệu `dako-admin-extra.json` vào SQL Server và tích hợp webhook tự động xác nhận chuyển khoản VietQR.

---

<div align="center">
  <sub>Thực hiện bởi <b>Đỗ Đăng Khôi</b> · Khoa Công nghệ Thông tin, Trường Đại học Nha Trang · 2026</sub>
</div>
