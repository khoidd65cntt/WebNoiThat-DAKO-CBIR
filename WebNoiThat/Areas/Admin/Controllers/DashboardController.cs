using System.Globalization;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebNoiThat.Data;
using WebNoiThat.Models;

namespace WebNoiThat.Areas.Admin.Controllers
{
    [Area("Admin")]
    [Authorize(Roles = "QuanTri")]
    public class DashboardController : Controller
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _env;
        private static readonly JsonSerializerOptions _jsonOpt = new() { WriteIndented = true };

        public DashboardController(AppDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        private string ExtraDataPath => Path.Combine(_env.ContentRootPath, "App_Data", "dako-admin-extra.json");

        [HttpGet]
        public IActionResult Index()
        {
            return View();
        }

        [HttpGet]
        public async Task<IActionResult> LayDuLieuTongQuan()
        {
            var danhMucs = await _context.DanhMuc.OrderBy(d => d.MaDanhMuc).ToListAsync();
            var sanPhams = await _context.SanPham.Include(s => s.HinhAnhSanPhams).OrderByDescending(s => s.NgayTao).ToListAsync();
            var donHangs = await _context.DonHang.OrderByDescending(d => d.NgayDat).ToListAsync();
            var chiTiets = await _context.ChiTietDonHang.ToListAsync();
            var nguoiDungs = await _context.NguoiDung.OrderByDescending(u => u.NgayTao).ToListAsync();
            var yeuThichs = await _context.YeuThich.ToListAsync();
            var danhGias = await _context.DanhGia.OrderByDescending(dg => dg.NgayTao).ToListAsync();

            var mapDanhMuc = danhMucs.ToDictionary(d => d.MaDanhMuc, d => d.TenDanhMuc);
            var mapSanPham = sanPhams.ToDictionary(s => s.MaSanPham, s => s);
            var mapNguoiDung = nguoiDungs.ToDictionary(u => u.MaNguoiDung, u => u);
            var mapYeuThich = yeuThichs.GroupBy(y => y.MaSanPham).ToDictionary(g => g.Key, g => g.Count());

            var donHoanThanh = donHangs.Where(d => d.TrangThai == "Hoàn thành").ToList();
            var now = DateTime.Now;
            var doanhThuThangNay = donHoanThanh.Where(d => d.NgayDat.Year == now.Year && d.NgayDat.Month == now.Month).Sum(d => d.TongTien);
            var doanhThuHomNay = donHoanThanh.Where(d => d.NgayDat.Date == now.Date).Sum(d => d.TongTien);

            var mapDonHoanThanhIds = donHoanThanh.Select(d => d.MaDonHang).ToHashSet();
            var donThangNayIds = donHoanThanh.Where(d => d.NgayDat.Year == now.Year && d.NgayDat.Month == now.Month).Select(d => d.MaDonHang).ToHashSet();
            var donHomNayIds = donHoanThanh.Where(d => d.NgayDat.Date == now.Date).Select(d => d.MaDonHang).ToHashSet();

            decimal TinhLoiNhuan(HashSet<int> donIds) => chiTiets
                .Where(ct => donIds.Contains(ct.MaDonHang))
                .Sum(ct => (ct.DonGia - (mapSanPham.TryGetValue(ct.MaSanPham, out var sp) ? sp.GiaNhap : 0m)) * ct.SoLuong);

            var tongLoiNhuan = TinhLoiNhuan(mapDonHoanThanhIds);
            var loiNhuanThangNay = TinhLoiNhuan(donThangNayIds);
            var loiNhuanHomNay = TinhLoiNhuan(donHomNayIds);

            var bieuDoThang = Enumerable.Range(0, 6)
                .Select(i => new DateTime(now.Year, now.Month, 1).AddMonths(-5 + i))
                .Select(m =>
                {
                    var donTrongThang = donHangs.Where(d => d.NgayDat.Year == m.Year && d.NgayDat.Month == m.Month).ToList();
                    return new
                    {
                        nhan = $"T{m.Month}/{m.Year % 100}",
                        thangDayDu = $"Tháng {m.Month}/{m.Year}",
                        doanhThu = donTrongThang.Where(d => d.TrangThai == "Hoàn thành").Sum(d => d.TongTien),
                        soDon = donTrongThang.Count
                    };
                }).ToList();

            var bieuDo30Ngay = Enumerable.Range(0, 30)
                .Select(i => now.Date.AddDays(-29 + i))
                .Select(day =>
                {
                    var donNgay = donHoanThanh.Where(d => d.NgayDat.Date == day).ToList();
                    return new
                    {
                        ngay = day.ToString("dd/MM"),
                        ngayDayDu = day.ToString("dd/MM/yyyy"),
                        laCuoiTuan = day.DayOfWeek == DayOfWeek.Saturday || day.DayOfWeek == DayOfWeek.Sunday,
                        doanhThu = donNgay.Sum(d => d.TongTien),
                        soDon = donNgay.Count
                    };
                }).ToList();

            var doanhThuTheoDanhMuc = danhMucs.Select(dm =>
            {
                var spIds = sanPhams.Where(s => s.MaDanhMuc == dm.MaDanhMuc).Select(s => s.MaSanPham).ToHashSet();
                var tong = chiTiets.Where(ct => spIds.Contains(ct.MaSanPham)).Sum(ct => ct.DonGia * ct.SoLuong);
                var soLuong = chiTiets.Where(ct => spIds.Contains(ct.MaSanPham)).Sum(ct => ct.SoLuong);
                return new
                {
                    maDanhMuc = dm.MaDanhMuc,
                    tenDanhMuc = dm.TenDanhMuc,
                    soSanPham = spIds.Count,
                    soLuongBan = soLuong,
                    doanhThu = tong
                };
            }).ToList();

            var dsSanPham = sanPhams.Select(s =>
            {
                var anhChinh = s.HinhAnhSanPhams.FirstOrDefault(a => a.LaAnhChinh)?.DuongDanAnh
                    ?? s.HinhAnhSanPhams.FirstOrDefault()?.DuongDanAnh
                    ?? "";
                var daBan = chiTiets.Where(ct => ct.MaSanPham == s.MaSanPham).Sum(ct => ct.SoLuong);
                var doanhThuSp = chiTiets.Where(ct => ct.MaSanPham == s.MaSanPham).Sum(ct => ct.DonGia * ct.SoLuong);
                var luotYeuThich = mapYeuThich.GetValueOrDefault(s.MaSanPham, 0);
                return new
                {
                    maSanPham = s.MaSanPham,
                    maDanhMuc = s.MaDanhMuc,
                    tenDanhMuc = mapDanhMuc.GetValueOrDefault(s.MaDanhMuc, "Chưa phân loại"),
                    tenSanPham = s.TenSanPham,
                    giaBan = s.GiaBan,
                    giaGoc = s.GiaGoc,
                    giaNhap = s.GiaNhap,
                    soLuongTon = s.SoLuongTon,
                    chatLieu = s.ChatLieu ?? "",
                    kichThuoc = s.KichThuoc ?? "",
                    mauSac = s.MauSac ?? "",
                    moTa = s.MoTa ?? "",
                    hienThi = s.HienThi,
                    ngayTao = s.NgayTao.ToString("dd/MM/yyyy"),
                    anhChinh,
                    soAnh = s.HinhAnhSanPhams.Count,
                    daBan,
                    doanhThu = doanhThuSp,
                    luotYeuThich
                };
            }).ToList();

            var sanPhamYeuThichNhat = dsSanPham
                .Where(s => s.luotYeuThich > 0)
                .OrderByDescending(s => s.luotYeuThich)
                .ThenByDescending(s => s.daBan)
                .Take(5)
                .Select(s => new
                {
                    s.maSanPham,
                    s.tenSanPham,
                    s.tenDanhMuc,
                    s.giaBan,
                    s.anhChinh,
                    s.luotYeuThich
                })
                .ToList();

            var dsDonHang = donHangs.Select(d =>
            {
                var cts = chiTiets.Where(ct => ct.MaDonHang == d.MaDonHang).Select(ct => new
                {
                    maSanPham = ct.MaSanPham,
                    tenSanPham = mapSanPham.TryGetValue(ct.MaSanPham, out var sp) ? sp.TenSanPham : $"SP #{ct.MaSanPham}",
                    soLuong = ct.SoLuong,
                    donGia = ct.DonGia
                }).ToList();

                var emailKhach = mapNguoiDung.TryGetValue(d.MaNguoiDung, out var nd) ? nd.Email : "";

                return new
                {
                    maDonHang = d.MaDonHang,
                    maNguoiDung = d.MaNguoiDung,
                    maCode = $"#DK-{1000 + d.MaDonHang}",
                    ngayDat = d.NgayDat.ToString("dd/MM/yyyy HH:mm"),
                    ngayIso = d.NgayDat.ToString("yyyy-MM-dd"),
                    tongTien = d.TongTien,
                    tenNguoiNhan = d.TenNguoiNhan,
                    soDienThoaiNhan = d.SoDienThoaiNhan,
                    diaChiGiaoHang = d.DiaChiGiaoHang,
                    emailKhach,
                    trangThai = d.TrangThai,
                    chiTiets = cts
                };
            }).ToList();

            var dsKhachHang = nguoiDungs
                .Where(u => u.VaiTro == "KhachHang")
                .Select(u =>
                {
                    var donCuaKhach = donHangs.Where(d => d.MaNguoiDung == u.MaNguoiDung).ToList();
                    var chiTieu = donCuaKhach.Where(d => d.TrangThai == "Hoàn thành").Sum(d => d.TongTien);
                    string hangThanhVien = chiTieu >= 30000000m ? "VIP" : chiTieu >= 10000000m ? "Thân thiết" : "Thành viên";
                    int phanTramGiam = chiTieu >= 30000000m ? 5 : chiTieu >= 10000000m ? 3 : 0;
                    return new
                    {
                        maNguoiDung = u.MaNguoiDung,
                        hoTen = u.HoTen,
                        email = u.Email,
                        soDienThoai = u.SoDienThoai ?? "",
                        diaChi = u.DiaChi ?? "",
                        ngayTao = u.NgayTao.ToString("dd/MM/yyyy HH:mm"),
                        soDon = donCuaKhach.Count,
                        tongChiTieu = chiTieu,
                        hangThanhVien,
                        phanTramGiam
                    };
                }).ToList();

            var dsQuanTri = nguoiDungs
                .Where(u => u.VaiTro == "QuanTri")
                .Select(u => new
                {
                    maNguoiDung = u.MaNguoiDung,
                    hoTen = u.HoTen,
                    email = u.Email,
                    matKhauAn = "••••••••",
                    soDienThoai = u.SoDienThoai ?? "",
                    diaChi = u.DiaChi ?? "",
                    ngayTao = u.NgayTao.ToString("dd/MM/yyyy HH:mm")
                }).ToList();

            var dsDanhMuc = danhMucs.Select(d => new
            {
                maDanhMuc = d.MaDanhMuc,
                tenDanhMuc = d.TenDanhMuc,
                duongDan = d.DuongDan,
                moTa = d.MoTa ?? "",
                soSanPham = sanPhams.Count(s => s.MaDanhMuc == d.MaDanhMuc)
            }).ToList();

            var dsDanhGia = danhGias.Select(dg => new
            {
                maDanhGia = dg.MaDanhGia,
                maSanPham = dg.MaSanPham,
                tenSanPham = mapSanPham.TryGetValue(dg.MaSanPham, out var sp) ? sp.TenSanPham : $"SP #{dg.MaSanPham}",
                tenKhachHang = mapNguoiDung.TryGetValue(dg.MaNguoiDung, out var nd) ? nd.HoTen : "Khách hàng",
                maDonCode = $"#DK-{1000 + dg.MaDonHang}",
                soSao = dg.SoSao,
                noiDung = dg.NoiDung,
                phanHoiAdmin = dg.PhanHoiAdmin ?? "",
                trangThai = dg.TrangThai,
                ngayTao = dg.NgayTao.ToString("dd/MM/yyyy HH:mm")
            }).ToList();

            var adminIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            int.TryParse(adminIdStr, out int adminId);

            JsonElement? extraData = null;
            if (System.IO.File.Exists(ExtraDataPath))
            {
                try
                {
                    var raw = await System.IO.File.ReadAllTextAsync(ExtraDataPath);
                    extraData = JsonSerializer.Deserialize<JsonElement>(raw);
                }
                catch { }
            }

            return Json(new
            {
                admin = new
                {
                    maNguoiDung = adminId,
                    hoTen = User.Identity?.Name ?? "Quản trị viên",
                    email = User.FindFirstValue(ClaimTypes.Email) ?? ""
                },
                thongKe = new
                {
                    tongDoanhThu = donHoanThanh.Sum(d => d.TongTien),
                    doanhThuThangNay,
                    doanhThuHomNay,
                    tongLoiNhuan,
                    loiNhuanThangNay,
                    loiNhuanHomNay,
                    tongDonHang = donHangs.Count,
                    donHoanThanh = donHoanThanh.Count,
                    donChoXacNhan = donHangs.Count(d => d.TrangThai == "Chờ xác nhận"),
                    tongSanPham = sanPhams.Count,
                    sanPhamDangBan = sanPhams.Count(s => s.HienThi),
                    tongKhachHang = dsKhachHang.Count,
                    tongQuanTri = dsQuanTri.Count,
                    tongLuotYeuThich = yeuThichs.Count
                },
                bieuDoThang,
                bieuDo30Ngay,
                doanhThuTheoDanhMuc,
                sanPhamYeuThichNhat,
                sanPhams = dsSanPham,
                donHangs = dsDonHang,
                khachHangs = dsKhachHang,
                quanTriViens = dsQuanTri,
                danhMucs = dsDanhMuc,
                danhGias = dsDanhGia,
                extra = extraData
            });
        }

        [HttpPost]
        public async Task<IActionResult> LuuDuLieuMoRong([FromBody] JsonElement payload)
        {
            var dir = Path.GetDirectoryName(ExtraDataPath)!;
            Directory.CreateDirectory(dir);
            var json = JsonSerializer.Serialize(payload, _jsonOpt);
            await System.IO.File.WriteAllTextAsync(ExtraDataPath, json, Encoding.UTF8);
            return Json(new { success = true });
        }

        [HttpPost]
        public async Task<IActionResult> LuuSanPham(
            int maSanPham, int maDanhMuc, string tenSanPham, decimal giaBan, decimal? giaGoc, decimal giaNhap, int soLuongTon,
            string? chatLieu, string? kichThuoc, string? mauSac, string? moTa, bool hienThi, List<IFormFile>? hinhAnhs)
        {
            if (string.IsNullOrWhiteSpace(tenSanPham))
                return Json(new { success = false, message = "Vui lòng nhập tên sản phẩm." });

            if (giaBan < 0 || giaNhap < 0 || soLuongTon < 0)
                return Json(new { success = false, message = "Giá bán, giá nhập và số lượng tồn phải lớn hơn hoặc bằng 0." });

            decimal? giaGocHopLe = (giaGoc.HasValue && giaGoc.Value > giaBan) ? giaGoc.Value : null;

            SanPham? sp;
            if (maSanPham > 0)
            {
                sp = await _context.SanPham.Include(s => s.HinhAnhSanPhams).FirstOrDefaultAsync(s => s.MaSanPham == maSanPham);
                if (sp == null) return Json(new { success = false, message = "Không tìm thấy sản phẩm." });

                sp.MaDanhMuc = maDanhMuc;
                sp.TenSanPham = tenSanPham.Trim();
                sp.GiaBan = giaBan;
                sp.GiaGoc = giaGocHopLe;
                sp.GiaNhap = giaNhap;
                sp.SoLuongTon = soLuongTon;
                sp.ChatLieu = string.IsNullOrWhiteSpace(chatLieu) ? null : chatLieu.Trim();
                sp.KichThuoc = string.IsNullOrWhiteSpace(kichThuoc) ? null : kichThuoc.Trim();
                sp.MauSac = string.IsNullOrWhiteSpace(mauSac) ? null : mauSac.Trim();
                sp.MoTa = string.IsNullOrWhiteSpace(moTa) ? null : moTa.Trim();
                sp.HienThi = hienThi;
            }
            else
            {
                sp = new SanPham
                {
                    MaDanhMuc = maDanhMuc,
                    TenSanPham = tenSanPham.Trim(),
                    GiaBan = giaBan,
                    GiaGoc = giaGocHopLe,
                    GiaNhap = giaNhap,
                    SoLuongTon = soLuongTon,
                    ChatLieu = string.IsNullOrWhiteSpace(chatLieu) ? null : chatLieu.Trim(),
                    KichThuoc = string.IsNullOrWhiteSpace(kichThuoc) ? null : kichThuoc.Trim(),
                    MauSac = string.IsNullOrWhiteSpace(mauSac) ? null : mauSac.Trim(),
                    MoTa = string.IsNullOrWhiteSpace(moTa) ? null : moTa.Trim(),
                    HienThi = hienThi,
                    NgayTao = DateTime.Now
                };
                _context.SanPham.Add(sp);
            }

            await _context.SaveChangesAsync();

            if (hinhAnhs != null && hinhAnhs.Count > 0)
            {
                var thuMuc = Path.Combine(_env.WebRootPath, "uploads", "products");
                Directory.CreateDirectory(thuMuc);

                bool daCoAnhChinh = await _context.HinhAnhSanPham.AnyAsync(a => a.MaSanPham == sp.MaSanPham && a.LaAnhChinh);
                foreach (var file in hinhAnhs)
                {
                    if (file.Length <= 0) continue;
                    var ext = Path.GetExtension(file.FileName);
                    if (string.IsNullOrWhiteSpace(ext)) ext = ".jpg";
                    var tenFile = $"sp_{sp.MaSanPham}_{Guid.NewGuid():N}{ext}";
                    var duongDanVatLy = Path.Combine(thuMuc, tenFile);
                    await using var stream = new FileStream(duongDanVatLy, FileMode.Create);
                    await file.CopyToAsync(stream);

                    _context.HinhAnhSanPham.Add(new HinhAnhSanPham
                    {
                        MaSanPham = sp.MaSanPham,
                        DuongDanAnh = "/uploads/products/" + tenFile,
                        LaAnhChinh = !daCoAnhChinh,
                        DaTrichXuatVector = false
                    });
                    daCoAnhChinh = true;
                }
                await _context.SaveChangesAsync();
            }

            return Json(new { success = true, message = maSanPham > 0 ? "Đã cập nhật sản phẩm." : "Đã thêm sản phẩm mới." });
        }

        [HttpPost]
        public async Task<IActionResult> NhapKhoNhanh(int maSanPham, int soLuongThem = 10)
        {
            if (soLuongThem <= 0) return Json(new { success = false, message = "Số lượng nhập không hợp lệ." });

            var sp = await _context.SanPham.FindAsync(maSanPham);
            if (sp == null) return Json(new { success = false, message = "Không tìm thấy sản phẩm." });

            sp.SoLuongTon += soLuongThem;
            await _context.SaveChangesAsync();

            return Json(new
            {
                success = true,
                message = $"Đã nhập thêm +{soLuongThem} cho \"{sp.TenSanPham}\" (Tồn mới: {sp.SoLuongTon})."
            });
        }

        [HttpPost]
        public async Task<IActionResult> XoaSanPham(int maSanPham)
        {
            var sp = await _context.SanPham.Include(s => s.HinhAnhSanPhams).FirstOrDefaultAsync(s => s.MaSanPham == maSanPham);
            if (sp == null) return Json(new { success = false, message = "Không tìm thấy sản phẩm." });

            bool daCoDon = await _context.ChiTietDonHang.AnyAsync(ct => ct.MaSanPham == maSanPham);
            if (daCoDon)
            {
                sp.HienThi = false;
                await _context.SaveChangesAsync();
                return Json(new { success = true, message = "Sản phẩm đã có trong đơn hàng nên đã được chuyển sang trạng thái Ẩn." });
            }

            foreach (var anh in sp.HinhAnhSanPhams)
            {
                if (!string.IsNullOrWhiteSpace(anh.DuongDanAnh) && anh.DuongDanAnh.StartsWith("/uploads/"))
                {
                    var path = Path.Combine(_env.WebRootPath, anh.DuongDanAnh.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
                    if (System.IO.File.Exists(path)) System.IO.File.Delete(path);
                }
            }

            _context.SanPham.Remove(sp);
            await _context.SaveChangesAsync();
            return Json(new { success = true, message = "Đã xóa sản phẩm." });
        }

        [HttpPost]
        public async Task<IActionResult> LuuDanhMuc(int maDanhMuc, string tenDanhMuc, string? duongDan, string? moTa)
        {
            if (string.IsNullOrWhiteSpace(tenDanhMuc))
                return Json(new { success = false, message = "Vui lòng nhập tên danh mục." });

            string slug = string.IsNullOrWhiteSpace(duongDan) ? TaoSlug(tenDanhMuc) : TaoSlug(duongDan);
            bool trungSlug = await _context.DanhMuc.AnyAsync(d => d.DuongDan == slug && d.MaDanhMuc != maDanhMuc);
            if (trungSlug) slug += "-" + DateTime.Now.Ticks.ToString()[^4..];

            if (maDanhMuc > 0)
            {
                var dm = await _context.DanhMuc.FindAsync(maDanhMuc);
                if (dm == null) return Json(new { success = false, message = "Không tìm thấy danh mục." });
                dm.TenDanhMuc = tenDanhMuc.Trim();
                dm.DuongDan = slug;
                dm.MoTa = string.IsNullOrWhiteSpace(moTa) ? null : moTa.Trim();
            }
            else
            {
                _context.DanhMuc.Add(new DanhMuc
                {
                    TenDanhMuc = tenDanhMuc.Trim(),
                    DuongDan = slug,
                    MoTa = string.IsNullOrWhiteSpace(moTa) ? null : moTa.Trim()
                });
            }

            await _context.SaveChangesAsync();
            return Json(new { success = true, message = maDanhMuc > 0 ? "Đã cập nhật danh mục." : "Đã thêm danh mục mới." });
        }

        [HttpPost]
        public async Task<IActionResult> XoaDanhMuc(int maDanhMuc)
        {
            if (await _context.SanPham.AnyAsync(s => s.MaDanhMuc == maDanhMuc))
                return Json(new { success = false, message = "Không thể xóa danh mục đang có sản phẩm." });

            var dm = await _context.DanhMuc.FindAsync(maDanhMuc);
            if (dm == null) return Json(new { success = false, message = "Không tìm thấy danh mục." });

            _context.DanhMuc.Remove(dm);
            await _context.SaveChangesAsync();
            return Json(new { success = true, message = "Đã xóa danh mục." });
        }

        [HttpPost]
        public async Task<IActionResult> CapNhatTrangThaiDonHang(int maDonHang, string trangThai)
        {
            var hopLe = new[] { "Chờ xác nhận", "Đã thanh toán", "Đang giao hàng", "Hoàn thành", "Đã hủy" };
            if (!hopLe.Contains(trangThai)) return Json(new { success = false, message = "Trạng thái không hợp lệ." });

            var dh = await _context.DonHang.FindAsync(maDonHang);
            if (dh == null) return Json(new { success = false, message = "Không tìm thấy đơn hàng." });

            bool moiHoanThanh = dh.TrangThai != "Hoàn thành" && trangThai == "Hoàn thành";
            dh.TrangThai = trangThai;

            int diemCong = 0;
            if (moiHoanThanh)
            {
                diemCong = (int)(dh.TongTien / 100000m);
                if (diemCong > 0)
                {
                    var kh = await _context.NguoiDung.FindAsync(dh.MaNguoiDung);
                    if (kh != null) kh.DiemTichLuy += diemCong;
                }
            }

            await _context.SaveChangesAsync();
            string msgDiem = diemCong > 0 ? $" (+{diemCong} điểm tích lũy cho khách)" : "";
            return Json(new { success = true, message = $"Đã cập nhật đơn #DK-{1000 + maDonHang} sang \"{trangThai}\"{msgDiem}." });
        }

        [HttpPost]
        public async Task<IActionResult> CapNhatDanhGia(int maDanhGia, string? trangThai, string? phanHoiAdmin)
        {
            var dg = await _context.DanhGia.FindAsync(maDanhGia);
            if (dg == null) return Json(new { success = false, message = "Không tìm thấy đánh giá." });

            var hopLe = new[] { "Chờ duyệt", "Đã duyệt", "Đã ẩn" };
            if (!string.IsNullOrWhiteSpace(trangThai) && hopLe.Contains(trangThai))
            {
                dg.TrangThai = trangThai;
            }

            if (phanHoiAdmin != null)
            {
                dg.PhanHoiAdmin = string.IsNullOrWhiteSpace(phanHoiAdmin) ? null : phanHoiAdmin.Trim();
            }

            await _context.SaveChangesAsync();
            return Json(new { success = true, message = "Đã cập nhật đánh giá." });
        }

        [HttpPost]
        public async Task<IActionResult> SuaKhachHang(int maNguoiDung, string hoTen, string email, string? soDienThoai, string? diaChi)
        {
            if (string.IsNullOrWhiteSpace(hoTen) || string.IsNullOrWhiteSpace(email))
                return Json(new { success = false, message = "Vui lòng nhập đầy đủ họ tên và email." });

            string emailChuan = email.Trim().ToLower();
            if (await _context.NguoiDung.AnyAsync(u => u.Email.ToLower() == emailChuan && u.MaNguoiDung != maNguoiDung))
                return Json(new { success = false, message = "Email này đã tồn tại trong hệ thống." });

            var kh = await _context.NguoiDung.FirstOrDefaultAsync(u => u.MaNguoiDung == maNguoiDung && u.VaiTro == "KhachHang");
            if (kh == null) return Json(new { success = false, message = "Không tìm thấy khách hàng." });

            kh.HoTen = hoTen.Trim();
            kh.Email = emailChuan;
            kh.SoDienThoai = string.IsNullOrWhiteSpace(soDienThoai) ? null : soDienThoai.Trim();
            kh.DiaChi = string.IsNullOrWhiteSpace(diaChi) ? null : diaChi.Trim();

            await _context.SaveChangesAsync();
            return Json(new { success = true, message = "Đã cập nhật thông tin khách hàng." });
        }

        [HttpPost]
        public async Task<IActionResult> XoaKhachHang(int maNguoiDung)
        {
            if (await _context.DonHang.AnyAsync(d => d.MaNguoiDung == maNguoiDung))
                return Json(new { success = false, message = "Không thể xóa khách hàng đã có đơn hàng." });

            var kh = await _context.NguoiDung.FirstOrDefaultAsync(u => u.MaNguoiDung == maNguoiDung && u.VaiTro == "KhachHang");
            if (kh == null) return Json(new { success = false, message = "Không tìm thấy khách hàng." });

            _context.NguoiDung.Remove(kh);
            await _context.SaveChangesAsync();
            return Json(new { success = true, message = $"Đã xóa khách hàng {kh.HoTen}." });
        }

        [HttpPost]
        public async Task<IActionResult> LuuQuanTri(int maNguoiDung, string hoTen, string email, string? matKhau, string? soDienThoai, string? diaChi)
        {
            if (string.IsNullOrWhiteSpace(hoTen) || string.IsNullOrWhiteSpace(email))
                return Json(new { success = false, message = "Vui lòng nhập đầy đủ họ tên và email." });

            string emailChuan = email.Trim().ToLower();
            if (await _context.NguoiDung.AnyAsync(u => u.Email.ToLower() == emailChuan && u.MaNguoiDung != maNguoiDung))
                return Json(new { success = false, message = "Email này đã tồn tại trong hệ thống." });

            if (maNguoiDung > 0)
            {
                var qtv = await _context.NguoiDung.FirstOrDefaultAsync(u => u.MaNguoiDung == maNguoiDung && u.VaiTro == "QuanTri");
                if (qtv == null) return Json(new { success = false, message = "Không tìm thấy quản trị viên." });

                qtv.HoTen = hoTen.Trim();
                qtv.Email = emailChuan;
                qtv.SoDienThoai = string.IsNullOrWhiteSpace(soDienThoai) ? null : soDienThoai.Trim();
                qtv.DiaChi = string.IsNullOrWhiteSpace(diaChi) ? null : diaChi.Trim();

                if (!string.IsNullOrWhiteSpace(matKhau))
                {
                    if (matKhau.Length < 6) return Json(new { success = false, message = "Mật khẩu mới phải từ 6 ký tự trở lên." });
                    qtv.MatKhau = MaHoaMatKhau(matKhau);
                }
            }
            else
            {
                if (string.IsNullOrWhiteSpace(matKhau) || matKhau.Length < 6)
                    return Json(new { success = false, message = "Mật khẩu phải có ít nhất 6 ký tự." });

                _context.NguoiDung.Add(new NguoiDung
                {
                    HoTen = hoTen.Trim(),
                    Email = emailChuan,
                    MatKhau = MaHoaMatKhau(matKhau),
                    SoDienThoai = string.IsNullOrWhiteSpace(soDienThoai) ? null : soDienThoai.Trim(),
                    DiaChi = string.IsNullOrWhiteSpace(diaChi) ? null : diaChi.Trim(),
                    VaiTro = "QuanTri",
                    NgayTao = DateTime.Now
                });
            }

            await _context.SaveChangesAsync();
            return Json(new { success = true, message = maNguoiDung > 0 ? "Đã cập nhật tài khoản quản trị." : "Đã thêm quản trị viên mới." });
        }

        [HttpPost]
        public async Task<IActionResult> XoaQuanTri(int maNguoiDung)
        {
            var adminIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(adminIdStr, out int adminId) && adminId == maNguoiDung)
                return Json(new { success = false, message = "Không thể tự xóa tài khoản quản trị đang đăng nhập." });

            var qtv = await _context.NguoiDung.FirstOrDefaultAsync(u => u.MaNguoiDung == maNguoiDung && u.VaiTro == "QuanTri");
            if (qtv == null) return Json(new { success = false, message = "Không tìm thấy quản trị viên." });

            _context.NguoiDung.Remove(qtv);
            await _context.SaveChangesAsync();
            return Json(new { success = true, message = $"Đã xóa quản trị viên {qtv.HoTen}." });
        }

        private static string MaHoaMatKhau(string matKhau)
        {
            byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(matKhau));
            return Convert.ToHexString(bytes);
        }

        private static string TaoSlug(string input)
        {
            string normalized = input.Trim().ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
            var sb = new StringBuilder();
            foreach (var c in normalized)
            {
                if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark) sb.Append(c);
            }
            string clean = Regex.Replace(sb.ToString(), @"[^a-z0-9\s-]", "");
            clean = Regex.Replace(clean, @"\s+", "-").Trim('-');
            return string.IsNullOrEmpty(clean) ? "danh-muc" : clean;
        }
    }
}