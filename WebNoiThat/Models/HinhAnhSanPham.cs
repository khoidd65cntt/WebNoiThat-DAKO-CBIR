using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WebNoiThat.Models
{
    public class HinhAnhSanPham
    {
        [Key]
        public int MaHinhAnh { get; set; }
        public int MaSanPham { get; set; }
        [Required, MaxLength(300)]
        public string DuongDanAnh { get; set; } = string.Empty;
        public bool LaAnhChinh { get; set; }
        public bool DaTrichXuatVector { get; set; }

        [ForeignKey("MaSanPham")]
        public SanPham? SanPham { get; set; }
    }
}