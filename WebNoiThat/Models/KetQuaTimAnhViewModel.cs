namespace WebNoiThat.Models
{
    public class SanPhamTuongDongItem
    {
        public SanPham SanPham { get; set; } = null!;
        public string AnhKhopNhat { get; set; } = string.Empty;
        public double DoTuongDong { get; set; }
    }

    public class KetQuaTimAnhViewModel
    {
        public string AnhTruyVanDataUrl { get; set; } = string.Empty;
        public string TenFileAnh { get; set; } = string.Empty;
        public long ThoiGianXuLyMs { get; set; }
        public int TongAnhDaQuet { get; set; }
        public string? ThongBaoLoi { get; set; }
        public List<SanPhamTuongDongItem> KetQuas { get; set; } = new();
    }
}