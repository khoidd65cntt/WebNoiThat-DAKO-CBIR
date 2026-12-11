using System.Net;
using System.Net.Mail;
using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebNoiThat.Data;
using WebNoiThat.Models;

namespace WebNoiThat.Controllers
{
    public class HomeController : Controller
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _config;

        public HomeController(AppDbContext context, IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        private int? LayMaNguoiDungHienTai()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idStr, out int id) ? id : null;
        }

        public async Task<IActionResult> Index(int? maDanhMuc, string? tuKhoa)
        {
            ViewBag.DanhMucs = await _context.DanhMuc.ToListAsync();
            ViewBag.MaDanhMuc = maDanhMuc;
            ViewBag.TuKhoa = tuKhoa;

            var query = _context.SanPham
                .Include(s => s.DanhMuc)
                .Include(s => s.HinhAnhSanPhams)
                .Where(s => s.HienThi);

            if (maDanhMuc.HasValue)
            {
                query = query.Where(s => s.MaDanhMuc == maDanhMuc.Value);
            }

            if (!string.IsNullOrWhiteSpace(tuKhoa))
            {
                query = query.Where(s => s.TenSanPham.Contains(tuKhoa));
            }

            var sanPhams = await query.OrderByDescending(s => s.NgayTao).ToListAsync();
            return View(sanPhams);
        }

        [HttpGet]
        public async Task<IActionResult> GoiYTimKiem(string? tuKhoa)
        {
            if (string.IsNullOrWhiteSpace(tuKhoa))
            {
                return Json(Array.Empty<object>());
            }

            string q = tuKhoa.Trim();
            var list = await _context.SanPham
                .Include(s => s.DanhMuc)
                .Include(s => s.HinhAnhSanPhams)
                .Where(s => s.HienThi && (
                    s.TenSanPham.Contains(q) ||
                    (s.MauSac != null && s.MauSac.Contains(q)) ||
                    (s.ChatLieu != null && s.ChatLieu.Contains(q)) ||
                    (s.DanhMuc != null && s.DanhMuc.TenDanhMuc.Contains(q))
                ))
                .OrderByDescending(s => s.NgayTao)
                .Take(6)
                .ToListAsync();

            var result = list.Select(s => new
            {
                maSanPham = s.MaSanPham,
                tenSanPham = s.TenSanPham,
                tenDanhMuc = s.DanhMuc?.TenDanhMuc ?? "",
                giaBan = s.GiaBan,
                anhChinh = s.HinhAnhSanPhams.FirstOrDefault(h => h.LaAnhChinh)?.DuongDanAnh
                    ?? s.HinhAnhSanPhams.FirstOrDefault()?.DuongDanAnh
                    ?? "/uploads/products/shop49-prodcut1-1-560x560.jpg"
            });

            return Json(result);
        }

        public async Task<IActionResult> YeuThich()
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                ViewBag.DaDangNhap = false;
                return View(new List<SanPham>());
            }

            ViewBag.DaDangNhap = true;
            var danhSach = await _context.YeuThich
                .Where(y => y.MaNguoiDung == userId.Value)
                .OrderByDescending(y => y.NgayThem)
                .Include(y => y.SanPham)
                    .ThenInclude(s => s!.DanhMuc)
                .Include(y => y.SanPham)
                    .ThenInclude(s => s!.HinhAnhSanPhams)
                .Select(y => y.SanPham!)
                .Where(s => s != null && s.HienThi)
                .ToListAsync();

            return View(danhSach);
        }

        [HttpPost]
        public async Task<IActionResult> ToggleYeuThich(int maSanPham)
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                return Json(new
                {
                    success = false,
                    requireLogin = true,
                    message = "Vui lòng đăng nhập để lưu sản phẩm yêu thích."
                });
            }

            var existing = await _context.YeuThich
                .FirstOrDefaultAsync(y => y.MaNguoiDung == userId.Value && y.MaSanPham == maSanPham);

            bool isLiked;
            if (existing != null)
            {
                _context.YeuThich.Remove(existing);
                isLiked = false;
            }
            else
            {
                _context.YeuThich.Add(new YeuThich
                {
                    MaNguoiDung = userId.Value,
                    MaSanPham = maSanPham,
                    NgayThem = DateTime.Now
                });
                isLiked = true;
            }

            await _context.SaveChangesAsync();
            int tongLuotThich = await _context.YeuThich.CountAsync(y => y.MaSanPham == maSanPham);

            return Json(new
            {
                success = true,
                isLiked,
                tongLuotThich
            });
        }

        [HttpPost]
        public async Task<IActionResult> XoaTatCaYeuThich()
        {
            var userId = LayMaNguoiDungHienTai();
            if (!userId.HasValue)
            {
                return Json(new { success = false, requireLogin = true });
            }

            var items = await _context.YeuThich
                .Where(y => y.MaNguoiDung == userId.Value)
                .ToListAsync();

            if (items.Any())
            {
                _context.YeuThich.RemoveRange(items);
                await _context.SaveChangesAsync();
            }

            return Json(new { success = true });
        }

        public async Task<IActionResult> DanhMuc(
            int? maDanhMuc,
            string? tuKhoa,
            string? sapXep,
            decimal? giaTu,
            decimal? giaDen,
            string? mauSac,
            string? kichThuoc,
            int hienThi = 12,
            int trang = 1)
        {
            if (hienThi <= 0) hienThi = 12;

            var danhMucs = await _context.DanhMuc.ToListAsync();
            ViewBag.DanhMucs = danhMucs;
            ViewBag.MaDanhMuc = maDanhMuc;
            ViewBag.TuKhoa = tuKhoa;
            ViewBag.SapXep = sapXep;
            ViewBag.GiaTu = giaTu;
            ViewBag.GiaDen = giaDen;
            ViewBag.MauSac = mauSac;
            ViewBag.KichThuoc = kichThuoc;
            ViewBag.HienThi = hienThi;

            var dmHienTai = maDanhMuc.HasValue
                ? danhMucs.FirstOrDefault(d => d.MaDanhMuc == maDanhMuc.Value)
                : null;
            ViewBag.TenDanhMucHienTai = dmHienTai != null ? dmHienTai.TenDanhMuc : "Tất cả sản phẩm";

            var query = _context.SanPham
                .Include(s => s.DanhMuc)
                .Include(s => s.HinhAnhSanPhams)
                .Where(s => s.HienThi);

            if (maDanhMuc.HasValue)
            {
                query = query.Where(s => s.MaDanhMuc == maDanhMuc.Value);
            }

            if (!string.IsNullOrWhiteSpace(tuKhoa))
            {
                query = query.Where(s => s.TenSanPham.Contains(tuKhoa));
            }

            if (giaTu.HasValue)
            {
                query = query.Where(s => s.GiaBan >= giaTu.Value);
            }

            if (giaDen.HasValue)
            {
                query = query.Where(s => s.GiaBan <= giaDen.Value);
            }

            if (!string.IsNullOrWhiteSpace(mauSac))
            {
                query = query.Where(s => s.MauSac != null && s.MauSac.Contains(mauSac));
            }

            if (!string.IsNullOrWhiteSpace(kichThuoc))
            {
                query = query.Where(s => s.KichThuoc != null && s.KichThuoc.Contains(kichThuoc));
            }

            int tongSanPham = await query.CountAsync();
            int tongTrang = Math.Max(1, (int)Math.Ceiling((double)tongSanPham / hienThi));
            if (trang < 1) trang = 1;
            if (trang > tongTrang) trang = tongTrang;

            ViewBag.TongSanPham = tongSanPham;
            ViewBag.TrangHienTai = trang;
            ViewBag.TongTrang = tongTrang;

            query = sapXep switch
            {
                "gia_tang" => query.OrderBy(s => s.GiaBan),
                "gia_giam" => query.OrderByDescending(s => s.GiaBan),
                "ten_az" => query.OrderBy(s => s.TenSanPham),
                _ => query.OrderByDescending(s => s.NgayTao)
            };

            var sanPhams = await query
                .Skip((trang - 1) * hienThi)
                .Take(hienThi)
                .ToListAsync();

            return View(sanPhams);
        }

        public async Task<IActionResult> ChiTiet(int id)
        {
            var sanPham = await _context.SanPham
                .Include(s => s.DanhMuc)
                .Include(s => s.HinhAnhSanPhams)
                .FirstOrDefaultAsync(s => s.MaSanPham == id && s.HienThi);

            if (sanPham == null)
            {
                return NotFound();
            }

            var userId = LayMaNguoiDungHienTai();
            ViewBag.DaYeuThich = userId.HasValue && await _context.YeuThich
                .AnyAsync(y => y.MaNguoiDung == userId.Value && y.MaSanPham == id);
            ViewBag.LuotYeuThich = await _context.YeuThich.CountAsync(y => y.MaSanPham == id);

            var danhGias = await _context.DanhGia
                .Include(dg => dg.NguoiDung)
                .Where(dg => dg.MaSanPham == id && dg.TrangThai == "Đã duyệt")
                .OrderByDescending(dg => dg.NgayTao)
                .ToListAsync();

            ViewBag.DanhGias = danhGias;
            ViewBag.DiemTrungBinh = danhGias.Any() ? Math.Round(danhGias.Average(dg => dg.SoSao), 1) : 0.0;

            var tatCaKhac = await _context.SanPham
                .Include(s => s.DanhMuc)
                .Include(s => s.HinhAnhSanPhams)
                .Where(s => s.HienThi && s.MaSanPham != id)
                .OrderByDescending(s => s.NgayTao)
                .ToListAsync();

            var spLienQuan = tatCaKhac
                .Where(s => s.MaDanhMuc == sanPham.MaDanhMuc)
                .Take(10)
                .ToList();

            if (spLienQuan.Count < 10)
            {
                var daCoIds = spLienQuan.Select(s => s.MaSanPham).ToHashSet();
                spLienQuan.AddRange(tatCaKhac.Where(s => !daCoIds.Contains(s.MaSanPham)).Take(10 - spLienQuan.Count));
            }

            ViewBag.SanPhamLienQuan = spLienQuan;
            return View(sanPham);
        }

        [HttpPost]
        public async Task<IActionResult> DangKyNhanTin(string email)
        {
            if (string.IsNullOrWhiteSpace(email))
            {
                return Json(new { success = false, message = "Vui lòng nhập địa chỉ email hợp lệ." });
            }

            try
            {
                string senderEmail = _config["EmailSettings:Email"] ?? "";
                string appPassword = _config["EmailSettings:AppPassword"] ?? "";
                string displayName = _config["EmailSettings:DisplayName"] ?? "Nội Thất DAKO";

                using var smtp = new SmtpClient("smtp.gmail.com", 587)
                {
                    EnableSsl = true,
                    UseDefaultCredentials = false,
                    Credentials = new NetworkCredential(senderEmail, appPassword)
                };

                using var mail = new MailMessage
                {
                    From = new MailAddress(senderEmail, displayName),
                    Subject = "Chào mừng bạn đến với Nội Thất DAKO!",
                    IsBodyHtml = true,
                    Body = $@"
                        <div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e7e7e7;'>
                            <h2 style='color: #222529; margin-bottom: 12px;'>NỘI THẤT DAKO</h2>
                            <p>Xin chào,</p>
                            <p>Cảm ơn bạn đã đăng ký nhận tin từ <strong>Nội Thất DAKO</strong>.</p>
                            <p>Bạn sẽ là người đầu tiên nhận thông báo về các bộ sưu tập mới và ưu đãi đặc biệt. Sử dụng mã dưới đây để được miễn phí vận chuyển nội thành Nha Trang cho đơn từ 5.000.000đ:</p>
                            <div style='background: #f2f1ef; padding: 12px; text-align: center; font-size: 18px; font-weight: bold; letter-spacing: 2px; margin: 16px 0;'>
                                DAKOFREE
                            </div>
                            <p style='color: #777; font-size: 13px;'>Địa chỉ: 02 Nguyễn Đình Chiểu, Nha Trang, Khánh Hòa<br/>Hotline: (0258) 388-9999</p>
                        </div>"
                };

                mail.To.Add(email.Trim());
                await smtp.SendMailAsync(mail);

                return Json(new { success = true, message = "Đăng ký thành công! Vui lòng kiểm tra hộp thư Gmail của bạn." });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Không thể gửi email: " + ex.Message });
            }
        }
    }
}