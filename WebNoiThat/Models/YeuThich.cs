using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WebNoiThat.Models
{
    public class YeuThich
    {
        [Key]
        public int MaYeuThich { get; set; }
        public int MaNguoiDung { get; set; }
        public int MaSanPham { get; set; }
        public DateTime NgayThem { get; set; } = DateTime.Now;

        [ForeignKey("MaNguoiDung")]
        public NguoiDung? NguoiDung { get; set; }

        [ForeignKey("MaSanPham")]
        public SanPham? SanPham { get; set; }
    }
}