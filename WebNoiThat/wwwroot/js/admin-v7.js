const LOOK_KEY = 'dako-admin-v7-look';
const BACKGROUNDS = {
    pine: { name: 'Rừng thông', tone: 'dark' },
    midnight: { name: 'Đêm xanh', tone: 'dark' },
    graphite: { name: 'Than chì', tone: 'dark' },
    sandstone: { name: 'Cát ấm', tone: 'light' },
    mist: { name: 'Sương mờ', tone: 'light' }
};
const GLASSES = {
    clear: { name: 'Trong suốt', ink: 'auto' },
    frost: { name: 'Kính mờ', ink: 'dark' },
    linen: { name: 'Vải lanh', ink: 'dark' },
    sage: { name: 'Xanh xô', ink: 'dark' },
    stone: { name: 'Đá xám', ink: 'dark' },
    slate: { name: 'Xanh đá', ink: 'dark' },
    onyx: { name: 'Đen tuyền', ink: 'light' }
};

let look = { bg: 'pine', glass: 'frost', tilt: true, glow: true, motion: true };
try { Object.assign(look, JSON.parse(localStorage.getItem(LOOK_KEY) || '{}')); } catch { }

function applyLook() {
    const root = document.documentElement;
    const g = GLASSES[look.glass] || GLASSES.frost;
    const b = BACKGROUNDS[look.bg] || BACKGROUNDS.pine;
    const ink = g.ink === 'auto' ? (b.tone === 'light' ? 'dark' : 'light') : g.ink;
    root.dataset.bg = look.bg;
    root.dataset.glass = look.glass;
    root.dataset.ink = ink;
    root.dataset.boost = ink === 'dark' && b.tone === 'dark' ? '1' : '0';
    root.dataset.tilt = look.tilt ? 'on' : 'off';
    root.dataset.glow = look.glow ? 'on' : 'off';
    root.dataset.motion = look.motion ? 'full' : 'reduced';
    try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch { }
}
applyLook();

(function injectBellBadgeStyle() {
    if (document.getElementById('dakoBellBadgeStyle')) return;
    const style = document.createElement('style');
    style.id = 'dakoBellBadgeStyle';
    style.textContent = `
        .tool.bell { position: relative; overflow: visible !important; }
        .bell-badge {
            position: absolute;
            top: -5px;
            right: -5px;
            min-width: 19px;
            height: 19px;
            padding: 0 5px;
            border-radius: 999px;
            background: #ef4444;
            color: #ffffff;
            font-size: 10.5px;
            font-weight: 700;
            line-height: 19px;
            text-align: center;
            box-shadow: 0 2px 8px rgba(239, 68, 68, 0.55);
            pointer-events: none;
            animation: dakoBellPulse 1.8s infinite;
        }
        @keyframes dakoBellPulse {
            0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.65); }
            70% { box-shadow: 0 0 0 7px rgba(239, 68, 68, 0); }
            100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
    `;
    document.head.appendChild(style);
})();

let activeFx = null;
document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('.fx');
    if (el !== activeFx) {
        if (activeFx) {
            activeFx.classList.remove('lit');
            activeFx.style.setProperty('--rx', '0deg');
            activeFx.style.setProperty('--ry', '0deg');
        }
        activeFx = el;
        if (activeFx) activeFx.classList.add('lit');
    }
    if (!activeFx) return;
    const r = activeFx.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    activeFx.style.setProperty('--mx', `${x.toFixed(1)}px`);
    activeFx.style.setProperty('--my', `${y.toFixed(1)}px`);
    if (look.tilt && activeFx.classList.contains('tilt')) {
        const k = Math.min(5, 1300 / Math.max(r.width, 1));
        activeFx.style.setProperty('--rx', `${((y / r.height - 0.5) * -k).toFixed(2)}deg`);
        activeFx.style.setProperty('--ry', `${((x / r.width - 0.5) * k).toFixed(2)}deg`);
    }
}, { passive: true });

const vnd = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0)) + 'đ';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const initials = (name) => (name || 'AD').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

function toast(msg) {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3200);
}

let state = { page: 'overview', data: null, search: '', orderFilter: 'all', prodCat: 'all' };

const NAV_ITEMS = [
    { id: 'overview', label: 'Tổng quan', group: 'Cửa hàng', icon: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
    { id: 'orders', label: 'Đơn hàng', group: 'Cửa hàng', icon: 'M6 7h12l1 13H5L6 7zm3 0V5a3 3 0 0 1 6 0v2' },
    { id: 'products', label: 'Sản phẩm', group: 'Cửa hàng', icon: 'M12 3 3 7.5v9L12 21l9-4.5v-9L12 3zm0 9 9-4.5M12 12v9M12 12 3 7.5' },
    { id: 'categories', label: 'Danh mục', group: 'Cửa hàng', icon: 'M4 5h6v6H4zm10 0h6v6h-6zM4 15h6v6H4zm10 0h6v6h-6z' },
    { id: 'customers', label: 'Khách hàng', group: 'Cửa hàng', icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 10v-2a4 4 0 0 0-3-3.87' },
    { id: 'analytics', label: 'Phân tích', group: 'Tăng trưởng', icon: 'M21 12A9 9 0 1 1 12 3v9z' },
    { id: 'plans', label: 'Gói dịch vụ', group: 'Tăng trưởng', icon: 'M3 18h18l-2-10-4 4-3-6-3 6-4-4z' },
    { id: 'coupons', label: 'Mã giảm giá', group: 'Tăng trưởng', icon: 'M19 5 5 19M7 7h.01M17 17h.01' },
    { id: 'reviews', label: 'Đánh giá', group: 'Tăng trưởng', icon: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z' },
    { id: 'goals', label: 'Mục tiêu', group: 'Tăng trưởng', icon: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-6a4 4 0 1 0 0-8 4 4 0 0 0 0 8z' },
    { id: 'roadmap', label: 'Kế hoạch', group: 'Làm việc', icon: 'M4 4h4v16H4zm6 0h4v11h-4zm6 0h4v14h-4z' },
    { id: 'calendar', label: 'Lịch', group: 'Làm việc', icon: 'M3 8h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3-2v4m8-4v4' },
    { id: 'admins', label: 'Quản trị viên', group: 'Hệ thống', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
    { id: 'settings', label: 'Cài đặt', group: 'Hệ thống', icon: 'M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4' }
];

const iconSvg = (d, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

function statusTone(st) {
    if (st === 'Hoàn thành') return 's-ok';
    if (st === 'Đang giao hàng') return 's-info';
    if (st === 'Đã hủy') return 's-bad';
    return 's-warn';
}

function getCtx() {
    return { data: state.data, vnd, esc, toast, openSheet, render, renderShell, renderPage };
}

async function loadData() {
    const res = await fetch('/Admin/Dashboard/LayDuLieuTongQuan');
    state.data = await res.json();
    window.DakoExtra.init(state.data.extra);
    render();
}

function moveRailIndicator() {
    const nav = document.getElementById('sideNav');
    const ind = document.getElementById('railInd');
    const active = nav?.querySelector('.side-btn.on');
    if (!nav || !ind || !active) return;
    ind.classList.add('ready');
    ind.style.width = active.offsetWidth + 'px';
    ind.style.height = active.offsetHeight + 'px';
    ind.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
}

function renderSearchDropdown() {
    const pop = document.getElementById('gsPop');
    if (!pop || !state.data) return;
    const q = state.search.trim().toLowerCase();
    if (!q) {
        pop.style.display = 'none';
        pop.innerHTML = '';
        return;
    }

    const spHits = state.data.sanPhams.filter(p => `${p.tenSanPham} ${p.tenDanhMuc} ${p.mauSac} ${p.chatLieu}`.toLowerCase().includes(q)).slice(0, 5);
    const ordHits = state.data.donHangs.filter(o => `${o.maCode} ${o.tenNguoiNhan} ${o.soDienThoaiNhan}`.toLowerCase().includes(q)).slice(0, 4);
    const khHits = state.data.khachHangs.filter(u => `${u.hoTen} ${u.email} ${u.soDienThoai}`.toLowerCase().includes(q)).slice(0, 4);
    const admHits = state.data.quanTriViens.filter(u => `${u.hoTen} ${u.email}`.toLowerCase().includes(q)).slice(0, 3);

    let html = '';
    if (spHits.length) {
        html += `<span class="gs-label">Sản phẩm</span>` + spHits.map(p =>
            `<button type="button" class="gs-row" data-gs-type="prod" data-gs-id="${p.maSanPham}">
        <span style="display:flex;align-items:center;gap:10px;min-width:0;">
          ${p.anhChinh
                ? `<img src="${esc(p.anhChinh)}" alt="" style="width:40px;height:40px;border-radius:10px;object-fit:cover;flex-shrink:0;background:var(--soft);" />`
                : `<span style="width:40px;height:40px;border-radius:10px;display:grid;place-items:center;flex-shrink:0;background:var(--soft);font-size:11px;color:var(--muted);">SP</span>`}
          <span style="min-width:0;"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.tenSanPham)}</b><small>${esc(p.tenDanhMuc)} · Tồn ${p.soLuongTon}</small></span>
        </span>
        <b class="num" style="flex-shrink:0;">${vnd(p.giaBan)}</b>
      </button>`
        ).join('');
    }
    if (ordHits.length) {
        html += `<span class="gs-label">Đơn hàng</span>` + ordHits.map(o =>
            `<button type="button" class="gs-row" data-gs-type="order" data-gs-id="${o.maDonHang}"><span><b>${o.maCode} · ${esc(o.tenNguoiNhan)}</b><small>${o.ngayDat} · ${esc(o.trangThai)}</small></span><b class="num">${vnd(o.tongTien)}</b></button>`
        ).join('');
    }
    if (khHits.length) {
        html += `<span class="gs-label">Khách hàng</span>` + khHits.map(u =>
            `<button type="button" class="gs-row" data-gs-type="kh" data-gs-id="${u.maNguoiDung}"><span style="display:flex;align-items:center;gap:10px;"><span class="avatar sm">${initials(u.hoTen)}</span><span><b>${esc(u.hoTen)}</b><small>${esc(u.email)}</small></span></span><small>${u.soDon} đơn</small></button>`
        ).join('');
    }
    if (admHits.length) {
        html += `<span class="gs-label">Quản trị viên</span>` + admHits.map(u =>
            `<button type="button" class="gs-row" data-gs-type="admin" data-gs-id="${u.maNguoiDung}"><span style="display:flex;align-items:center;gap:10px;"><span class="avatar sm">${initials(u.hoTen)}</span><span><b>${esc(u.hoTen)}</b><small>${esc(u.email)}</small></span></span><small>Quản trị</small></button>`
        ).join('');
    }

    pop.innerHTML = html || `<div class="gs-none">Không tìm thấy kết quả cho "${esc(state.search)}"</div>`;
    pop.style.display = 'block';

    pop.querySelectorAll('.gs-row').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = Number(btn.dataset.gsId);
            const type = btn.dataset.gsType;
            pop.style.display = 'none';
            if (type === 'prod') {
                const sp = state.data.sanPhams.find(x => x.maSanPham === id);
                if (sp) openProductModal(sp);
            } else if (type === 'order') {
                const o = state.data.donHangs.find(x => x.maDonHang === id);
                if (o) openOrderModal(o);
            } else if (type === 'kh') {
                const u = state.data.khachHangs.find(x => x.maNguoiDung === id);
                if (u) openCustomerDetailModal(u);
            } else if (type === 'admin') {
                const u = state.data.quanTriViens.find(x => x.maNguoiDung === id);
                if (u) openAdminDetailModal(u);
            }
        });
    });
}

function renderShell() {
    const d = state.data;
    const app = document.getElementById('app');
    if (!d) {
        app.innerHTML = `<div style="display:grid;place-items:center;min-height:100dvh;color:#fff;font-weight:600;">Đang tải dữ liệu quản trị DAKO...</div>`;
        return;
    }

    const exCounts = window.DakoExtra.getCounts(d);
    const notifCount = Number(exCounts.notifCount) || 0;
    const notifText = notifCount > 99 ? '99+' : String(notifCount);

    let lastGroup = '';
    const navHtml = NAV_ITEMS.map(item => {
        const groupHdr = item.group !== lastGroup ? `<span class="side-label">${item.group}</span>` : '';
        lastGroup = item.group;
        let badge = '';
        if (item.id === 'orders' && d.thongKe.donChoXacNhan > 0) badge = `<em class="side-badge num">${d.thongKe.donChoXacNhan}</em>`;
        if (item.id === 'products') badge = `<em class="side-badge num">${d.thongKe.tongSanPham}</em>`;
        if (item.id === 'customers') badge = `<em class="side-badge num">${d.thongKe.tongKhachHang}</em>`;
        if (item.id === 'admins') badge = `<em class="side-badge num">${d.thongKe.tongQuanTri}</em>`;
        if (item.id === 'reviews' && exCounts.reviews > 0) badge = `<em class="side-badge num">${exCounts.reviews}</em>`;
        if (item.id === 'roadmap' && exCounts.roadmap > 0) badge = `<em class="side-badge num">${exCounts.roadmap}</em>`;
        return `${groupHdr}<button type="button" class="side-btn ${state.page === item.id ? 'on' : ''}" data-page="${item.id}">${iconSvg(item.icon, 18)}<span>${item.label}</span>${badge}</button>`;
    }).join('');

    const pctSp = Math.min(100, Math.round((d.thongKe.sanPhamDangBan / Math.max(1, d.thongKe.tongSanPham)) * 100));

    app.innerHTML = `
  <div class="shell">
    <aside class="sidebar chrome fx">
      <a class="brand" href="/" title="Về trang chủ cửa hàng">
        <span class="brand-mark">DK</span>
        <span class="brand-text"><b>DAKO Admin</b><small>Quản trị nội thất</small></span>
      </a>
      <nav id="sideNav" class="side-nav">
        <span id="railInd" class="rail-ind"></span>
        ${navHtml}
      </nav>
      <a class="side-foot" href="/">
        <span class="side-foot-top"><b>Đang hiển thị</b><small class="num">${d.thongKe.sanPhamDangBan}/${d.thongKe.tongSanPham} SP</small></span>
        <span class="side-meter"><i style="width:${pctSp}%"></i></span>
        <small style="color:var(--chrome-dim);font-size:0.74rem;">← Quay lại trang bán hàng</small>
      </a>
    </aside>

    <div class="main-col">
      <header class="topbar chrome fx">
        <div class="gs" id="gsWrap">
          <div class="ask">
            ${iconSvg('M21 21l-4.35-4.35M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 18)}
            <input id="globalSearch" type="search" value="${esc(state.search)}" placeholder="Tìm nhanh sản phẩm, đơn hàng, khách hàng..." autocomplete="off" />
            <kbd class="gs-kbd">Ctrl K</kbd>
          </div>
          <div id="gsPop" class="gs-pop" style="display:none;"></div>
        </div>
        <div class="top-tools">
          <button type="button" class="tool" id="btnThemeModal" title="Đổi màu nền & kính mờ">
            ${iconSvg('M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4a5 5 0 0 0 0-10z', 18)}
          </button>
          <button type="button" class="tool ai-btn" id="btnAiToggle" title="Trợ lý AI DAKO">
            ${iconSvg('M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z', 18)}
          </button>
          <button type="button" class="tool bell" id="btnBell" title="Thông báo hệ thống">
            ${iconSvg('M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0', 18)}
            ${notifCount > 0 ? `<span class="bell-badge num">${notifText}</span>` : ''}
          </button>
          <a class="tool" href="/TaiKhoan/DangXuat" title="Đăng xuất">
            ${iconSvg('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', 18)}
          </a>
          <div class="me">
            <span class="avatar">${initials(d.admin.hoTen)}</span>
            <span class="me-name"><b>${esc(d.admin.hoTen)}</b><small>Quản trị viên</small></span>
          </div>
        </div>
      </header>

      <main class="panel" id="view"></main>
    </div>
  </div>`;

    document.querySelectorAll('.side-btn[data-page]').forEach(btn => {
        btn.addEventListener('click', () => { state.page = btn.dataset.page; render(); });
    });

    const searchInp = document.getElementById('globalSearch');
    searchInp.addEventListener('input', (e) => {
        state.search = e.target.value;
        renderSearchDropdown();
        renderPage();
    });
    searchInp.addEventListener('focus', renderSearchDropdown);
    searchInp.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const pop = document.getElementById('gsPop');
            if (pop) pop.style.display = 'none';
            searchInp.blur();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            document.querySelector('#gsPop .gs-row')?.click();
        }
    });

    document.getElementById('btnThemeModal').addEventListener('click', openThemeModal);
    document.getElementById('btnAiToggle').addEventListener('click', () => window.DakoExtra.openAiDrawer(getCtx()));
    document.getElementById('btnBell').addEventListener('click', () => window.DakoExtra.openNotifModal(getCtx()));
    requestAnimationFrame(moveRailIndicator);
}

document.addEventListener('pointerdown', (e) => {
    const wrap = document.getElementById('gsWrap');
    const pop = document.getElementById('gsPop');
    if (wrap && pop && !wrap.contains(e.target)) pop.style.display = 'none';
});

function renderOverview() {
    const d = state.data;
    const tk = d.thongKe;
    const maxRev = Math.max(1, ...d.bieuDoThang.map(x => x.doanhThu));
    const w = 640, h = 200, padL = 16, padR = 16, padT = 20, padB = 30;
    const stepX = (w - padL - padR) / Math.max(1, d.bieuDoThang.length - 1);
    const pts = d.bieuDoThang.map((m, i) => [padL + i * stepX, padT + (1 - m.doanhThu / maxRev) * (h - padT - padB)]);
    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const areaD = `${lineD} L${pts[pts.length - 1][0].toFixed(1)},${h - padB} L${pts[0][0].toFixed(1)},${h - padB} Z`;
    const goalTarget = 50000000;
    const goalPct = Math.min(100, Math.round((tk.doanhThuThangNay / goalTarget) * 100));
    const maxCat = Math.max(1, ...d.doanhThuTheoDanhMuc.map(c => c.doanhThu));
    const topLiked = d.sanPhamYeuThichNhat || [];

    const thangTruoc = d.bieuDoThang.length >= 2 ? d.bieuDoThang[d.bieuDoThang.length - 2].doanhThu : 0;
    const diffThang = thangTruoc > 0
        ? Math.round(((tk.doanhThuThangNay - thangTruoc) / thangTruoc) * 100)
        : (tk.doanhThuThangNay > 0 ? 100 : 0);
    const badgeThang = diffThang >= 0
        ? `<span class="status-pill s-ok"><i></i>↑ +${diffThang}% vs tháng trước</span>`
        : `<span class="status-pill s-bad"><i></i>↓ ${diffThang}% vs tháng trước</span>`;

    const spSapHet = d.sanPhams.filter(s => s.soLuongTon <= 5).sort((a, b) => a.soLuongTon - b.soLuongTon);
    const donCanXuLy = d.donHangs.filter(o => o.trangThai === 'Chờ xác nhận' || o.trangThai === 'Đã thanh toán');
    const spLaiThap = d.sanPhams.filter(s => s.giaBan > 0 && (s.giaNhap >= s.giaBan || ((s.giaBan - s.giaNhap) / s.giaBan) < 0.15));
    const spTonDong = d.sanPhams.filter(s => s.soLuongTon >= 20 && s.daBan === 0).sort((a, b) => b.soLuongTon - a.soLuongTon);
    const bienLaiThang = tk.doanhThuThangNay > 0 ? Math.round(((tk.loiNhuanThangNay || 0) / tk.doanhThuThangNay) * 100) : 0;
    const tongCanhBao = spSapHet.length + donCanXuLy.length + spLaiThap.length + spTonDong.length;

    return `
  <header class="page-head">
    <div>
      <span class="eyebrow"><i class="live-dot"></i>Hôm nay: ${vnd(tk.doanhThuHomNay)} · ${tk.donChoXacNhan} đơn chờ xác nhận</span>
      <h1>Xin chào, ${esc(d.admin.hoTen)}</h1>
      <p>Tổng quan hoạt động kinh doanh của Nội Thất DAKO.</p>
    </div>
    <div class="head-actions">
      <button type="button" class="btn" id="btnGoAnalytics">Xem phân tích</button>
      <button type="button" class="btn solid" id="btnQuickAddProd">+ Thêm sản phẩm</button>
    </div>
  </header>

  <div class="grid g-4" style="margin-bottom:1.25rem;">
    <article class="card kpi fx tilt" style="--c:var(--cat-1)">
      <div class="kpi-top"><span class="kpi-ic">${iconSvg('M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6')}</span>${badgeThang}</div>
      <div class="kpi-val num">${vnd(tk.doanhThuThangNay)}</div>
      <div class="kpi-label">Doanh thu tháng này (đạt ${goalPct}% KPI)</div>
      <div class="kpi-sub">Lãi gộp tháng: <b style="color:#10b981;">${vnd(tk.loiNhuanThangNay || 0)} (${bienLaiThang}%)</b> · Hôm nay: ${vnd(tk.doanhThuHomNay)}</div>
    </article>
    <article class="card kpi fx tilt" style="--c:var(--cat-2)">
      <div class="kpi-top"><span class="kpi-ic">${iconSvg('M6 7h12l1 13H5L6 7z')}</span><span class="status-pill ${donCanXuLy.length > 0 ? 's-warn' : 's-ok'}"><i></i>${donCanXuLy.length} cần xử lý</span></div>
      <div class="kpi-val num">${tk.tongDonHang}</div>
      <div class="kpi-label">Tổng đơn hàng</div>
      <div class="kpi-sub">${tk.donChoXacNhan} chờ xác nhận</div>
    </article>
    <article class="card kpi fx tilt" style="--c:var(--cat-3)">
      <div class="kpi-top"><span class="kpi-ic">${iconSvg('M12 3 3 7.5v9L12 21l9-4.5v-9L12 3z')}</span><span class="status-pill ${spSapHet.length > 0 ? 's-bad' : 's-ok'}"><i></i>${spSapHet.length} sắp hết</span></div>
      <div class="kpi-val num">${tk.tongSanPham}</div>
      <div class="kpi-label">Sản phẩm nội thất</div>
      <div class="kpi-sub">${tk.sanPhamDangBan} đang bán · ${tk.tongLuotYeuThich || 0} lượt thích</div>
    </article>
    <article class="card kpi fx tilt" style="--c:var(--cat-5)">
      <div class="kpi-top"><span class="kpi-ic">${iconSvg('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z')}</span></div>
      <div class="kpi-val num">${tk.tongKhachHang}</div>
      <div class="kpi-label">Khách hàng đăng ký</div>
      <div class="kpi-sub">${tk.tongQuanTri} quản trị viên</div>
    </article>
  </div>

  <article class="card fx" style="margin-bottom:1.25rem; border-left: 4px solid #ef4444;">
    <div class="card-head">
      <div>
        <h3>Cảnh báo ưu tiên &amp; Xử lý tức thì</h3>
        <p>Tự động lọc rủi ro từ SQL Server — bấm nút bên cạnh để xử lý ngay trong 1 chạm</p>
      </div>
      <span class="status-pill ${(spSapHet.length + donCanXuLy.length + spLaiThap.length) > 0 ? 's-bad' : 's-ok'}">
        <i></i>${tongCanhBao} mục cần chú ý
      </span>
    </div>

    <div style="display:grid;gap:0.75rem;">
      ${spSapHet.length > 0 ? `
        <div style="padding:0.85rem 1rem;border-radius:12px;background:color-mix(in srgb,#ef4444 8%,var(--soft));border:1px solid color-mix(in srgb,#ef4444 25%,var(--line));">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.6rem;gap:0.5rem;flex-wrap:wrap;">
            <div><b style="color:#ef4444;">1. Kho sắp hết hàng (${spSapHet.length} sản phẩm ≤ 5 cái)</b></div>
            <small class="muted">Bấm để nhập nhanh +10 cái vào kho</small>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            ${spSapHet.slice(0, 3).map(sp => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;padding:0.45rem 0.65rem;border-radius:8px;background:var(--soft);">
                <span><b>${esc(sp.tenSanPham)}</b> <small class="muted">(${esc(sp.tenDanhMuc)})</small> · <b style="color:#ef4444;">${sp.soLuongTon === 0 ? 'Hết hàng' : `Còn ${sp.soLuongTon}`}</b></span>
                <button type="button" class="btn sm solid" data-quick-restock="${sp.maSanPham}">+ Nhập kho (+10)</button>
              </div>`).join('')}
          </div>
        </div>` : ''}

      ${donCanXuLy.length > 0 ? `
        <div style="padding:0.85rem 1rem;border-radius:12px;background:color-mix(in srgb,#3b82f6 8%,var(--soft));border:1px solid color-mix(in srgb,#3b82f6 25%,var(--line));">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.6rem;gap:0.5rem;flex-wrap:wrap;">
            <div><b style="color:#3b82f6;">2. Đơn hàng cần bàn giao (${donCanXuLy.length} đơn)</b></div>
            <small class="muted">Bấm để chuyển thẳng sang Đang giao hàng</small>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            ${donCanXuLy.slice(0, 3).map(o => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;padding:0.45rem 0.65rem;border-radius:8px;background:var(--soft);">
                <span><b>${o.maCode}</b> · ${esc(o.tenNguoiNhan)} · <b class="num">${vnd(o.tongTien)}</b> <span class="status-pill ${statusTone(o.trangThai)}" style="margin-left:4px;"><i></i>${esc(o.trangThai)}</span></span>
                <button type="button" class="btn sm solid" data-quick-ship="${o.maDonHang}">Giao hàng ngay</button>
              </div>`).join('')}
          </div>
        </div>` : ''}

      ${spLaiThap.length > 0 ? `
        <div style="padding:0.85rem 1rem;border-radius:12px;background:color-mix(in srgb,#dc2626 10%,var(--soft));border:1px solid color-mix(in srgb,#dc2626 30%,var(--line));">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.6rem;gap:0.5rem;flex-wrap:wrap;">
            <div><b style="color:#dc2626;">3. Sản phẩm bán lỗ / Biên lãi thấp &lt; 15% (${spLaiThap.length} SP)</b></div>
            <small class="muted">Bấm để điều chỉnh lại giá bán hoặc giá nhập</small>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            ${spLaiThap.slice(0, 3).map(sp => {
        const pct = sp.giaBan > 0 ? Math.round(((sp.giaBan - sp.giaNhap) / sp.giaBan) * 100) : 0;
        return `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;padding:0.45rem 0.65rem;border-radius:8px;background:var(--soft);">
                <span><b>${esc(sp.tenSanPham)}</b> · Bán ${vnd(sp.giaBan)} / Nhập ${vnd(sp.giaNhap)} · <b style="color:#dc2626;">${pct <= 0 ? `Lỗ ${pct}%` : `Lãi ${pct}%`}</b></span>
                <button type="button" class="btn sm solid" data-edit-prod="${sp.maSanPham}">Sửa giá</button>
              </div>`;
    }).join('')}
          </div>
        </div>` : ''}

      ${spTonDong.length > 0 ? `
        <div style="padding:0.85rem 1rem;border-radius:12px;background:color-mix(in srgb,#eab308 10%,var(--soft));border:1px solid color-mix(in srgb,#eab308 30%,var(--line));display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;">
          <div>
            <b style="color:#ca8a04;">4. Hàng tồn đọng bán chậm (${spTonDong.length} SP tồn ≥ 20, chưa bán được)</b>
            <div class="muted" style="font-size:0.82rem;margin-top:2px;">${spTonDong.slice(0, 3).map(s => `${esc(s.tenSanPham)} (tồn ${s.soLuongTon})`).join(', ')}</div>
          </div>
          <button type="button" class="btn sm solid" id="btnQuickPromo">Tạo mã xả kho</button>
        </div>` : ''}

      ${tongCanhBao === 0 ? `
        <div class="muted" style="padding:0.5rem 0;">Mọi chỉ số kho hàng, lợi nhuận và đơn hàng đều đang ổn định.</div>` : ''}
    </div>
  </article>

  <div class="grid g-hero">
    <article class="card fx">
      <div class="card-head">
        <div><h3>Doanh thu 6 tháng gần nhất</h3><p>Tính trên các đơn hàng Hoàn thành</p></div>
        <b class="num" style="font-size:1.15rem;">${vnd(tk.tongDoanhThu)}</b>
      </div>
      <div class="chart-box">
        <svg class="chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
          <defs><linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity="0.35"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
          <path d="${areaD}" fill="url(#revGrad)"/>
          <path d="${lineD}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          ${pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" fill="var(--solid)" stroke="var(--accent)" stroke-width="2.5"><title>${d.bieuDoThang[i].thangDayDu}: ${vnd(d.bieuDoThang[i].doanhThu)}</title></circle><text x="${p[0].toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="var(--muted)" font-size="11">${d.bieuDoThang[i].nhan}</text>`).join('')}
        </svg>
      </div>
    </article>

    <article class="card fx tilt">
      <div class="card-head">
        <div><h3>Mục tiêu tháng này</h3><p>Mục tiêu ${vnd(goalTarget)}</p></div>
        <span class="status-pill ${goalPct >= 50 ? 's-ok' : 's-warn'}"><i></i>${goalPct}%</span>
      </div>
      <div class="gauge-wrap">
        <svg width="170" height="105" viewBox="0 0 180 110">
          <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="var(--soft-2)" stroke-width="14" stroke-linecap="round"/>
          <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" stroke-dasharray="220" stroke-dashoffset="${(220 * (1 - goalPct / 100)).toFixed(1)}"/>
          <text x="90" y="84" text-anchor="middle" fill="var(--ink)" font-size="26" font-weight="700">${goalPct}%</text>
        </svg>
        <div class="stat-row">
          <div class="stat"><b class="num">${vnd(tk.doanhThuThangNay)}</b><span>Đạt được</span></div>
          <div class="stat"><b class="num">${tk.tongDonHang}</b><span>Tổng đơn</span></div>
          <div class="stat"><b class="num">${tk.donChoXacNhan}</b><span>Chờ duyệt</span></div>
        </div>
      </div>
    </article>
  </div>

  <div class="grid g-2">
    <article class="card fx">
      <div class="card-head"><div><h3>Doanh thu theo danh mục</h3><p>Phân bổ theo các nhóm nội thất</p></div></div>
      <div class="barlist">
        ${d.doanhThuTheoDanhMuc.map((c, i) => `<div class="bl-row"><span><b>${esc(c.tenDanhMuc)}</b><br/><small class="muted">${c.soSanPham} SP</small></span><span class="bl-track"><i style="width:${Math.max(4, Math.round(c.doanhThu / maxCat * 100))}%;--c:var(--cat-${(i % 5) + 1});"></i></span><b class="num">${vnd(c.doanhThu)}</b></div>`).join('')}
      </div>
    </article>
    <article class="card fx">
      <div class="card-head"><div><h3>Đơn hàng mới nhất</h3><p>Bấm vào từng đơn để xem chi tiết &amp; duyệt</p></div></div>
      <div class="tbl">
        ${d.donHangs.length === 0 ? `<p class="muted" style="padding:1rem 0;">Chưa có đơn hàng nào.</p>` : d.donHangs.slice(0, 5).map(o => `<button type="button" class="tbl-row" style="grid-template-columns:6rem 1fr auto auto;" data-open-order="${o.maDonHang}"><b class="num">${o.maCode}</b><span class="u-main"><b>${esc(o.tenNguoiNhan)}</b><small>${o.ngayDat}</small></span><b class="num">${vnd(o.tongTien)}</b><span class="status-pill ${statusTone(o.trangThai)}"><i></i>${esc(o.trangThai)}</span></button>`).join('')}
      </div>
    </article>
  </div>

  <article class="card fx" style="margin-top:1.25rem;">
    <div class="card-head">
      <div><h3>Sản phẩm được yêu thích nhiều nhất</h3><p>Thống kê theo lượt thả tim của khách hàng đã đăng nhập</p></div>
      <b class="num">${tk.tongLuotYeuThich || 0} lượt thích</b>
    </div>
    <div class="tbl">
      ${topLiked.length === 0 ? `<p class="muted" style="padding:1rem 0;">Chưa có sản phẩm nào được yêu thích.</p>` : topLiked.map(p => `
        <button type="button" class="tbl-row" style="grid-template-columns: 3rem 1fr auto auto;" data-edit-prod="${p.maSanPham}">
          ${p.anhChinh
            ? `<img src="${esc(p.anhChinh)}" alt="" style="width:40px;height:40px;border-radius:10px;object-fit:cover;background:var(--soft);" />`
            : `<span style="width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--soft);font-size:11px;color:var(--muted);">SP</span>`}
          <span class="u-main"><b>${esc(p.tenSanPham)}</b><small>${esc(p.tenDanhMuc)}</small></span>
          <b class="num">${vnd(p.giaBan)}</b>
          <span class="status-pill s-warn"><i></i>${p.luotYeuThich} thích</span>
        </button>`).join('')}
    </div>
  </article>`;
}

function renderOrders() {
    const q = state.search.trim().toLowerCase();
    const statuses = ['all', 'Chờ xác nhận', 'Đang giao hàng', 'Hoàn thành', 'Đã hủy'];
    const list = state.data.donHangs.filter(o =>
        (state.orderFilter === 'all' || o.trangThai === state.orderFilter) &&
        (!q || `${o.maCode} ${o.tenNguoiNhan} ${o.soDienThoaiNhan} ${o.emailKhach}`.toLowerCase().includes(q))
    );
    return `
  <header class="page-head">
    <div><h1>Quản lý Đơn hàng</h1><p>Theo dõi và cập nhật trạng thái giao hàng (${list.length} đơn)</p></div>
    <div class="head-actions"><button type="button" class="btn solid" id="btnExportOrders">Xuất file CSV</button></div>
  </header>
  <div class="toolbar"><div class="seg">${statuses.map(st => `<button type="button" class="${state.orderFilter === st ? 'on' : ''}" data-order-st="${st}">${st === 'all' ? 'Tất cả' : st}</button>`).join('')}</div></div>
  <article class="card"><div class="tbl">
    <div class="tbl-row head ord-grid"><span>Mã đơn</span><span>Khách nhận</span><span>Ngày đặt</span><span class="r">Tổng tiền</span><span class="r">Trạng thái</span><span class="r">Thao tác</span></div>
    ${list.length === 0 ? `<p class="muted" style="padding:1.5rem;text-align:center;">Không có đơn hàng nào phù hợp.</p>` : list.map(o => `
      <div class="tbl-row ord-grid">
        <b class="num">${o.maCode}</b>
        <span class="u-main"><b>${esc(o.tenNguoiNhan)}</b><small>${esc(o.soDienThoaiNhan)}</small></span>
        <span class="muted">${o.ngayDat}</span>
        <b class="num r">${vnd(o.tongTien)}</b>
        <span class="r"><span class="status-pill ${statusTone(o.trangThai)}"><i></i>${esc(o.trangThai)}</span></span>
        <span class="r"><button type="button" class="btn sm" data-open-order="${o.maDonHang}">Chi tiết</button></span>
      </div>`).join('')}
  </div></article>`;
}

function renderProducts() {
    const q = state.search.trim().toLowerCase();
    const list = state.data.sanPhams.filter(p =>
        (state.prodCat === 'all' || String(p.maDanhMuc) === String(state.prodCat)) &&
        (!q || `${p.tenSanPham} ${p.tenDanhMuc} ${p.mauSac} ${p.chatLieu}`.toLowerCase().includes(q))
    );
    return `
  <header class="page-head">
    <div><h1>Quản lý Sản phẩm</h1><p>Thêm, sửa, xóa nội thất kèm màu sắc, kích thước và ảnh CBIR (${list.length} sản phẩm)</p></div>
    <div class="head-actions"><button type="button" class="btn solid" id="btnAddProd">+ Thêm sản phẩm mới</button></div>
  </header>
  <div class="toolbar"><div class="seg">
    <button type="button" class="${state.prodCat === 'all' ? 'on' : ''}" data-prod-cat="all">Tất cả (${state.data.sanPhams.length})</button>
    ${state.data.danhMucs.map(c => `<button type="button" class="${String(state.prodCat) === String(c.maDanhMuc) ? 'on' : ''}" data-prod-cat="${c.maDanhMuc}">${esc(c.tenDanhMuc)}</button>`).join('')}
  </div></div>
  ${list.length === 0 ? `<article class="card" style="text-align:center;padding:3rem;"><p class="muted">Chưa có sản phẩm nào. Bấm "+ Thêm sản phẩm mới" để bắt đầu.</p></article>` : `
  <div class="grid g-prod">
    ${list.map(p => `
      <button type="button" class="card fx tilt prod-card" data-edit-prod="${p.maSanPham}">
        <span class="prod-cover">
          ${p.anhChinh ? `<img src="${esc(p.anhChinh)}" alt="${esc(p.tenSanPham)}"/>` : `<span class="prod-cover-empty">Chưa có ảnh</span>`}
          <span class="prod-flags"><span class="status-pill ${p.hienThi ? 's-ok' : 's-bad'}"><i></i>${p.hienThi ? 'Đang bán' : 'Đang ẩn'}</span></span>
        </span>
        <span class="prod-body">
          <span class="prod-title"><b>${esc(p.tenSanPham)}</b><em class="num">${vnd(p.giaBan)}</em></span>
          <span class="prod-meta">${esc(p.tenDanhMuc)}${p.mauSac ? ` · Màu ${esc(p.mauSac)}` : ''}${p.kichThuoc ? ` · ${esc(p.kichThuoc)}` : ''}</span>
          <span class="prod-nums">
            <span><b class="num">${p.soLuongTon}</b><small>Tồn kho</small></span>
            <span><b class="num">${p.daBan}</b><small>Đã bán</small></span>
            <span><b class="num">${p.luotYeuThich || 0}</b><small>Yêu thích</small></span>
          </span>
        </span>
      </button>`).join('')}
  </div>`}`;
}

function renderCategories() {
    const list = state.data.danhMucs;
    return `
  <header class="page-head">
    <div><h1>Quản lý Danh mục</h1><p>Phân nhóm sản phẩm hiển thị trên thanh menu và trang chủ</p></div>
    <div class="head-actions"><button type="button" class="btn solid" id="btnAddCat">+ Thêm danh mục</button></div>
  </header>
  <article class="card"><div class="tbl">
    <div class="tbl-row head cat-grid"><span>ID</span><span>Tên danh mục</span><span>Đường dẫn</span><span class="r">Sản phẩm</span><span class="r">Thao tác</span></div>
    ${list.map(c => `
      <div class="tbl-row cat-grid">
        <b class="num">#${c.maDanhMuc}</b>
        <span class="u-main"><b>${esc(c.tenDanhMuc)}</b><small>${esc(c.moTa || 'Không có mô tả')}</small></span>
        <span class="muted">${esc(c.duongDan)}</span>
        <b class="num r">${c.soSanPham}</b>
        <span class="r" style="display:flex;gap:6px;justify-content:flex-end;">
          <button type="button" class="btn sm" data-edit-cat="${c.maDanhMuc}">Sửa</button>
          <button type="button" class="btn sm danger-soft" data-del-cat="${c.maDanhMuc}">Xóa</button>
        </span>
      </div>`).join('')}
  </div></article>`;
}

function renderCustomers() {
    const q = state.search.trim().toLowerCase();
    const list = state.data.khachHangs.filter(u => !q || `${u.hoTen} ${u.email} ${u.soDienThoai}`.toLowerCase().includes(q));
    const gridStyle = 'grid-template-columns: minmax(0, 1.6fr) 8.5rem 4.5rem 7.5rem 8.5rem 13.5rem;';
    return `
  <header class="page-head">
    <div><h1>Danh sách Khách hàng</h1><p>Khách hàng đăng ký tài khoản trên website (${list.length} khách hàng · bảo mật mật khẩu)</p></div>
  </header>
  <article class="card"><div class="tbl">
    <div class="tbl-row head" style="${gridStyle}"><span>Khách hàng</span><span>Điện thoại</span><span class="r">Đơn</span><span class="r">Chi tiêu</span><span class="r">Ngày đăng ký</span><span class="r">Thao tác</span></div>
    ${list.length === 0 ? `<p class="muted" style="padding:1.5rem;text-align:center;">Chưa có khách hàng nào đăng ký.</p>` : list.map(u => `
      <div class="tbl-row" style="${gridStyle}">
        <span class="u-person"><span class="avatar sm">${initials(u.hoTen)}</span><span class="u-main"><b>${esc(u.hoTen)} <span class="status-pill ${u.hangThanhVien === 'VIP' ? 's-ok' : u.hangThanhVien === 'Thân thiết' ? 's-info' : 's-warn'}" style="margin-left:4px;"><i></i>${esc(u.hangThanhVien || 'Thành viên')}</span></b><small>${esc(u.email)}</small></span></span>
        <span class="muted">${esc(u.soDienThoai || '—')}</span>
        <b class="num r">${u.soDon}</b>
        <b class="num r">${vnd(u.tongChiTieu)}</b>
        <span class="muted r">${esc(u.ngayTao.split(' ')[0])}</span>
        <span class="r" style="display:flex;gap:6px;justify-content:flex-end;">
          <button type="button" class="btn sm" data-detail-kh="${u.maNguoiDung}">Chi tiết</button>
          <button type="button" class="btn sm" data-edit-kh="${u.maNguoiDung}">Sửa</button>
          <button type="button" class="btn sm danger-soft" data-del-kh="${u.maNguoiDung}">Xóa</button>
        </span>
      </div>`).join('')}
  </div></article>`;
}

function renderAdmins() {
    const q = state.search.trim().toLowerCase();
    const list = state.data.quanTriViens.filter(u => !q || `${u.hoTen} ${u.email} ${u.soDienThoai}`.toLowerCase().includes(q));
    const gridStyle = 'grid-template-columns: minmax(0, 1.5fr) 8.5rem 7.5rem 8.5rem 13.5rem;';
    return `
  <header class="page-head">
    <div><h1>Danh sách Quản trị viên</h1><p>Tài khoản quản trị do Admin trực tiếp thêm và quản lý (${list.length} quản trị viên)</p></div>
    <div class="head-actions"><button type="button" class="btn solid" id="btnAddAdmin">+ Thêm quản trị viên</button></div>
  </header>
  <article class="card"><div class="tbl">
    <div class="tbl-row head" style="${gridStyle}"><span>Quản trị viên</span><span>Điện thoại</span><span>Mật khẩu</span><span>Ngày tạo</span><span class="r">Thao tác</span></div>
    ${list.map(u => `
      <div class="tbl-row" style="${gridStyle}">
        <span class="u-person"><span class="avatar sm">${initials(u.hoTen)}</span><span class="u-main"><b>${esc(u.hoTen)}</b><small>${esc(u.email)}</small></span></span>
        <span class="muted">${esc(u.soDienThoai || '—')}</span>
        <span class="muted" style="letter-spacing:2px;font-weight:700;">${esc(u.matKhauAn || '••••••••')}</span>
        <span class="muted">${esc(u.ngayTao.split(' ')[0])}</span>
        <span class="r" style="display:flex;gap:6px;justify-content:flex-end;">
          <button type="button" class="btn sm" data-detail-admin="${u.maNguoiDung}">Chi tiết</button>
          <button type="button" class="btn sm" data-edit-admin="${u.maNguoiDung}">Sửa</button>
          <button type="button" class="btn sm danger-soft" data-del-admin="${u.maNguoiDung}">Xóa</button>
        </span>
      </div>`).join('')}
  </div></article>`;
}

function renderSettings() {
    return `
  <header class="page-head"><div><h1>Giao diện & Cài đặt</h1><p>Tùy chỉnh màu nền, độ mờ kính và hiệu ứng 3D của trang Quản trị</p></div></header>
  <div class="grid g-2">
    <article class="card">
      <div class="card-head"><div><h3>Màu nền không gian</h3><p>Chuyển màu mượt mà theo phong cách Glassy v7</p></div></div>
      <div class="swatches s-5">${Object.entries(BACKGROUNDS).map(([k, v]) => `<button type="button" class="swatch ${look.bg === k ? 'on' : ''}" data-set-bg="${k}"><span class="sw-face sw-${k}"></span><span class="sw-name">${v.name}</span></button>`).join('')}</div>
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Hiệu ứng kính & tương tác</h3><p>Áp dụng ngay lập tức và tự lưu trên trình duyệt</p></div></div>
      <div class="swatches s-7" style="margin-bottom:1.25rem;">${Object.entries(GLASSES).map(([k, v]) => `<button type="button" class="swatch ${look.glass === k ? 'on' : ''}" data-set-glass="${k}"><span class="sw-face" style="background:var(--soft-2);font-size:0.7rem;font-weight:700;">${k}</span><span class="sw-name">${v.name}</span></button>`).join('')}</div>
      <div class="set-row"><div><b>Nghiêng thẻ 3D theo chuột</b><br/><small class="muted">Tạo chiều sâu khi di chuột vào thẻ kính</small></div><button type="button" class="toggle ${look.tilt ? 'on' : ''}" data-toggle-look="tilt"><i></i></button></div>
      <div class="set-row"><div><b>Ánh sáng viền theo con trỏ</b><br/><small class="muted">Phát sáng nhẹ trên bề mặt kính</small></div><button type="button" class="toggle ${look.glow ? 'on' : ''}" data-toggle-look="glow"><i></i></button></div>
    </article>
  </div>`;
}

function openSheet({ title, sub, bodyHtml, footHtml }) {
    const layer = document.getElementById('layer');
    document.body.classList.add('locked');
    layer.innerHTML = `<div class="sheet-root"><div class="veil" id="sheetVeil"></div><div class="sheet" role="dialog" aria-modal="true"><header class="sheet-head"><div><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button type="button" class="btn sm" id="sheetClose">Đóng</button></header><div class="sheet-body">${bodyHtml}</div>${footHtml ? `<footer class="sheet-foot">${footHtml}</footer>` : ''}</div></div>`;
    const close = () => { layer.innerHTML = ''; document.body.classList.remove('locked'); };
    document.getElementById('sheetVeil').addEventListener('click', close);
    document.getElementById('sheetClose').addEventListener('click', close);
    return close;
}

function openThemeModal() {
    openSheet({
        title: 'Đổi giao diện Glassy v7',
        sub: 'Chọn màu nền và lớp kính mờ yêu thích',
        bodyHtml: `
      <p style="font-weight:600;margin-bottom:0.6rem;">Màu nền</p>
      <div class="swatches s-5" style="margin-bottom:1.25rem;">${Object.entries(BACKGROUNDS).map(([k, v]) => `<button type="button" class="swatch ${look.bg === k ? 'on' : ''}" data-modal-bg="${k}"><span class="sw-face sw-${k}"></span><span class="sw-name">${v.name}</span></button>`).join('')}</div>
      <p style="font-weight:600;margin-bottom:0.6rem;">Lớp kính</p>
      <div class="swatches s-7">${Object.entries(GLASSES).map(([k, v]) => `<button type="button" class="swatch ${look.glass === k ? 'on' : ''}" data-modal-glass="${k}"><span class="sw-face" style="background:var(--soft-2);font-size:0.7rem;font-weight:700;">${k}</span><span class="sw-name">${v.name}</span></button>`).join('')}</div>`
    });
    document.querySelectorAll('[data-modal-bg]').forEach(b => b.addEventListener('click', () => { look.bg = b.dataset.modalBg; applyLook(); openThemeModal(); }));
    document.querySelectorAll('[data-modal-glass]').forEach(b => b.addEventListener('click', () => { look.glass = b.dataset.modalGlass; applyLook(); openThemeModal(); }));
}

function openCustomerDetailModal(u) {
    const userOrders = state.data.donHangs.filter(o => o.maNguoiDung === u.maNguoiDung);
    const close = openSheet({
        title: u.hoTen,
        sub: `Khách hàng · ${u.email} · Đăng ký ${u.ngayTao}`,
        bodyHtml: `
      <div class="stat-row" style="margin-bottom:1rem;"><div class="stat"><b class="num">${u.soDon}</b><span>Tổng đơn</span></div><div class="stat"><b class="num">${vnd(u.tongChiTieu)}</b><span>Chi tiêu</span></div><div class="stat"><b>${esc(u.hangThanhVien || 'Thành viên')}</b><span>Hạng (${u.phanTramGiam || 0}%)</span></div></div>
      <div style="display:grid;gap:0.45rem;margin-bottom:1rem;font-size:0.9rem;"><div><b>Số điện thoại:</b> ${esc(u.soDienThoai || 'Chưa cập nhật')}</div><div><b>Địa chỉ:</b> ${esc(u.diaChi || 'Chưa cập nhật')}</div></div>
      <p style="font-weight:700;margin-bottom:0.45rem;">Lịch sử đơn hàng (${userOrders.length})</p>
      <div class="tbl">${userOrders.length === 0 ? `<p class="muted">Khách hàng này chưa có đơn hàng nào.</p>` : userOrders.map(o => `<button type="button" class="tbl-row" style="grid-template-columns:5.5rem 1fr auto auto;" data-modal-order="${o.maDonHang}"><b class="num">${o.maCode}</b><span class="muted">${o.ngayDat}</span><b class="num">${vnd(o.tongTien)}</b><span class="status-pill ${statusTone(o.trangThai)}"><i></i>${esc(o.trangThai)}</span></button>`).join('')}</div>`,
        footHtml: `<button type="button" class="btn solid" id="btnQuickEditKh">Chỉnh sửa thông tin</button>`
    });
    document.querySelectorAll('[data-modal-order]').forEach(b => b.addEventListener('click', () => { const o = state.data.donHangs.find(x => x.maDonHang === Number(b.dataset.modalOrder)); if (o) openOrderModal(o); }));
    document.getElementById('btnQuickEditKh').addEventListener('click', () => { close(); openCustomerEditModal(u); });
}

function openCustomerEditModal(u) {
    const close = openSheet({
        title: `Chỉnh sửa khách hàng: ${u.hoTen}`,
        sub: 'Mật khẩu khách hàng được bảo mật và không hiển thị tại đây',
        bodyHtml: `<form id="khForm" class="form"><input type="hidden" name="maNguoiDung" value="${u.maNguoiDung}"/><div class="field-row"><label class="field"><span>Họ và tên *</span><input class="input" name="hoTen" required value="${esc(u.hoTen)}"/></label><label class="field"><span>Email *</span><input class="input" type="email" name="email" required value="${esc(u.email)}"/></label></div><div class="field-row"><label class="field"><span>Số điện thoại</span><input class="input" name="soDienThoai" value="${esc(u.soDienThoai || '')}"/></label><label class="field"><span>Địa chỉ</span><input class="input" name="diaChi" value="${esc(u.diaChi || '')}"/></label></div></form>`,
        footHtml: `<button type="button" class="btn danger-soft" id="btnDelKhInModal">Xóa khách hàng</button><button type="submit" form="khForm" class="btn solid">Lưu thay đổi</button>`
    });
    document.getElementById('khForm').addEventListener('submit', async (e) => { e.preventDefault(); const res = await fetch('/Admin/Dashboard/SuaKhachHang', { method: 'POST', body: new FormData(e.target) }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
    document.getElementById('btnDelKhInModal').addEventListener('click', async () => { if (!confirm(`Xóa khách hàng "${u.hoTen}"?`)) return; const fd = new FormData(); fd.append('maNguoiDung', u.maNguoiDung); const res = await fetch('/Admin/Dashboard/XoaKhachHang', { method: 'POST', body: fd }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
}

function openAdminDetailModal(u) {
    const close = openSheet({
        title: u.hoTen,
        sub: `Quản trị viên · ${u.email}`,
        bodyHtml: `<div style="display:grid;gap:0.65rem;font-size:0.92rem;"><div><b>Họ và tên:</b> ${esc(u.hoTen)}</div><div><b>Email đăng nhập:</b> ${esc(u.email)}</div><div><b>Mật khẩu (đã mã hóa):</b> <span style="letter-spacing:2px;font-weight:700;">${esc(u.matKhauAn || '••••••••')}</span></div><div><b>Số điện thoại:</b> ${esc(u.soDienThoai || 'Chưa cập nhật')}</div><div><b>Địa chỉ:</b> ${esc(u.diaChi || 'Chưa cập nhật')}</div><div><b>Ngày tạo:</b> ${esc(u.ngayTao)}</div></div>`,
        footHtml: `<button type="button" class="btn solid" id="btnQuickEditAdmin">Chỉnh sửa</button>`
    });
    document.getElementById('btnQuickEditAdmin').addEventListener('click', () => { close(); openAdminFormModal(u); });
}

function openAdminFormModal(u) {
    const isEdit = !!u;
    const close = openSheet({
        title: isEdit ? `Chỉnh sửa quản trị viên: ${u.hoTen}` : 'Thêm quản trị viên mới',
        sub: isEdit ? 'Để trống mật khẩu nếu giữ nguyên mật khẩu hiện tại' : 'Mật khẩu sẽ tự động mã hóa SHA256 khi lưu',
        bodyHtml: `<form id="adminForm" class="form"><input type="hidden" name="maNguoiDung" value="${u ? u.maNguoiDung : 0}"/><div class="field-row"><label class="field"><span>Họ và tên *</span><input class="input" name="hoTen" required value="${esc(u?.hoTen || '')}"/></label><label class="field"><span>Email *</span><input class="input" type="email" name="email" required value="${esc(u?.email || '')}"/></label></div><div class="field-row"><label class="field"><span>${isEdit ? 'Mật khẩu mới (tùy chọn)' : 'Mật khẩu *'}</span><input class="input" type="password" name="matKhau" ${isEdit ? '' : 'required'} placeholder="Ít nhất 6 ký tự"/></label><label class="field"><span>Số điện thoại</span><input class="input" name="soDienThoai" value="${esc(u?.soDienThoai || '')}"/></label></div><label class="field"><span>Địa chỉ</span><input class="input" name="diaChi" value="${esc(u?.diaChi || '')}"/></label></form>`,
        footHtml: `${isEdit ? `<button type="button" class="btn danger-soft" id="btnDelAdminInModal">Xóa quản trị viên</button>` : ''}<button type="submit" form="adminForm" class="btn solid">${isEdit ? 'Lưu thay đổi' : 'Thêm quản trị viên'}</button>`
    });
    document.getElementById('adminForm').addEventListener('submit', async (e) => { e.preventDefault(); const res = await fetch('/Admin/Dashboard/LuuQuanTri', { method: 'POST', body: new FormData(e.target) }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
    document.getElementById('btnDelAdminInModal')?.addEventListener('click', async () => { if (!confirm(`Xóa quản trị viên "${u.hoTen}"?`)) return; const fd = new FormData(); fd.append('maNguoiDung', u.maNguoiDung); const res = await fetch('/Admin/Dashboard/XoaQuanTri', { method: 'POST', body: fd }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
}

function openProductModal(sp) {
    const isEdit = !!sp;
    const close = openSheet({
        title: isEdit ? `Chỉnh sửa: ${sp.tenSanPham}` : 'Thêm sản phẩm nội thất mới',
        sub: 'Đồng bộ trực tiếp với Trang chủ, Bộ lọc và Tìm kiếm hình ảnh',
        bodyHtml: `<form id="prodForm" class="form" enctype="multipart/form-data"><input type="hidden" name="maSanPham" value="${sp ? sp.maSanPham : 0}"/><div class="field-row"><label class="field"><span>Tên sản phẩm *</span><input class="input" name="tenSanPham" required value="${esc(sp?.tenSanPham || '')}"/></label><label class="field"><span>Danh mục *</span><select class="input" name="maDanhMuc">${state.data.danhMucs.map(c => `<option value="${c.maDanhMuc}" ${sp?.maDanhMuc === c.maDanhMuc ? 'selected' : ''}>${esc(c.tenDanhMuc)}</option>`).join('')}</select></label></div><div class="field-row"><label class="field"><span>Giá bán (VNĐ) *</span><input class="input" type="number" min="0" name="giaBan" required value="${sp ? sp.giaBan : ''}"/></label><label class="field"><span>Giá gốc trước giảm (nếu giảm giá)</span><input class="input" type="number" min="0" name="giaGoc" value="${sp?.giaGoc ?? ''}" placeholder="Để trống nếu không giảm"/></label></div><div class="field-row"><label class="field"><span>Giá nhập / Giá vốn (VNĐ)</span><input class="input" type="number" min="0" name="giaNhap" value="${sp ? (sp.giaNhap ?? 0) : 0}"/></label><label class="field"><span>Số lượng tồn *</span><input class="input" type="number" min="0" name="soLuongTon" required value="${sp ? sp.soLuongTon : 10}"/></label></div><div class="field-row"><label class="field"><span>Trạng thái</span><select class="input" name="hienThi"><option value="true" ${!sp || sp.hienThi ? 'selected' : ''}>Đang bán</option><option value="false" ${sp && !sp.hienThi ? 'selected' : ''}>Tạm ẩn</option></select></label><label class="field"><span>Chất liệu</span><input class="input" name="chatLieu" value="${esc(sp?.chatLieu || '')}"/></label></div><div class="field-row"><label class="field"><span>Màu sắc</span><input class="input" name="mauSac" value="${esc(sp?.mauSac || '')}"/></label><label class="field"><span>Kích thước</span><input class="input" name="kichThuoc" value="${esc(sp?.kichThuoc || '')}"/></label></div><label class="field"><span>Mô tả sản phẩm</span><textarea class="input" name="moTa">${esc(sp?.moTa || '')}</textarea></label><label class="field"><span>Tải lên hình ảnh (nhiều ảnh)</span><input class="input" style="padding-top:0.45rem;" type="file" name="hinhAnhs" multiple accept="image/*"/></label></form>`,
        footHtml: `${isEdit ? `<button type="button" class="btn danger-soft" id="btnDelProd">Xóa sản phẩm</button>` : ''}<button type="submit" form="prodForm" class="btn solid">${isEdit ? 'Lưu thay đổi' : 'Thêm sản phẩm'}</button>`
    });
    document.getElementById('prodForm').addEventListener('submit', async (e) => { e.preventDefault(); const res = await fetch('/Admin/Dashboard/LuuSanPham', { method: 'POST', body: new FormData(e.target) }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
    document.getElementById('btnDelProd')?.addEventListener('click', async () => { if (!confirm(`Xóa "${sp.tenSanPham}"?`)) return; const fd = new FormData(); fd.append('maSanPham', sp.maSanPham); const res = await fetch('/Admin/Dashboard/XoaSanPham', { method: 'POST', body: fd }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
}

function openOrderModal(o) {
    const close = openSheet({
        title: `Đơn hàng ${o.maCode}`,
        sub: `Đặt lúc ${o.ngayDat} · ${o.tenNguoiNhan} (${o.soDienThoaiNhan})`,
        bodyHtml: `<p style="margin-bottom:0.85rem;"><b>Địa chỉ giao:</b> ${esc(o.diaChiGiaoHang)}</p><div class="tbl" style="margin-bottom:1rem;">${o.chiTiets.map(ct => `<div class="tbl-row" style="grid-template-columns:1fr auto auto;"><b>${esc(ct.tenSanPham)}</b><span class="muted">x${ct.soLuong}</span><b class="num">${vnd(ct.donGia * ct.soLuong)}</b></div>`).join('')}</div><div style="display:flex;justify-content:space-between;padding:0.8rem 0;border-top:1px solid var(--line);font-size:1.05rem;"><b>Tổng cộng</b><b class="num">${vnd(o.tongTien)}</b></div><label class="field" style="margin-top:0.5rem;"><span>Cập nhật trạng thái</span><select id="selOrderStatus" class="input">${['Chờ xác nhận', 'Đang giao hàng', 'Hoàn thành', 'Đã hủy'].map(st => `<option value="${st}" ${o.trangThai === st ? 'selected' : ''}>${st}</option>`).join('')}</select></label>`,
        footHtml: `<button type="button" class="btn solid" id="btnSaveOrderStatus">Cập nhật trạng thái</button>`
    });
    document.getElementById('btnSaveOrderStatus').addEventListener('click', async () => { const fd = new FormData(); fd.append('maDonHang', o.maDonHang); fd.append('trangThai', document.getElementById('selOrderStatus').value); const res = await fetch('/Admin/Dashboard/CapNhatTrangThaiDonHang', { method: 'POST', body: fd }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
}

function openCategoryModal(dm) {
    const isEdit = !!dm;
    const close = openSheet({
        title: isEdit ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới',
        bodyHtml: `<form id="catForm" class="form"><input type="hidden" name="maDanhMuc" value="${dm ? dm.maDanhMuc : 0}"/><label class="field"><span>Tên danh mục *</span><input class="input" name="tenDanhMuc" required value="${esc(dm?.tenDanhMuc || '')}"/></label><label class="field"><span>Đường dẫn (tự tạo nếu để trống)</span><input class="input" name="duongDan" value="${esc(dm?.duongDan || '')}"/></label><label class="field"><span>Mô tả</span><textarea class="input" name="moTa">${esc(dm?.moTa || '')}</textarea></label></form>`,
        footHtml: `<button type="submit" form="catForm" class="btn solid">${isEdit ? 'Lưu thay đổi' : 'Thêm danh mục'}</button>`
    });
    document.getElementById('catForm').addEventListener('submit', async (e) => { e.preventDefault(); const res = await fetch('/Admin/Dashboard/LuuDanhMuc', { method: 'POST', body: new FormData(e.target) }); const rs = await res.json(); toast(rs.message); if (rs.success) { close(); await loadData(); } });
}

function exportOrdersCsv() {
    const rows = [['MaDon', 'KhachNhan', 'SDT', 'NgayDat', 'TongTien', 'TrangThai']];
    state.data.donHangs.forEach(o => rows.push([o.maCode, o.tenNguoiNhan, o.soDienThoaiNhan, o.ngayDat, o.tongTien, o.trangThai]));
    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'dako-don-hang.csv';
    a.click();
    toast('Đã xuất file danh sách đơn hàng CSV.');
}

function renderPage() {
    const view = document.getElementById('view');
    if (!view || !state.data) return;
    const ctx = getCtx();
    const ex = window.DakoExtra;
    const pages = {
        overview: renderOverview,
        orders: renderOrders,
        products: renderProducts,
        categories: renderCategories,
        customers: renderCustomers,
        analytics: () => ex.renderAnalytics(ctx),
        plans: () => ex.renderPlans(ctx),
        coupons: () => ex.renderCoupons(ctx),
        reviews: () => ex.renderReviews(ctx),
        goals: () => ex.renderGoals(ctx),
        roadmap: () => ex.renderRoadmap(ctx),
        calendar: () => ex.renderCalendar(ctx),
        admins: renderAdmins,
        settings: renderSettings
    };
    view.innerHTML = (pages[state.page] || renderOverview)();

    document.getElementById('btnQuickAddProd')?.addEventListener('click', () => openProductModal(null));
    document.getElementById('btnAddProd')?.addEventListener('click', () => openProductModal(null));
    document.getElementById('btnGoAnalytics')?.addEventListener('click', () => { state.page = 'analytics'; render(); });
    document.getElementById('btnQuickPromo')?.addEventListener('click', () => { state.page = 'coupons'; render(); });
    document.getElementById('btnExportOrders')?.addEventListener('click', exportOrdersCsv);
    document.getElementById('btnAddCat')?.addEventListener('click', () => openCategoryModal(null));
    document.getElementById('btnAddAdmin')?.addEventListener('click', () => openAdminFormModal(null));

    view.querySelectorAll('[data-quick-restock]').forEach(b => b.addEventListener('click', async () => {
        b.disabled = true;
        const fd = new FormData();
        fd.append('maSanPham', b.dataset.quickRestock);
        fd.append('soLuongThem', '10');
        const res = await fetch('/Admin/Dashboard/NhapKhoNhanh', { method: 'POST', body: fd });
        const rs = await res.json();
        toast(rs.message);
        if (rs.success) await loadData();
    }));

    view.querySelectorAll('[data-quick-ship]').forEach(b => b.addEventListener('click', async () => {
        b.disabled = true;
        const fd = new FormData();
        fd.append('maDonHang', b.dataset.quickShip);
        fd.append('trangThai', 'Đang giao hàng');
        const res = await fetch('/Admin/Dashboard/CapNhatTrangThaiDonHang', { method: 'POST', body: fd });
        const rs = await res.json();
        toast(rs.message);
        if (rs.success) await loadData();
    }));

    view.querySelectorAll('[data-order-st]').forEach(b => b.addEventListener('click', () => { state.orderFilter = b.dataset.orderSt; renderPage(); }));
    view.querySelectorAll('[data-prod-cat]').forEach(b => b.addEventListener('click', () => { state.prodCat = b.dataset.prodCat; renderPage(); }));
    view.querySelectorAll('[data-edit-prod]').forEach(b => b.addEventListener('click', () => { const sp = state.data.sanPhams.find(x => x.maSanPham === Number(b.dataset.editProd)); if (sp) openProductModal(sp); }));
    view.querySelectorAll('[data-open-order]').forEach(b => b.addEventListener('click', () => { const o = state.data.donHangs.find(x => x.maDonHang === Number(b.dataset.openOrder)); if (o) openOrderModal(o); }));
    view.querySelectorAll('[data-edit-cat]').forEach(b => b.addEventListener('click', () => { const dm = state.data.danhMucs.find(x => x.maDanhMuc === Number(b.dataset.editCat)); if (dm) openCategoryModal(dm); }));
    view.querySelectorAll('[data-del-cat]').forEach(b => b.addEventListener('click', async () => { if (!confirm('Xóa danh mục này?')) return; const fd = new FormData(); fd.append('maDanhMuc', b.dataset.delCat); const res = await fetch('/Admin/Dashboard/XoaDanhMuc', { method: 'POST', body: fd }); const rs = await res.json(); toast(rs.message); if (rs.success) await loadData(); }));
    view.querySelectorAll('[data-detail-kh]').forEach(b => b.addEventListener('click', () => { const u = state.data.khachHangs.find(x => x.maNguoiDung === Number(b.dataset.detailKh)); if (u) openCustomerDetailModal(u); }));
    view.querySelectorAll('[data-edit-kh]').forEach(b => b.addEventListener('click', () => { const u = state.data.khachHangs.find(x => x.maNguoiDung === Number(b.dataset.editKh)); if (u) openCustomerEditModal(u); }));
    view.querySelectorAll('[data-del-kh]').forEach(b => b.addEventListener('click', async () => { const u = state.data.khachHangs.find(x => x.maNguoiDung === Number(b.dataset.delKh)); if (!u || !confirm(`Xóa khách hàng "${u.hoTen}"?`)) return; const fd = new FormData(); fd.append('maNguoiDung', u.maNguoiDung); const res = await fetch('/Admin/Dashboard/XoaKhachHang', { method: 'POST', body: fd }); const rs = await res.json(); toast(rs.message); if (rs.success) await loadData(); }));
    view.querySelectorAll('[data-detail-admin]').forEach(b => b.addEventListener('click', () => { const u = state.data.quanTriViens.find(x => x.maNguoiDung === Number(b.dataset.detailAdmin)); if (u) openAdminDetailModal(u); }));
    view.querySelectorAll('[data-edit-admin]').forEach(b => b.addEventListener('click', () => { const u = state.data.quanTriViens.find(x => x.maNguoiDung === Number(b.dataset.editAdmin)); if (u) openAdminFormModal(u); }));
    view.querySelectorAll('[data-del-admin]').forEach(b => b.addEventListener('click', async () => { const u = state.data.quanTriViens.find(x => x.maNguoiDung === Number(b.dataset.delAdmin)); if (!u || !confirm(`Xóa quản trị viên "${u.hoTen}"?`)) return; const fd = new FormData(); fd.append('maNguoiDung', u.maNguoiDung); const res = await fetch('/Admin/Dashboard/XoaQuanTri', { method: 'POST', body: fd }); const rs = await res.json(); toast(rs.message); if (rs.success) await loadData(); }));
    view.querySelectorAll('[data-set-bg]').forEach(b => b.addEventListener('click', () => { look.bg = b.dataset.setBg; applyLook(); renderPage(); }));
    view.querySelectorAll('[data-set-glass]').forEach(b => b.addEventListener('click', () => { look.glass = b.dataset.setGlass; applyLook(); renderPage(); }));
    view.querySelectorAll('[data-toggle-look]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.toggleLook; look[k] = !look[k]; applyLook(); renderPage(); }));

    if (state.page === 'analytics') ex.bindAnalytics(view, ctx);
    if (state.page === 'plans') ex.bindPlans(view, ctx);
    if (state.page === 'coupons') ex.bindCoupons(view, ctx);
    if (state.page === 'reviews') ex.bindReviews(view, ctx);
    if (state.page === 'goals') ex.bindGoals(view, ctx);
    if (state.page === 'roadmap') ex.bindRoadmap(view, ctx);
    if (state.page === 'calendar') ex.bindCalendar(view, ctx);
}

function render() {
    renderShell();
    renderPage();
}

window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.getElementById('globalSearch')?.focus();
    }
});
window.addEventListener('resize', moveRailIndicator);

loadData();