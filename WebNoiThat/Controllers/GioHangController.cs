using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebNoiThat.Data;
using WebNoiThat.Models;

namespace WebNoiThat.Controllers
{
    public class GioHangController : Controller
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _env;
        private const string CART_KEY = "DAKO_CART";
        private const string PENDING_KEY = "DAKO_PENDING_CHECKOUT";

        public GioHangController(AppDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        private string ExtraDataPath => Path.Combine(_env.ContentRootPath, "App_Data", "dako-admin-extra.json");

        private class PendingCheckout
        {
            public string TenNguoiNhan { get; set; } = string.Empty;
            public string SoDienThoaiNhan { get; set; } = string.Empty;
            public string DiaChiGiaoHang { get; set; } = string.Empty;
            public string PhuongThuc { get; set; } = "BankQR";
            public string MaThamChieu { get; set; } = string.Empty;
            public string? MaGiamGia { get; set; }
            public bool DungDiem { get; set; }
            public decimal TongThanhToan { get; set; }
        }

        private List<CartItem> LayGioHang()
        {
            var json = HttpContext.Session.GetString(CART_KEY);
            if (string.IsNullOrWhiteSpace(json)) return new List<CartItem>();
            try
            {
                return JsonSerializer.Deserialize<List<CartItem>>(json) ?? new List<CartItem>();
            }
            catch
            {
                return new List<CartItem>();
            }
        }

        private void LuuGioHang(List<CartItem> cart)
        {
            HttpContext.Session.SetString(CART_KEY, JsonSerializer.Serialize(cart));
        }

        private int? LayMaNguoiDungHienTai()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idStr, out int id) ? id : null;
        }

        private async Task<(string tenHang, decimal phanTramGiam)> TinhHangThanhVienAsync(int userId)
        {
            decimal chiTieu = await _context.DonHang
                .Where(d => d.MaNguoiDung == userId && d.TrangThai == "Hoàn thành")
                .SumAsync(d => d.TongTien);

            if (chiTieu >= 30000000m) return ("VIP", 5m);
            if (chiTieu >= 10000000m) return ("Thân thiết", 3m);
            return ("Thành viên", 0m);
        }

        private async Task<(bool hopLe, decimal soTienGiam, string thongBao)> TinhGiamGiaVoucherAsync(string? maGiamGia, decimal tamTinh, bool tangLuotDung = false)
        {
            if (string.IsNullOrWhiteSpace(maGiamGia))
                return (false, 0, "");

            string code = maGiamGia.Trim().ToUpperInvariant();
            JsonNode? root = null;
            JsonArray? coupons = null;

            if (System.IO.File.Exists(ExtraDataPath))
            {
                try
                {
                    var raw = await System.IO.File.ReadAllTextAsync(ExtraDataPath, Encoding.UTF8);
                    root = JsonNode.Parse(raw);
                    coupons = root?["coupons"] as JsonArray;
                }
                catch { }
            }

            // Fallback nếu Admin chưa từng lưu file JSON
            if (coupons == null)
            {
                if (code == "DAKOFREE") return (true, Math.Min(500000m, tamTinh), "Áp dụng mã DAKOFREE giảm 500.000đ.");
                if (code == "NOITHAT10") return (true, Math.Round(tamTinh * 0.10m, 0), "Áp dụng mã NOITHAT10 giảm 10%.");
                return (false, 0, "Mã giảm giá không tồn tại.");
            }

            JsonObject? match = null;
            foreach (var node in coupons)
            {
                if (node is JsonObject obj && string.Equals(obj["code"]?.GetValue<string>(), code, StringComparison.OrdinalIgnoreCase))
                {
                    match = obj;
                    break;
                }
            }

            if (match == null)
                return (false, 0, "Mã giảm giá không tồn tại.");

            bool active = match["active"]?.GetValue<bool>() ?? false;
            if (!active)
                return (false, 0, "Mã giảm giá này hiện đang tạm dừng.");

            string? expires = match["expires"]?.GetValue<string>();
            if (!string.IsNullOrWhiteSpace(expires) && DateTime.TryParse(expires, out var expDate) && DateTime.Today > expDate.Date)
                return (false, 0, "Mã giảm giá đã hết hạn sử dụng.");

            int used = match["used"]?.GetValue<int>() ?? 0;
            int? limit = match["limit"]?.GetValue<int?>();
            if (limit.HasValue && limit.Value > 0 && used >= limit.Value)
                return (false, 0, "Mã giảm giá đã hết lượt sử dụng.");

            string type = match["type"]?.GetValue<string>() ?? "fixed";
            decimal value = match["value"]?.GetValue<decimal>() ?? 0;
            decimal giam = type == "percent"
                ? Math.Round(tamTinh * (value / 100m), 0)
                : value;

            giam = Math.Min(tamTinh, Math.Max(0, giam));

            if (tangLuotDung && root != null)
            {
                match["used"] = used + 1;
                var json = root.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
                await System.IO.File.WriteAllTextAsync(ExtraDataPath, json, Encoding.UTF8);
            }

            string moTa = type == "percent"
                ? $"Áp dụng mã {code} giảm {value:0}% (-{giam:N0}đ)."
                : $"Áp dụng mã {code} giảm {giam:N0}đ.";

            return (true, giam, moTa);
        }

        [HttpPost]
        public async Task<IActionResult> KiemTraMaGiamGia(string? maGiamGia)
        {
            var cart = LayGioHang();
            if (!cart.Any())
                return Json(new { success = false, message = "Giỏ hàng đang trống.", giamGia = 0 });

            decimal tamTinh = cart.Sum(x => x.ThanhTien);
            decimal sauHang = tamTinh;
            var userId = LayMaNguoiDungHienTai();
            if (userId.HasValue)
            {
                var (_, phanTramGiamHang) = await TinhHangThanhVienAsync(userId.Value);
                sauHang = Math.Max(0, tamTinh - Math.Round(tamTinh * (phanTramGiamHang / 100m), 0));
            }

            var (hopLe, soTienGiam, thongBao) = await TinhGiamGiaVoucherAsync(maGiamGia, sauHang, false);

            return Json(new
            {
                success = hopLe,
                message = thongBao,
                giamGia = soTienGiam,
                maCode = hopLe ? maGiamGia?.Trim().ToUpperInvariant() : ""
            });
        }

        [HttpGet]
        public IActionResult Index()
        {
            var cart = LayGioHang();
            return View(cart);
        }

        [HttpGet]
        public IActionResult TomTat()
        {
            var cart = LayGioHang();
            return Json(new
            {
                tongSoLuong = cart.Count,
                tongTien = cart.Sum(x => x.ThanhTien)
            });
        }

        [HttpPost]
        public async Task<IActionResult> Them(int maSanPham, int soLuong = 1, string? mauSac = null, string? kichThuoc = null, bool muaNgay = false)
        {
            bool isAjax = Request.Headers["X-Requested-With"] == "XMLHttpRequest";

            var sp = await _context.SanPham
                .Include(s => s.HinhAnhSanPhams)
                .FirstOrDefaultAsync(s => s.MaSanPham == maSanPham && s.HienThi);

            if (sp == null || sp.SoLuongTon <= 0)
            {
                if (isAjax)
                    return Json(new { success = false, message = "Sản phẩm không tồn tại hoặc đã hết hàng." });

                TempData["CartError"] = "Sản phẩm không tồn tại hoặc đã hết hàng.";
                return RedirectToAction("Index");
            }

            if (soLuong < 1) soLuong = 1;
            string mauChon = string.IsNullOrWhiteSpace(mauSac) ? (sp.MauSac ?? "Tiêu chuẩn") : mauSac.Trim();
            string ktChon = string.IsNullOrWhiteSpace(kichThuoc) ? (sp.KichThuoc ?? "Tiêu chuẩn") : kichThuoc.Trim();
            string anhChinh = sp.HinhAnhSanPhams.FirstOrDefault(h => h.LaAnhChinh)?.DuongDanAnh
                ?? sp.HinhAnhSanPhams.FirstOrDefault()?.DuongDanAnh
                ?? "/uploads/products/shop49-prodcut1-1-560x560.jpg";

            var cart = LayGioHang();
            var existing = cart.FirstOrDefault(x =>
                x.MaSanPham == maSanPham &&
                x.MauSac == mauChon &&
                x.KichThuoc == ktChon);

            if (existing != null)
            {
                existing.SoLuong = Math.Min(sp.SoLuongTon, existing.SoLuong + soLuong);
                existing.GiaBan = sp.GiaBan;
                existing.SoLuongTon = sp.SoLuongTon;
            }
            else
            {
                cart.Add(new CartItem
                {
                    MaSanPham = sp.MaSanPham,
                    TenSanPham = sp.TenSanPham,
                    AnhChinh = anhChinh,
                    GiaBan = sp.GiaBan,
                    SoLuong = Math.Min(sp.SoLuongTon, soLuong),
                    MauSac = mauChon,
                    KichThuoc = ktChon,
                    SoLuongTon = sp.SoLuongTon
                });
            }

            LuuGioHang(cart);

            if (isAjax)
            {
                return Json(new
                {
                    success = true,
                    message = $"Đã thêm \"{sp.TenSanPham}\" vào giỏ hàng.",
                    tongSoLuong = cart.Count,
                    tongTien = cart.Sum(x => x.ThanhTien)
                });
            }

            if (muaNgay) return RedirectToAction("ThanhToan");

            TempData["CartSuccess"] = $"Đã thêm \"{sp.TenSanPham}\" vào giỏ hàng.";
            return RedirectToAction("Index");
        }

        [HttpPost]
        public IActionResult CapNhatSoLuong(int maSanPham, string? mauSac, string? kichThuoc, int soLuong)
        {
            var cart = LayGioHang();
            var item = cart.FirstOrDefault(x =>
                x.MaSanPham == maSanPham &&
                x.MauSac == (mauSac ?? "") &&
                x.KichThuoc == (kichThuoc ?? ""));

            if (item != null)
            {
                if (soLuong <= 0) cart.Remove(item);
                else item.SoLuong = Math.Min(Math.Max(1, item.SoLuongTon), soLuong);
                LuuGioHang(cart);
            }

            return RedirectToAction("Index");
        }

        [HttpPost]
        public IActionResult Xoa(int maSanPham, string? mauSac, string? kichThuoc)
        {
            var cart = LayGioHang();
            cart.RemoveAll(x =>
                x.MaSanPham == maSanPham &&
                x.MauSac == (mauSac ?? "") &&
                x.KichThuoc == (kichThuoc ?? ""));
            LuuGioHang(cart);
            return RedirectToAction("Index");
        }

        [HttpPost]
        public IActionResult XoaTatCa()
        {
            HttpContext.Session.Remove(CART_KEY);
            return RedirectToAction("Index");
        }

        [HttpGet]
        public async Task<IActionResult> ThanhToan()
        {
            var cart = LayGioHang();
            if (!cart.Any())
            {
                TempData["CartError"] = "Giỏ hàng đang trống.";
                return RedirectToAction("Index");
            }

            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
                return RedirectToAction("DangNhap", "TaiKhoan", new { returnUrl = "/GioHang/ThanhToan" });

            var user = await _context.NguoiDung.FindAsync(userId.Value);
            var (tenHang, phanTramGiam) = await TinhHangThanhVienAsync(userId.Value);
            ViewBag.NguoiDung = user;
            ViewBag.HangThanhVien = tenHang;
            ViewBag.PhanTramGiamHang = phanTramGiam;
            return View(cart);
        }

        [HttpPost]
        public async Task<IActionResult> DatHang(
            string tenNguoiNhan, string soDienThoaiNhan, string diaChiGiaoHang,
            string phuongThuc = "COD", string? maGiamGia = null, bool dungDiem = false)
        {
            var cart = LayGioHang();
            if (!cart.Any())
            {
                TempData["CartError"] = "Giỏ hàng đang trống.";
                return RedirectToAction("Index");
            }

            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
                return RedirectToAction("DangNhap", "TaiKhoan", new { returnUrl = "/GioHang/ThanhToan" });

            if (string.IsNullOrWhiteSpace(tenNguoiNhan) ||
                string.IsNullOrWhiteSpace(soDienThoaiNhan) ||
                string.IsNullOrWhiteSpace(diaChiGiaoHang))
            {
                TempData["CheckoutError"] = "Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.";
                return RedirectToAction("ThanhToan");
            }

            bool laThanhToanOnline = !string.Equals(phuongThuc, "COD", StringComparison.OrdinalIgnoreCase);

            if (laThanhToanOnline)
            {
                decimal tamTinh = cart.Sum(x => x.ThanhTien);
                var (_, phanTramGiamHang) = await TinhHangThanhVienAsync(userId.Value);
                decimal giamHang = Math.Round(tamTinh * (phanTramGiamHang / 100m), 0);
                decimal sauHang = Math.Max(0, tamTinh - giamHang);

                var (_, giamVoucher, _) = await TinhGiamGiaVoucherAsync(maGiamGia, sauHang, false);
                decimal sauVoucher = Math.Max(0, sauHang - giamVoucher);

                decimal giamDiem = 0;
                if (dungDiem)
                {
                    var user = await _context.NguoiDung.FindAsync(userId.Value);
                    if (user != null && user.DiemTichLuy > 0)
                    {
                        int diemToiDa = (int)(sauVoucher / 1000m);
                        int diemDung = Math.Min(user.DiemTichLuy, diemToiDa);
                        giamDiem = diemDung * 1000m;
                    }
                }

                var pending = new PendingCheckout
                {
                    TenNguoiNhan = tenNguoiNhan.Trim(),
                    SoDienThoaiNhan = soDienThoaiNhan.Trim(),
                    DiaChiGiaoHang = diaChiGiaoHang.Trim(),
                    PhuongThuc = phuongThuc,
                    MaThamChieu = "DK-" + DateTime.Now.ToString("HHmmss"),
                    MaGiamGia = string.IsNullOrWhiteSpace(maGiamGia) ? null : maGiamGia.Trim().ToUpperInvariant(),
                    DungDiem = dungDiem,
                    TongThanhToan = Math.Max(0, sauVoucher - giamDiem)
                };
                HttpContext.Session.SetString(PENDING_KEY, JsonSerializer.Serialize(pending));
                return RedirectToAction("ChuyenKhoan");
            }

            var (donHang, loi) = await TaoDonHangTrongDb(
                userId.Value, cart, tenNguoiNhan.Trim(), soDienThoaiNhan.Trim(),
                diaChiGiaoHang.Trim(), "Chờ xác nhận", maGiamGia, dungDiem);

            if (loi != null || donHang == null)
            {
                TempData["CheckoutError"] = loi ?? "Không thể tạo đơn hàng.";
                return RedirectToAction("ThanhToan");
            }

            HttpContext.Session.Remove(CART_KEY);
            return RedirectToAction("DatHangThanhCong", new { id = donHang.MaDonHang });
        }

        [HttpGet]
        public IActionResult ChuyenKhoan()
        {
            var cart = LayGioHang();
            var pendingJson = HttpContext.Session.GetString(PENDING_KEY);
            if (!cart.Any() || string.IsNullOrWhiteSpace(pendingJson))
                return RedirectToAction("Index");

            var pending = JsonSerializer.Deserialize<PendingCheckout>(pendingJson);
            if (pending == null) return RedirectToAction("Index");

            ViewBag.PhuongThuc = pending.PhuongThuc;
            ViewBag.MaThamChieu = pending.MaThamChieu;
            ViewBag.SoDienThoaiNhan = pending.SoDienThoaiNhan;
            ViewBag.TongTien = pending.TongThanhToan > 0 ? pending.TongThanhToan : cart.Sum(x => x.ThanhTien);

            return View();
        }

        [HttpPost]
        public async Task<IActionResult> XacNhanThanhToan()
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
                return RedirectToAction("DangNhap", "TaiKhoan", new { returnUrl = "/GioHang/ChuyenKhoan" });

            var cart = LayGioHang();
            var pendingJson = HttpContext.Session.GetString(PENDING_KEY);
            if (!cart.Any() || string.IsNullOrWhiteSpace(pendingJson))
                return RedirectToAction("Index");

            var pending = JsonSerializer.Deserialize<PendingCheckout>(pendingJson);
            if (pending == null) return RedirectToAction("Index");

            var (donHang, loi) = await TaoDonHangTrongDb(
                userId.Value, cart, pending.TenNguoiNhan, pending.SoDienThoaiNhan,
                pending.DiaChiGiaoHang, "Đã thanh toán", pending.MaGiamGia, pending.DungDiem);

            if (loi != null || donHang == null)
            {
                TempData["CheckoutError"] = loi ?? "Không thể xác nhận thanh toán.";
                return RedirectToAction("ThanhToan");
            }

            HttpContext.Session.Remove(CART_KEY);
            HttpContext.Session.Remove(PENDING_KEY);

            return RedirectToAction("DatHangThanhCong", new { id = donHang.MaDonHang });
        }

        private async Task<(DonHang? donHang, string? loi)> TaoDonHangTrongDb(
            int userId, List<CartItem> cart, string tenNguoiNhan, string soDienThoaiNhan,
            string diaChiGiaoHang, string trangThai, string? maGiamGia, bool dungDiem)
        {
            var spIds = cart.Select(x => x.MaSanPham).Distinct().ToList();
            var sanPhams = await _context.SanPham.ToListAsync();
            var mapSp = sanPhams.Where(s => spIds.Contains(s.MaSanPham)).ToDictionary(s => s.MaSanPham);

            decimal tamTinh = 0;
            var chiTiets = new List<ChiTietDonHang>();

            foreach (var item in cart)
            {
                if (!mapSp.TryGetValue(item.MaSanPham, out var sp) || !sp.HienThi)
                    return (null, $"Sản phẩm \"{item.TenSanPham}\" hiện không còn kinh doanh.");

                if (sp.SoLuongTon < item.SoLuong)
                    return (null, $"Sản phẩm \"{sp.TenSanPham}\" chỉ còn {sp.SoLuongTon} sản phẩm trong kho.");

                sp.SoLuongTon -= item.SoLuong;
                tamTinh += sp.GiaBan * item.SoLuong;

                chiTiets.Add(new ChiTietDonHang
                {
                    MaSanPham = sp.MaSanPham,
                    SoLuong = item.SoLuong,
                    DonGia = sp.GiaBan
                });
            }

            var (_, phanTramGiamHang) = await TinhHangThanhVienAsync(userId);
            decimal giamHang = Math.Round(tamTinh * (phanTramGiamHang / 100m), 0);
            decimal sauHang = Math.Max(0, tamTinh - giamHang);

            var (_, giamVoucher, _) = await TinhGiamGiaVoucherAsync(maGiamGia, sauHang, true);
            decimal sauVoucher = Math.Max(0, sauHang - giamVoucher);

            decimal giamDiem = 0;
            if (dungDiem)
            {
                var user = await _context.NguoiDung.FindAsync(userId);
                if (user != null && user.DiemTichLuy > 0)
                {
                    int diemToiDa = (int)(sauVoucher / 1000m);
                    int diemSuDung = Math.Min(user.DiemTichLuy, diemToiDa);
                    if (diemSuDung > 0)
                    {
                        user.DiemTichLuy -= diemSuDung;
                        giamDiem = diemSuDung * 1000m;
                    }
                }
            }

            var donHang = new DonHang
            {
                MaNguoiDung = userId,
                NgayDat = DateTime.Now,
                TongTien = Math.Max(0, sauVoucher - giamDiem),
                TenNguoiNhan = tenNguoiNhan,
                SoDienThoaiNhan = soDienThoaiNhan,
                DiaChiGiaoHang = diaChiGiaoHang,
                TrangThai = trangThai,
                ChiTietDonHangs = chiTiets
            };

            _context.DonHang.Add(donHang);
            await _context.SaveChangesAsync();

            return (donHang, null);
        }

        [HttpGet]
        public async Task<IActionResult> DatHangThanhCong(int id)
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue) return RedirectToAction("Index", "Home");

            var donHang = await _context.DonHang
                .Include(d => d.ChiTietDonHangs)
                    .ThenInclude(ct => ct.SanPham)
                .FirstOrDefaultAsync(d => d.MaDonHang == id && d.MaNguoiDung == userId.Value);

            if (donHang == null) return RedirectToAction("Index", "Home");

            return View(donHang);
        }
    }
}