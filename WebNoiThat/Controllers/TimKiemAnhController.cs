using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebNoiThat.Data;
using WebNoiThat.Models;
using WebNoiThat.Services;

namespace WebNoiThat.Controllers
{
    public class TimKiemAnhController : Controller
    {
        private readonly AppDbContext _context;
        private readonly CbirService _cbir;

        public TimKiemAnhController(AppDbContext context, CbirService cbir)
        {
            _context = context;
            _cbir = cbir;
        }

        [HttpGet]
        public IActionResult KetQua()
        {
            return View(new KetQuaTimAnhViewModel());
        }

        [HttpPost]
        public async Task<IActionResult> KetQua(IFormFile? anhTruyVan)
        {
            var vm = new KetQuaTimAnhViewModel();

            if (anhTruyVan == null || anhTruyVan.Length == 0)
            {
                vm.ThongBaoLoi = "Vui lòng chọn một hình ảnh nội thất để tìm kiếm.";
                return View(vm);
            }

            if (anhTruyVan.Length > 10 * 1024 * 1024)
            {
                vm.ThongBaoLoi = "Ảnh tải lên vượt quá 10MB. Vui lòng chọn ảnh nhẹ hơn.";
                return View(vm);
            }

            var sw = Stopwatch.StartNew();
            byte[] fileBytes;
            using (var ms = new MemoryStream())
            {
                await anhTruyVan.CopyToAsync(ms);
                fileBytes = ms.ToArray();
            }

            string contentType = string.IsNullOrWhiteSpace(anhTruyVan.ContentType) ? "image/jpeg" : anhTruyVan.ContentType;
            vm.AnhTruyVanDataUrl = $"data:{contentType};base64,{Convert.ToBase64String(fileBytes)}";
            vm.TenFileAnh = anhTruyVan.FileName;

            ImageFeatureVector queryVec;
            try
            {
                using var readStream = new MemoryStream(fileBytes);
                queryVec = _cbir.ExtractFromStream(readStream);
            }
            catch
            {
                vm.ThongBaoLoi = "Tệp tải lên không phải hình ảnh hợp lệ (hỗ trợ JPG, PNG, WebP).";
                return View(vm);
            }

            var sanPhams = await _context.SanPham
                .Include(s => s.DanhMuc)
                .Include(s => s.HinhAnhSanPhams)
                .Where(s => s.HienThi)
                .ToListAsync();

            bool cacheChanged = false;
            bool dbChanged = false;
            int tongAnh = 0;
            var danhSachKhop = new List<SanPhamTuongDongItem>();

            foreach (var sp in sanPhams)
            {
                double bestScore = -1;
                string bestImg = "";

                foreach (var anh in sp.HinhAnhSanPhams)
                {
                    var vec = _cbir.GetOrExtractForProductImage(anh.MaHinhAnh, anh.DuongDanAnh, out bool newlyExtracted);
                    if (vec == null) continue;

                    tongAnh++;
                    if (newlyExtracted) cacheChanged = true;
                    if (!anh.DaTrichXuatVector)
                    {
                        anh.DaTrichXuatVector = true;
                        dbChanged = true;
                    }

                    double score = _cbir.ComputeSimilarity(queryVec, vec);
                    if (score > bestScore)
                    {
                        bestScore = score;
                        bestImg = anh.DuongDanAnh;
                    }
                }

                if (bestScore >= 0)
                {
                    danhSachKhop.Add(new SanPhamTuongDongItem
                    {
                        SanPham = sp,
                        AnhKhopNhat = bestImg,
                        DoTuongDong = Math.Round(bestScore * 100.0, 1)
                    });
                }
            }

            if (cacheChanged) _cbir.SaveCache();
            if (dbChanged) await _context.SaveChangesAsync();

            sw.Stop();
            vm.ThoiGianXuLyMs = sw.ElapsedMilliseconds;
            vm.TongAnhDaQuet = tongAnh;

            var sapXep = danhSachKhop
                .OrderByDescending(x => x.DoTuongDong)
                .GroupBy(x => x.AnhKhopNhat.Trim(), StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList();

            var khopChinhXac = sapXep.Where(x => x.DoTuongDong >= 95.0).ToList();
            if (khopChinhXac.Any())
            {
                vm.KetQuas = khopChinhXac;
                ViewBag.KhopChinhXac = true;
            }
            else
            {
                vm.KetQuas = sapXep.Take(12).ToList();
                ViewBag.KhopChinhXac = false;
            }

            return View(vm);
        }
    }
}