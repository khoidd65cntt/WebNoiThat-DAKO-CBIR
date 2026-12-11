using System.ComponentModel.DataAnnotations;

namespace WebNoiThat.Models
{
    public class NguoiDung
    {
        [Key]
        public int MaNguoiDung { get; set; }
        [Required, MaxLength(100)]
        public string HoTen { get; set; } = string.Empty;
        [Required, MaxLength(150)]
        public string Email { get; set; } = string.Empty;
        [Required, MaxLength(255)]
        public string MatKhau { get; set; } = string.Empty;
        [MaxLength(20)]
        public string? SoDienThoai { get; set; }
        [MaxLength(300)]
        public string? DiaChi { get; set; }
        [Required, MaxLength(20)]
        public string VaiTro { get; set; } = "KhachHang";
        public DateTime NgayTao { get; set; } = DateTime.Now;

        public ICollection<DonHang> DonHangs { get; set; } = new List<DonHang>();
        public int DiemTichLuy { get; set; } = 0;
    }
}