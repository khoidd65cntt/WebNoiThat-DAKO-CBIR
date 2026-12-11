using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Facebook;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebNoiThat.Data;
using WebNoiThat.Models;

namespace WebNoiThat.Controllers
{
    public class TaiKhoanController : Controller
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _env;

        public TaiKhoanController(AppDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        private int? LayMaNguoiDungHienTai()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idStr, out int id) ? id : null;
        }

        [HttpGet]
        public IActionResult DangNhap(string? returnUrl = null, string? oauthError = null)
        {
            if (User.Identity?.IsAuthenticated == true)
            {
                return RedirectToAction("Index", "Home");
            }
            ViewBag.ReturnUrl = returnUrl;
            ViewBag.OAuthError = oauthError;
            return View();
        }

        [HttpGet]
        public async Task<IActionResult> DangNhapNgoai(string nhaCungCap, string? returnUrl = null)
        {
            string? scheme = nhaCungCap?.Trim().ToLowerInvariant() switch
            {
                "google" => GoogleDefaults.AuthenticationScheme,
                "facebook" => FacebookDefaults.AuthenticationScheme,
                _ => null
            };

            if (scheme == null)
            {
                return RedirectToAction(nameof(DangNhap), new { returnUrl, oauthError = "Nhà cung cấp đăng nhập không hợp lệ." });
            }

            var schemeProvider = HttpContext.RequestServices.GetRequiredService<IAuthenticationSchemeProvider>();
            if (await schemeProvider.GetSchemeAsync(scheme) == null)
            {
                return RedirectToAction(nameof(DangNhap), new
                {
                    returnUrl,
                    oauthError = $"Chưa cấu hình khóa {nhaCungCap} trong appsettings.json."
                });
            }

            var props = new AuthenticationProperties
            {
                RedirectUri = Url.Action(nameof(PhanHoiDangNhapNgoai), "TaiKhoan", new { nhaCungCap, returnUrl })
            };

            return Challenge(props, scheme);
        }

        [HttpGet]
        public async Task<IActionResult> PhanHoiDangNhapNgoai(string nhaCungCap, string? returnUrl = null)
        {
            var result = await HttpContext.AuthenticateAsync("External");
            if (!result.Succeeded || result.Principal == null)
            {
                return RedirectToAction(nameof(DangNhap), new { returnUrl, oauthError = $"Không thể xác thực tài khoản {nhaCungCap}." });
            }

            var principal = result.Principal;
            string? email = principal.FindFirstValue(ClaimTypes.Email);
            string? hoTen = principal.FindFirstValue(ClaimTypes.Name);
            string? providerKey = principal.FindFirstValue(ClaimTypes.NameIdentifier);

            await HttpContext.SignOutAsync("External");

            if (string.IsNullOrWhiteSpace(email))
            {
                if (string.IsNullOrWhiteSpace(providerKey))
                {
                    return RedirectToAction(nameof(DangNhap), new { returnUrl, oauthError = $"Tài khoản {nhaCungCap} không cung cấp email để đăng nhập." });
                }
                email = $"{nhaCungCap.Trim().ToLowerInvariant()}_{providerKey}@social.dako.vn";
            }

            string emailChuan = email.Trim().ToLower();
            var nguoiDung = await _context.NguoiDung
                .FirstOrDefaultAsync(u => u.Email.ToLower() == emailChuan);

            if (nguoiDung == null)
            {
                string tenMacDinh = string.IsNullOrWhiteSpace(hoTen)
                    ? emailChuan.Split('@')[0]
                    : hoTen.Trim();

                nguoiDung = new NguoiDung
                {
                    HoTen = tenMacDinh,
                    Email = emailChuan,
                    MatKhau = MaHoaMatKhau(Guid.NewGuid().ToString("N")),
                    VaiTro = "KhachHang",
                    NgayTao = DateTime.Now
                };

                _context.NguoiDung.Add(nguoiDung);
                await _context.SaveChangesAsync();
            }

            await TaoCookieDangNhap(nguoiDung, true);

            if (!string.IsNullOrWhiteSpace(returnUrl) && Url.IsLocalUrl(returnUrl))
            {
                return LocalRedirect(returnUrl);
            }

            if (nguoiDung.VaiTro == "QuanTri")
            {
                return Redirect("/Admin/Dashboard");
            }

            return RedirectToAction("Index", "Home");
        }

        [HttpPost]
        public async Task<IActionResult> DangNhap(string email, string matKhau, bool ghiNho = false, string? returnUrl = null)
        {
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(matKhau))
            {
                return Json(new { success = false, message = "Vui lòng nhập đầy đủ email và mật khẩu." });
            }

            string emailChuan = email.Trim().ToLower();
            string matKhauMaHoa = MaHoaMatKhau(matKhau);

            var nguoiDung = await _context.NguoiDung
                .FirstOrDefaultAsync(u => u.Email.ToLower() == emailChuan &&
                    (u.MatKhau == matKhauMaHoa || u.MatKhau == matKhau));

            if (nguoiDung == null)
            {
                return Json(new { success = false, message = "Email hoặc mật khẩu không chính xác." });
            }

            await TaoCookieDangNhap(nguoiDung, ghiNho);

            string redirectUrl = "/";
            if (!string.IsNullOrWhiteSpace(returnUrl) && Url.IsLocalUrl(returnUrl))
            {
                redirectUrl = returnUrl;
            }
            else if (nguoiDung.VaiTro == "QuanTri")
            {
                redirectUrl = "/Admin/Dashboard";
            }

            return Json(new
            {
                success = true,
                hoTen = nguoiDung.HoTen,
                vaiTro = nguoiDung.VaiTro,
                redirectUrl
            });
        }

        [HttpPost]
        public async Task<IActionResult> DangKy(string hoTen, string email, string? soDienThoai, string matKhau)
        {
            if (string.IsNullOrWhiteSpace(hoTen) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(matKhau))
            {
                return Json(new { success = false, message = "Vui lòng điền đầy đủ thông tin bắt buộc." });
            }

            if (matKhau.Length < 6)
            {
                return Json(new { success = false, message = "Mật khẩu phải có ít nhất 6 ký tự." });
            }

            string emailChuan = email.Trim().ToLower();
            bool daTonTai = await _context.NguoiDung.AnyAsync(u => u.Email.ToLower() == emailChuan);
            if (daTonTai)
            {
                return Json(new { success = false, message = "Email này đã được sử dụng." });
            }

            var nguoiDung = new NguoiDung
            {
                HoTen = hoTen.Trim(),
                Email = emailChuan,
                SoDienThoai = string.IsNullOrWhiteSpace(soDienThoai) ? null : soDienThoai.Trim(),
                MatKhau = MaHoaMatKhau(matKhau),
                VaiTro = "KhachHang",
                NgayTao = DateTime.Now
            };

            _context.NguoiDung.Add(nguoiDung);
            await _context.SaveChangesAsync();

            return Json(new
            {
                success = true,
                requireLogin = true,
                message = "Đăng ký thành công! Vui lòng đăng nhập để vào tài khoản."
            });
        }

        [HttpPost]
        public async Task<IActionResult> DangNhapMangXaHoi(string nhaCungCap, string email, string? hoTen, string? returnUrl = null)
        {
            if (string.IsNullOrWhiteSpace(email) || !email.Contains('@'))
            {
                return Json(new { success = false, message = "Vui lòng nhập email hợp lệ để tiếp tục." });
            }

            string emailChuan = email.Trim().ToLower();
            var nguoiDung = await _context.NguoiDung
                .FirstOrDefaultAsync(u => u.Email.ToLower() == emailChuan);

            if (nguoiDung == null)
            {
                string tenMacDinh = string.IsNullOrWhiteSpace(hoTen)
                    ? emailChuan.Split('@')[0]
                    : hoTen.Trim();

                nguoiDung = new NguoiDung
                {
                    HoTen = tenMacDinh,
                    Email = emailChuan,
                    MatKhau = MaHoaMatKhau(Guid.NewGuid().ToString("N")),
                    VaiTro = "KhachHang",
                    NgayTao = DateTime.Now
                };

                _context.NguoiDung.Add(nguoiDung);
                await _context.SaveChangesAsync();
            }

            await TaoCookieDangNhap(nguoiDung, true);

            string redirectUrl = "/";
            if (!string.IsNullOrWhiteSpace(returnUrl) && Url.IsLocalUrl(returnUrl))
            {
                redirectUrl = returnUrl;
            }
            else if (nguoiDung.VaiTro == "QuanTri")
            {
                redirectUrl = "/Admin/Dashboard";
            }

            return Json(new
            {
                success = true,
                hoTen = nguoiDung.HoTen,
                nhaCungCap,
                redirectUrl
            });
        }

        [HttpGet]
        public async Task<IActionResult> HoSo(string tab = "thong-tin", string? trangThai = null)
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                return RedirectToAction("DangNhap", new { returnUrl = "/TaiKhoan/HoSo" });
            }

            var nguoiDung = await _context.NguoiDung.FindAsync(userId.Value);
            if (nguoiDung == null)
            {
                return RedirectToAction("DangXuat");
            }

            var tatCaDon = await _context.DonHang
                .Include(d => d.ChiTietDonHangs)
                    .ThenInclude(ct => ct.SanPham)
                        .ThenInclude(sp => sp!.HinhAnhSanPhams)
                .Where(d => d.MaNguoiDung == userId.Value)
                .OrderByDescending(d => d.NgayDat)
                .ToListAsync();

            var donHienThi = string.IsNullOrWhiteSpace(trangThai) || trangThai == "all"
                ? tatCaDon
                : tatCaDon.Where(d => d.TrangThai == trangThai).ToList();

            var danhGiaCuaToi = await _context.DanhGia
                .Include(dg => dg.SanPham)
                    .ThenInclude(sp => sp!.HinhAnhSanPhams)
                .Include(dg => dg.NguoiDung)
                .Where(dg => dg.MaNguoiDung == userId.Value)
                .OrderByDescending(dg => dg.NgayTao)
                .ToListAsync();

            var daDanhGiaKeys = danhGiaCuaToi
                .Select(dg => dg.MaDonHang + "_" + dg.MaSanPham)
                .ToList();

            ViewBag.Tab = tab;
            ViewBag.TrangThai = trangThai ?? "all";
            ViewBag.DonHangs = donHienThi;
            ViewBag.TongDon = tatCaDon.Count;
            ViewBag.TongChiTieu = tatCaDon.Where(d => d.TrangThai != "Đã hủy").Sum(d => d.TongTien);
            ViewBag.DaDanhGia = new HashSet<string>(daDanhGiaKeys);
            ViewBag.DanhGiaCuaToi = danhGiaCuaToi;

            return View(nguoiDung);
        }

        [HttpPost]
        public async Task<IActionResult> GuiDanhGia(int maDonHang, int maSanPham, int soSao, string noiDung, IFormFile? anhDanhGia)
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                return RedirectToAction("DangNhap", new { returnUrl = "/TaiKhoan/HoSo?tab=don-hang" });
            }

            if (soSao < 1 || soSao > 5 || string.IsNullOrWhiteSpace(noiDung))
            {
                TempData["OrderError"] = "Vui lòng chọn số sao (1-5) và nhập nội dung đánh giá.";
                return RedirectToAction("HoSo", new { tab = "don-hang", trangThai = "Hoàn thành" });
            }

            var donHopLe = await _context.DonHang
                .Include(d => d.ChiTietDonHangs)
                .FirstOrDefaultAsync(d =>
                    d.MaDonHang == maDonHang &&
                    d.MaNguoiDung == userId.Value &&
                    d.TrangThai == "Hoàn thành");

            if (donHopLe == null || !donHopLe.ChiTietDonHangs.Any(ct => ct.MaSanPham == maSanPham))
            {
                TempData["OrderError"] = "Bạn chỉ có thể đánh giá sản phẩm thuộc đơn hàng đã hoàn thành.";
                return RedirectToAction("HoSo", new { tab = "don-hang" });
            }

            bool daDanhGia = await _context.DanhGia.AnyAsync(dg =>
                dg.MaNguoiDung == userId.Value &&
                dg.MaDonHang == maDonHang &&
                dg.MaSanPham == maSanPham);

            if (daDanhGia)
            {
                TempData["OrderError"] = "Bạn đã đánh giá sản phẩm này trong đơn hàng rồi.";
                return RedirectToAction("HoSo", new { tab = "danh-gia" });
            }

            string? duongDanAnh = null;
            if (anhDanhGia != null && anhDanhGia.Length > 0)
            {
                var ext = Path.GetExtension(anhDanhGia.FileName).ToLowerInvariant();
                var hopLeExt = new[] { ".jpg", ".jpeg", ".png", ".webp" };
                if (hopLeExt.Contains(ext) && anhDanhGia.Length <= 5 * 1024 * 1024)
                {
                    var thuMuc = Path.Combine(_env.WebRootPath, "uploads", "reviews");
                    Directory.CreateDirectory(thuMuc);
                    var tenFile = $"rv_{userId.Value}_{Guid.NewGuid():N}{ext}";
                    var fullPath = Path.Combine(thuMuc, tenFile);
                    await using var stream = new FileStream(fullPath, FileMode.Create);
                    await anhDanhGia.CopyToAsync(stream);
                    duongDanAnh = "/uploads/reviews/" + tenFile;
                }
            }

            _context.DanhGia.Add(new DanhGia
            {
                MaSanPham = maSanPham,
                MaNguoiDung = userId.Value,
                MaDonHang = maDonHang,
                SoSao = soSao,
                NoiDung = noiDung.Trim(),
                HinhAnh = duongDanAnh,
                TrangThai = "Đã duyệt",
                NgayTao = DateTime.Now
            });

            var nd = await _context.NguoiDung.FindAsync(userId.Value);
            if (nd != null)
            {
                nd.DiemTichLuy += 5;
            }

            await _context.SaveChangesAsync();
            TempData["ReviewSuccess"] = "Đã đăng đánh giá thành công (+5 điểm tích lũy)! Đánh giá của bạn đã hiển thị ngay bên dưới và trên trang sản phẩm.";
            return RedirectToAction("HoSo", new { tab = "danh-gia" });
        }

        [HttpPost]
        public async Task<IActionResult> CapNhatHoSo(string hoTen, string? soDienThoai, string? diaChi)
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                return RedirectToAction("DangNhap", new { returnUrl = "/TaiKhoan/HoSo" });
            }

            if (string.IsNullOrWhiteSpace(hoTen))
            {
                TempData["ProfileError"] = "Họ và tên không được để trống.";
                return RedirectToAction("HoSo", new { tab = "thong-tin" });
            }

            var nguoiDung = await _context.NguoiDung.FindAsync(userId.Value);
            if (nguoiDung == null) return RedirectToAction("DangXuat");

            nguoiDung.HoTen = hoTen.Trim();
            nguoiDung.SoDienThoai = string.IsNullOrWhiteSpace(soDienThoai) ? null : soDienThoai.Trim();
            nguoiDung.DiaChi = string.IsNullOrWhiteSpace(diaChi) ? null : diaChi.Trim();

            await _context.SaveChangesAsync();
            await TaoCookieDangNhap(nguoiDung, true);

            TempData["ProfileSuccess"] = "Đã cập nhật thông tin cá nhân thành công.";
            return RedirectToAction("HoSo", new { tab = "thong-tin" });
        }

        [HttpPost]
        public async Task<IActionResult> DoiMatKhau(string matKhauCu, string matKhauMoi, string xacNhanMatKhau)
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                return RedirectToAction("DangNhap", new { returnUrl = "/TaiKhoan/HoSo?tab=mat-khau" });
            }

            if (string.IsNullOrWhiteSpace(matKhauCu) || string.IsNullOrWhiteSpace(matKhauMoi) || string.IsNullOrWhiteSpace(xacNhanMatKhau))
            {
                TempData["PassError"] = "Vui lòng nhập đầy đủ các trường mật khẩu.";
                return RedirectToAction("HoSo", new { tab = "mat-khau" });
            }

            if (matKhauMoi.Length < 6)
            {
                TempData["PassError"] = "Mật khẩu mới phải có ít nhất 6 ký tự.";
                return RedirectToAction("HoSo", new { tab = "mat-khau" });
            }

            if (matKhauMoi != xacNhanMatKhau)
            {
                TempData["PassError"] = "Xác nhận mật khẩu mới không khớp.";
                return RedirectToAction("HoSo", new { tab = "mat-khau" });
            }

            var nguoiDung = await _context.NguoiDung.FindAsync(userId.Value);
            if (nguoiDung == null) return RedirectToAction("DangXuat");

            string matKhauCuMaHoa = MaHoaMatKhau(matKhauCu);
            if (nguoiDung.MatKhau != matKhauCuMaHoa && nguoiDung.MatKhau != matKhauCu)
            {
                TempData["PassError"] = "Mật khẩu hiện tại không chính xác.";
                return RedirectToAction("HoSo", new { tab = "mat-khau" });
            }

            nguoiDung.MatKhau = MaHoaMatKhau(matKhauMoi);
            await _context.SaveChangesAsync();

            TempData["PassSuccess"] = "Đổi mật khẩu thành công.";
            return RedirectToAction("HoSo", new { tab = "mat-khau" });
        }

        [HttpPost]
        public async Task<IActionResult> HuyDonHang(int maDonHang)
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                return RedirectToAction("DangNhap", new { returnUrl = "/TaiKhoan/HoSo?tab=don-hang" });
            }

            var donHang = await _context.DonHang
                .Include(d => d.ChiTietDonHangs)
                    .ThenInclude(ct => ct.SanPham)
                .FirstOrDefaultAsync(d => d.MaDonHang == maDonHang && d.MaNguoiDung == userId.Value);

            if (donHang == null)
            {
                TempData["OrderError"] = "Không tìm thấy đơn hàng.";
                return RedirectToAction("HoSo", new { tab = "don-hang" });
            }

            if (donHang.TrangThai != "Chờ xác nhận")
            {
                TempData["OrderError"] = "Chỉ có thể hủy đơn hàng đang ở trạng thái Chờ xác nhận.";
                return RedirectToAction("HoSo", new { tab = "don-hang" });
            }

            donHang.TrangThai = "Đã hủy";
            foreach (var ct in donHang.ChiTietDonHangs)
            {
                if (ct.SanPham != null)
                {
                    ct.SanPham.SoLuongTon += ct.SoLuong;
                }
            }

            await _context.SaveChangesAsync();
            TempData["OrderSuccess"] = $"Đã hủy đơn hàng #DK-{1000 + donHang.MaDonHang}.";
            return RedirectToAction("HoSo", new { tab = "don-hang" });
        }

        public async Task<IActionResult> DangXuat()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            HttpContext.Session.Clear();
            return RedirectToAction("Index", "Home");
        }

        public IActionResult TuChoiTruyCap()
        {
            return Content("Bạn không có quyền truy cập trang này.");
        }

        private async Task TaoCookieDangNhap(NguoiDung nguoiDung, bool ghiNho)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, nguoiDung.MaNguoiDung.ToString()),
                new Claim(ClaimTypes.Name, nguoiDung.HoTen),
                new Claim(ClaimTypes.Email, nguoiDung.Email),
                new Claim(ClaimTypes.Role, nguoiDung.VaiTro)
            };

            var claimsIdentity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
            var authProperties = new AuthenticationProperties
            {
                IsPersistent = ghiNho,
                ExpiresUtc = ghiNho ? DateTimeOffset.UtcNow.AddDays(7) : DateTimeOffset.UtcNow.AddHours(2)
            };

            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(claimsIdentity),
                authProperties);
        }

        private static string MaHoaMatKhau(string matKhau)
        {
            byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(matKhau));
            return Convert.ToHexString(bytes);
        }
    }
}