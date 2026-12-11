using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WebNoiThat.Models
{
    public class SanPham
    {
        [Key]
        public int MaSanPham { get; set; }
        public int MaDanhMuc { get; set; }
        [Required, MaxLength(200)]
        public string TenSanPham { get; set; } = string.Empty;
        [Column(TypeName = "decimal(18,0)")]
        public decimal GiaBan { get; set; }
        [Column(TypeName = "decimal(18,0)")]
        public decimal? GiaGoc { get; set; }
        [Column(TypeName = "decimal(18,0)")]
        public decimal GiaNhap { get; set; }
        public int SoLuongTon { get; set; }
        [MaxLength(100)]
        public string? ChatLieu { get; set; }
        [MaxLength(100)]
        public string? KichThuoc { get; set; }
        [MaxLength(50)]
        public string? MauSac { get; set; }
        public string? MoTa { get; set; }
        public DateTime NgayTao { get; set; } = DateTime.Now;
        public bool HienThi { get; set; } = true;

        [ForeignKey("MaDanhMuc")]
        public DanhMuc? DanhMuc { get; set; }
        public ICollection<HinhAnhSanPham> HinhAnhSanPhams { get; set; } = new List<HinhAnhSanPham>();
        public ICollection<ChiTietDonHang> ChiTietDonHangs { get; set; } = new List<ChiTietDonHang>();
    }
}