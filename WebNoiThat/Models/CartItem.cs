namespace WebNoiThat.Models
{
    public class CartItem
    {
        public int MaSanPham { get; set; }
        public string TenSanPham { get; set; } = string.Empty;
        public string AnhChinh { get; set; } = string.Empty;
        public decimal GiaBan { get; set; }
        public int SoLuong { get; set; }
        public string MauSac { get; set; } = string.Empty;
        public string KichThuoc { get; set; } = string.Empty;
        public int SoLuongTon { get; set; }
        public decimal ThanhTien => GiaBan * SoLuong;
    }
}