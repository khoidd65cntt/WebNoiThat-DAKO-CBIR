using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WebNoiThat.Models
{
    public class DonHang
    {
        [Key]
        public int MaDonHang { get; set; }
        public int MaNguoiDung { get; set; }
        public DateTime NgayDat { get; set; } = DateTime.Now;
        [Column(TypeName = "decimal(18,0)")]
        public decimal TongTien { get; set; }
        [Required, MaxLength(100)]
        public string TenNguoiNhan { get; set; } = string.Empty;
        [Required, MaxLength(20)]
        public string SoDienThoaiNhan { get; set; } = string.Empty;
        [Required, MaxLength(300)]
        public string DiaChiGiaoHang { get; set; } = string.Empty;
        [Required, MaxLength(50)]
        public string TrangThai { get; set; } = "Chờ xác nhận";

        [ForeignKey("MaNguoiDung")]
        public NguoiDung? NguoiDung { get; set; }
        public ICollection<ChiTietDonHang> ChiTietDonHangs { get; set; } = new List<ChiTietDonHang>();
    }
}