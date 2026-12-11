using System.ComponentModel.DataAnnotations;

namespace WebNoiThat.Models
{
    public class DanhMuc
    {
        [Key]
        public int MaDanhMuc { get; set; }
        [Required, MaxLength(100)]
        public string TenDanhMuc { get; set; } = string.Empty;
        [Required, MaxLength(120)]
        public string DuongDan { get; set; } = string.Empty;
        [MaxLength(500)]
        public string? MoTa { get; set; }

        public ICollection<SanPham> SanPhams { get; set; } = new List<SanPham>();
    }
}