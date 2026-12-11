using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WebNoiThat.Models
{
    public class DanhGia
    {
        [Key]
        public int MaDanhGia { get; set; }
        public int MaSanPham { get; set; }
        public int MaNguoiDung { get; set; }
        public int MaDonHang { get; set; }
        public int SoSao { get; set; }
        [Required, MaxLength(1000)]
        public string NoiDung { get; set; } = string.Empty;
        [MaxLength(500)]
        public string? HinhAnh { get; set; }
        [MaxLength(1000)]
        public string? PhanHoiAdmin { get; set; }
        [Required, MaxLength(30)]
        public string TrangThai { get; set; } = "Đã duyệt";
        public DateTime NgayTao { get; set; } = DateTime.Now;

        [ForeignKey("MaSanPham")]
        public SanPham? SanPham { get; set; }
        [ForeignKey("MaNguoiDung")]
        public NguoiDung? NguoiDung { get; set; }
        [ForeignKey("MaDonHang")]
        public DonHang? DonHang { get; set; }
    }
}