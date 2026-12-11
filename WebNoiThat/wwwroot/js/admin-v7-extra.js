window.DakoExtra = (() => {
    const NOTIF_READ_MAP_KEY = 'dako-admin-notif-read-map';

    (function injectNotifStyle() {
        if (document.getElementById('dakoNotifStyle')) return;
        const style = document.createElement('style');
        style.id = 'dakoNotifStyle';
        style.textContent = `
            .notif-item {
                width: 100%;
                text-align: left;
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                gap: 12px;
                padding: 13px 14px;
                border-radius: 12px;
                border: 1px solid var(--line);
                border-left: 4px solid var(--nt-color, var(--accent));
                background: var(--soft);
                cursor: pointer;
                transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
            }
            .notif-item:hover {
                transform: translateY(-1px);
                background: var(--soft-2);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
            }
            .notif-item.unread {
                background: color-mix(in srgb, #ef4444 7%, var(--soft));
                border-color: color-mix(in srgb, #ef4444 35%, var(--line));
                border-left-color: var(--nt-color, #ef4444);
            }
            .notif-title-row {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 4px;
                font-size: 0.92rem;
                color: var(--ink);
            }
            .notif-unread-dot {
                width: 9px;
                height: 9px;
                border-radius: 50%;
                background: #ef4444;
                flex-shrink: 0;
                box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
                animation: dakoNotifDot 1.6s infinite;
            }
            @keyframes dakoNotifDot {
                0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.65); }
                70% { box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
                100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
            }
            .notif-tag {
                font-size: 0.72rem;
                font-weight: 700;
                padding: 3px 9px;
                border-radius: 999px;
                white-space: nowrap;
                background: color-mix(in srgb, var(--nt-color, var(--accent)) 16%, transparent);
                color: var(--nt-color, var(--accent));
            }
            .notif-hl {
                font-weight: 700;
                padding: 1px 6px;
                border-radius: 5px;
                background: color-mix(in srgb, var(--nt-color, var(--accent)) 15%, transparent);
                color: var(--nt-color, var(--ink));
            }
            .notif-body {
                font-size: 0.82rem;
                color: var(--muted);
                line-height: 1.5;
            }
            .notif-body b { color: var(--ink); }
            .notif-detail-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                padding: 10px 12px;
                border-radius: 10px;
                border: 1px solid var(--line);
                background: var(--soft);
                font-size: 0.86rem;
            }
            .notif-detail-row b { color: var(--ink); }
        `;
        document.head.appendChild(style);
    })();

    const defaultExtra = () => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return {
            plans: [
                { id: 'pl1', name: 'Gói Cơ Bản', price: 2500000, desc: 'Tư vấn bố trí mặt bằng & phối màu 2D cho phòng đơn.', perks: ['Khảo sát tận nơi tại Nha Trang', 'Bản vẽ bố trí 2D', 'Giảm 5% khi mua nội thất'], subscribers: 14, visible: true, featured: false },
                { id: 'pl2', name: 'Gói Căn Hộ Pro', price: 6900000, desc: 'Thiết kế 3D trọn gói phòng khách, bếp và 2 phòng ngủ.', perks: ['Thiết kế 3D chân thực', 'Dự toán vật liệu chi tiết', 'Giảm 10% đơn nội thất DAKO', 'Bảo hành lắp đặt 2 năm'], subscribers: 28, visible: true, featured: true },
                { id: 'pl3', name: 'Gói Biệt Thự VIP', price: 15900000, desc: 'Thiết kế & thi công trọn gói cao cấp kèm giám sát riêng.', perks: ['KTS riêng đồng hành 1-1', 'Tùy chỉnh kích thước gỗ tự nhiên', 'Miễn phí vận chuyển & lắp đặt', 'Bảo trì định kỳ 5 năm'], subscribers: 7, visible: true, featured: false }
            ],
            coupons: [
                { id: 'cp1', code: 'DAKOFREE', type: 'fixed', value: 500000, limit: 200, used: 42, expires: `${y}-12-31`, active: true },
                { id: 'cp2', code: 'NOITHAT10', type: 'percent', value: 10, limit: 150, used: 31, expires: `${y}-12-25`, active: true },
                { id: 'cp3', code: 'VIP20', type: 'percent', value: 20, limit: 50, used: 12, expires: `${y}-12-20`, active: false }
            ],
            reviews: [],
            goals: [
                { id: 'g1', title: 'Doanh thu cửa hàng tháng này', metric: 'revenue', target: 50000000, current: 0, auto: true, due: `${y}-${m}-28` },
                { id: 'g2', title: 'Tổng đơn hàng tháng này', metric: 'orders', target: 40, current: 0, auto: true, due: `${y}-${m}-28` },
                { id: 'g3', title: 'Sản phẩm mới đăng bán', metric: 'products', target: 25, current: 0, auto: true, due: `${y}-${m}-30` },
                { id: 'g4', title: 'Điểm đánh giá trung bình', metric: 'rating', target: 4.8, current: 4.7, auto: false, due: `${y}-${m}-30` }
            ],
            roadmap: [
                { id: 'rm1', title: 'Bộ sưu tập Sofa da Ý 2027', category: 'Sofa & Ghế', stage: 'idea', votes: 34, eta: `${y}-${m}-20` },
                { id: 'rm2', title: 'Tìm kiếm nội thất bằng ảnh AI CBIR', category: 'Hệ thống', stage: 'build', votes: 52, eta: `${y}-${m}-15` },
                { id: 'rm3', title: 'Showroom trải nghiệm ánh sáng', category: 'Đèn trang trí', stage: 'design', votes: 21, eta: `${y}-${m}-25` },
                { id: 'rm4', title: 'Combo phòng ngủ gỗ sồi', category: 'Giường & Tủ', stage: 'review', votes: 29, eta: `${y}-${m}-12` },
                { id: 'rm5', title: 'Giao diện quản trị Glassy v7', category: 'Hệ thống', stage: 'released', votes: 60, eta: `${y}-${m}-07` }
            ],
            events: [
                { id: 'ev1', title: 'Kiểm kho đợt cuối năm', date: `${y}-${m}-${d}`, time: '09:00', type: 'meeting', note: 'Showroom 02 Nguyễn Đình Chiểu' },
                { id: 'ev2', title: 'Chạy chương trình DAKOFREE', date: `${y}-${m}-15`, time: '08:00', type: 'campaign', note: 'Miễn phí vận chuyển Nha Trang' },
                { id: 'ev3', title: 'Ra mắt bộ bàn ăn mặt đá mới', date: `${y}-${m}-20`, time: '14:00', type: 'launch', note: 'Chụp ảnh mẫu CBIR' }
            ],
            notifications: []
        };
    };

    let extra = defaultExtra();
    let anTab = 'overview';
    let anRange = 30;
    let revFilter = 'all';
    let cpnFilter = 'all';
    let calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    let calSelected = new Date().toISOString().slice(0, 10);
    let aiOpen = false;
    let aiMsgs = [];

    function init(serverExtra) {
        const def = defaultExtra();
        if (serverExtra && typeof serverExtra === 'object') {
            extra = {
                plans: Array.isArray(serverExtra.plans) ? serverExtra.plans : def.plans,
                coupons: Array.isArray(serverExtra.coupons) ? serverExtra.coupons : def.coupons,
                reviews: Array.isArray(serverExtra.reviews) ? serverExtra.reviews : def.reviews,
                goals: Array.isArray(serverExtra.goals) ? serverExtra.goals : def.goals,
                roadmap: Array.isArray(serverExtra.roadmap) ? serverExtra.roadmap : def.roadmap,
                events: Array.isArray(serverExtra.events) ? serverExtra.events : def.events,
                notifications: Array.isArray(serverExtra.notifications) ? serverExtra.notifications : def.notifications
            };
        } else {
            extra = def;
        }
    }

    async function save() {
        try {
            await fetch('/Admin/Dashboard/LuuDuLieuMoRong', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(extra)
            });
        } catch { }
    }

    function getReadMap() {
        try { return JSON.parse(localStorage.getItem(NOTIF_READ_MAP_KEY) || '{}') || {}; }
        catch { return {}; }
    }

    function saveReadMap(map) {
        try { localStorage.setItem(NOTIF_READ_MAP_KEY, JSON.stringify(map)); } catch { }
    }

    function getSystemAlerts(data) {
        const sps = (data && data.sanPhams) ? data.sanPhams : [];
        const dhs = (data && data.donHangs) ? data.donHangs : [];
        const readMap = getReadMap();
        const escLocal = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

        const hetHang = sps.filter(s => s.soLuongTon === 0);
        const sapHet = sps.filter(s => s.soLuongTon > 0 && s.soLuongTon <= 5);
        const tonCao = sps.filter(s => s.soLuongTon >= 30);
        const choXacNhan = dhs.filter(d => d.trangThai === 'Chờ xác nhận');
        const daThanhToan = dhs.filter(d => d.trangThai === 'Đã thanh toán');

        const alerts = [];
        if (hetHang.length > 0) {
            const sig = hetHang.map(s => s.maSanPham).join(',');
            alerts.push({
                id: 'hetHang',
                kind: 'product',
                color: '#ef4444',
                tag: 'Khẩn cấp',
                count: hetHang.length,
                sig,
                isUnread: readMap.hetHang !== sig,
                titleText: `Hết hàng (${hetHang.length} sản phẩm)`,
                titleHtml: `<b>Hết hàng</b> <span class="notif-hl">${hetHang.length} sản phẩm</span>`,
                bodyHtml: hetHang.slice(0, 3).map(s => `<b>${escLocal(s.tenSanPham)}</b>`).join(', ') + (hetHang.length > 3 ? ` và <b>+${hetHang.length - 3} SP khác</b>` : ''),
                items: hetHang
            });
        }
        if (sapHet.length > 0) {
            const sig = sapHet.map(s => `${s.maSanPham}:${s.soLuongTon}`).join(',');
            alerts.push({
                id: 'sapHet',
                kind: 'product',
                color: '#f97316',
                tag: 'Cần nhập',
                count: sapHet.length,
                sig,
                isUnread: readMap.sapHet !== sig,
                titleText: `Sắp hết hàng (${sapHet.length} sản phẩm ≤ 5 cái)`,
                titleHtml: `<b>Sắp hết hàng</b> <span class="notif-hl">${sapHet.length} sản phẩm ≤ 5 cái</span>`,
                bodyHtml: sapHet.slice(0, 3).map(s => `<b>${escLocal(s.tenSanPham)}</b> (<span class="notif-hl">còn ${s.soLuongTon}</span>)`).join(', ') + (sapHet.length > 3 ? ` và <b>+${sapHet.length - 3} SP khác</b>` : ''),
                items: sapHet
            });
        }
        if (choXacNhan.length > 0) {
            const sig = choXacNhan.map(d => d.maDonHang).join(',');
            alerts.push({
                id: 'choXacNhan',
                kind: 'order',
                color: '#3b82f6',
                tag: 'Đơn mới',
                count: choXacNhan.length,
                sig,
                isUnread: readMap.choXacNhan !== sig,
                titleText: `${choXacNhan.length} đơn hàng chờ xác nhận`,
                titleHtml: `<span class="notif-hl">${choXacNhan.length} đơn hàng</span> <b>chờ xác nhận</b>`,
                bodyHtml: choXacNhan.slice(0, 3).map(d => `<b>${escLocal(d.maCode)}</b> (${escLocal(d.tenNguoiNhan)})`).join(', ') + ' — kiểm tra để duyệt ngay.',
                items: choXacNhan
            });
        }
        if (daThanhToan.length > 0) {
            const sig = daThanhToan.map(d => d.maDonHang).join(',');
            alerts.push({
                id: 'daThanhToan',
                kind: 'order',
                color: '#10b981',
                tag: 'Ưu tiên',
                count: daThanhToan.length,
                sig,
                isUnread: readMap.daThanhToan !== sig,
                titleText: `${daThanhToan.length} đơn đã thanh toán online`,
                titleHtml: `<span class="notif-hl">${daThanhToan.length} đơn</span> <b>đã thanh toán online</b>`,
                bodyHtml: daThanhToan.slice(0, 3).map(d => `<b>${escLocal(d.maCode)}</b> (${escLocal(d.tenNguoiNhan)})`).join(', ') + ' — sẵn sàng bàn giao vận chuyển.',
                items: daThanhToan
            });
        }
        if (tonCao.length > 0) {
            const sig = tonCao.map(s => `${s.maSanPham}:${s.soLuongTon}`).join(',');
            alerts.push({
                id: 'tonCao',
                kind: 'product',
                color: '#eab308',
                tag: 'Tồn nhiều',
                count: tonCao.length,
                sig,
                isUnread: readMap.tonCao !== sig,
                titleText: `Tồn kho cao (${tonCao.length} sản phẩm ≥ 30 cái)`,
                titleHtml: `<b>Tồn kho cao</b> <span class="notif-hl">${tonCao.length} sản phẩm ≥ 30 cái</span>`,
                bodyHtml: tonCao.slice(0, 3).map(s => `<b>${escLocal(s.tenSanPham)}</b> (<span class="notif-hl">tồn ${s.soLuongTon}</span>)`).join(', ') + ' — cân nhắc chạy khuyến mãi.',
                items: tonCao
            });
        }

        const totalCount = alerts.reduce((s, a) => s + a.count, 0);
        const unreadCount = alerts.filter(a => a.isUnread).reduce((s, a) => s + a.count, 0);

        return { alerts, totalCount, unreadCount };
    }

    function syncBellBadge(data) {
        const btn = document.getElementById('btnBell');
        if (!btn) return;
        const { unreadCount } = getSystemAlerts(data);
        let badge = btn.querySelector('.bell-badge');
        if (unreadCount > 0) {
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'bell-badge num';
                btn.appendChild(badge);
            }
            badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        } else if (badge) {
            badge.remove();
        }
    }

    function getCounts(data) {
        const danhGias = (data && Array.isArray(data.danhGias)) ? data.danhGias : [];
        const { unreadCount } = getSystemAlerts(data);

        return {
            reviews: danhGias.filter(r => r.trangThai === 'Chờ duyệt').length,
            roadmap: extra.roadmap.filter(r => r.stage === 'review').length,
            notifCount: unreadCount,
            unreadNotif: unreadCount > 0
        };
    }

    function renderAnalytics(ctx) {
        const d = ctx.data;
        const days = (d.bieuDo30Ngay || []).slice(-anRange);
        const totalRev = days.reduce((s, x) => s + x.doanhThu, 0);
        const totalOrd = days.reduce((s, x) => s + x.soDon, 0);
        const estVisits = Math.max(120, totalOrd * 28 + d.sanPhams.length * 19);
        const conv = ((totalOrd / estVisits) * 100).toFixed(2);
        const maxDayRev = Math.max(1, ...days.map(x => x.doanhThu));
        const bestDay = days.reduce((a, b) => (b.doanhThu > a.doanhThu ? b : a), days[0] || { ngayDayDu: '—', doanhThu: 0 });
        const topCat = d.doanhThuTheoDanhMuc.slice().sort((a, b) => b.doanhThu - a.doanhThu)[0] || { tenDanhMuc: '—', doanhThu: 0 };
        const topProds = d.sanPhams.slice().sort((a, b) => b.doanhThu - a.doanhThu).slice(0, 6);
        const maxProdRev = Math.max(1, ...topProds.map(p => p.doanhThu));

        let body = '';
        if (anTab === 'overview') {
            body = `
      <div class="grid g-hero">
        <article class="card fx">
          <div class="card-head"><div><h3>Doanh thu theo ngày (${anRange} ngày)</h3><p>Tổng ${ctx.vnd(totalRev)} · Ngày cao nhất đánh dấu đậm</p></div></div>
          <div style="display:flex;align-items:flex-end;gap:4px;height:210px;padding-top:16px;">
            ${days.map(x => {
                const hPct = Math.max(4, Math.round((x.doanhThu / maxDayRev) * 100));
                const isBest = x.doanhThu === maxDayRev && x.doanhThu > 0;
                return `<div title="${x.ngayDayDu}: ${ctx.vnd(x.doanhThu)} (${x.soDon} đơn)" style="flex:1;height:${hPct}%;border-radius:6px 6px 2px 2px;background:${isBest ? 'var(--accent)' : 'color-mix(in srgb,var(--accent) 45%,var(--soft-2))'};opacity:${x.laCuoiTuan && !isBest ? '0.55' : '1'};"></div>`;
            }).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:0.75rem;color:var(--muted);">
            <span>${days[0]?.ngay || ''}</span><span>${days[Math.floor(days.length / 2)]?.ngay || ''}</span><span>${days[days.length - 1]?.ngay || ''}</span>
          </div>
        </article>
        <article class="card fx tilt">
          <div class="card-head"><div><h3>Điểm nổi bật</h3><p>Tự động tổng hợp từ SQL Server</p></div></div>
          <div class="ins-list">
            <div class="ins"><div><small>Ngày doanh thu cao nhất</small><b>${ctx.vnd(bestDay.doanhThu)}</b></div><span class="muted">${bestDay.ngayDayDu}</span></div>
            <div class="ins"><div><small>Danh mục dẫn đầu</small><b>${ctx.esc(topCat.tenDanhMuc)}</b></div><span class="num">${ctx.vnd(topCat.doanhThu)}</span></div>
            <div class="ins"><div><small>Giá trị đơn trung bình</small><b>${ctx.vnd(totalOrd ? totalRev / totalOrd : 0)}</b></div><span class="muted">${totalOrd} đơn</span></div>
            <div class="ins"><div><small>Sản phẩm đang bán</small><b>${d.thongKe.sanPhamDangBan} / ${d.thongKe.tongSanPham}</b></div><span class="muted">Hiển thị</span></div>
          </div>
        </article>
      </div>`;
        } else if (anTab === 'products') {
            body = `
      <article class="card fx">
        <div class="card-head"><div><h3>Top sản phẩm theo doanh thu</h3><p>Xếp hạng từ đơn hàng thực tế</p></div></div>
        <div class="barlist">
          ${topProds.length === 0 ? `<p class="muted">Chưa có dữ liệu sản phẩm.</p>` : topProds.map((p, i) => `
            <div class="bl-row">
              <span><b>${ctx.esc(p.tenSanPham)}</b><br/><small class="muted">Đã bán ${p.daBan}</small></span>
              <span class="bl-track"><i style="width:${Math.max(4, Math.round(p.doanhThu / maxProdRev * 100))}%;--c:var(--cat-${(i % 5) + 1});"></i></span>
              <b class="num">${ctx.vnd(p.doanhThu)}</b>
            </div>`).join('')}
        </div>
      </article>`;
        } else {
            const topCust = d.khachHangs.slice().sort((a, b) => b.tongChiTieu - a.tongChiTieu).slice(0, 6);
            body = `
      <article class="card fx">
        <div class="card-head"><div><h3>Khách hàng chi tiêu cao nhất</h3><p>Xếp hạng theo tổng đơn hoàn thành</p></div></div>
        <div class="tbl">
          ${topCust.length === 0 ? `<p class="muted">Chưa có khách hàng nào.</p>` : topCust.map(c => `
            <div class="tbl-row" style="grid-template-columns:1fr auto auto;">
              <span class="u-main"><b>${ctx.esc(c.hoTen)}</b><small>${ctx.esc(c.email)}</small></span>
              <span class="muted">${c.soDon} đơn</span>
              <b class="num">${ctx.vnd(c.tongChiTieu)}</b>
            </div>`).join('')}
        </div>
      </article>`;
        }

        return `
    <header class="page-head">
      <div><h1>Phân tích kinh doanh</h1><p>Thống kê chi tiết doanh thu, sản phẩm và khách hàng Nội Thất DAKO</p></div>
      <div class="head-actions">
        <div class="seg">
          ${[7, 14, 30].map(n => `<button type="button" class="${anRange === n ? 'on' : ''}" data-an-range="${n}">${n} ngày</button>`).join('')}
        </div>
        <button type="button" class="btn solid" id="btnAskAiFromAn">Hỏi trợ lý AI</button>
      </div>
    </header>

    <div class="card an-strip">
      <div class="an-cell" style="--c:var(--cat-1)">
        <small>Doanh thu (${anRange} ngày)</small><b class="num">${ctx.vnd(totalRev)}</b>
        <div class="mini-bars">${days.slice(-12).map(x => `<i style="height:${Math.max(12, Math.round(x.doanhThu / maxDayRev * 100))}%"></i>`).join('')}</div>
      </div>
      <div class="an-cell" style="--c:var(--cat-2)">
        <small>Đơn hoàn thành</small><b class="num">${totalOrd}</b>
        <div class="mini-bars">${days.slice(-12).map(x => `<i style="height:${Math.max(12, Math.min(100, x.soDon * 25))}%"></i>`).join('')}</div>
      </div>
      <div class="an-cell" style="--c:var(--cat-5)">
        <small>Lượt xem ước tính</small><b class="num">${estVisits.toLocaleString('vi-VN')}</b>
        <div class="mini-bars">${days.slice(-12).map((_, i) => `<i style="height:${30 + (i * 17) % 65}%"></i>`).join('')}</div>
      </div>
      <div class="an-cell" style="--c:var(--cat-4)">
        <small>Tỷ lệ chuyển đổi</small><b class="num">${conv}%</b>
        <div class="mini-bars">${days.slice(-12).map((_, i) => `<i style="height:${25 + (i * 23) % 70}%"></i>`).join('')}</div>
      </div>
    </div>

    <div class="an-tabs">
      <button type="button" class="an-tab ${anTab === 'overview' ? 'on' : ''}" data-an-tab="overview">Tổng quan doanh thu</button>
      <button type="button" class="an-tab ${anTab === 'products' ? 'on' : ''}" data-an-tab="products">Hiệu suất sản phẩm</button>
      <button type="button" class="an-tab ${anTab === 'customers' ? 'on' : ''}" data-an-tab="customers">Phân tích khách hàng</button>
    </div>
    ${body}`;
    }

    function bindAnalytics(view, ctx) {
        view.querySelectorAll('[data-an-range]').forEach(b => b.addEventListener('click', () => { anRange = Number(b.dataset.anRange); ctx.renderPage(); }));
        view.querySelectorAll('[data-an-tab]').forEach(b => b.addEventListener('click', () => { anTab = b.dataset.anTab; ctx.renderPage(); }));
        document.getElementById('btnAskAiFromAn')?.addEventListener('click', () => openAiDrawer(ctx));
    }

    function renderPlans(ctx) {
        const totalSubs = extra.plans.reduce((s, p) => s + p.subscribers, 0);
        const totalMrr = extra.plans.reduce((s, p) => s + p.subscribers * p.price, 0);
        return `
    <header class="page-head">
      <div><h1>Gói dịch vụ Thiết kế & Thi công</h1><p>${totalSubs} khách đăng ký · Doanh thu dự kiến ${ctx.vnd(totalMrr)}</p></div>
      <div class="head-actions"><button type="button" class="btn solid" id="btnAddPlan">+ Thêm gói dịch vụ</button></div>
    </header>
    <div class="grid g-3">
      <article class="card kpi fx"><div class="kpi-val num">${ctx.vnd(totalMrr)}</div><div class="kpi-label">Tổng giá trị gói</div></article>
      <article class="card kpi fx"><div class="kpi-val num">${totalSubs}</div><div class="kpi-label">Khách đã đăng ký</div></article>
      <article class="card kpi fx"><div class="kpi-val num">${extra.plans.filter(p => p.visible).length}/${extra.plans.length}</div><div class="kpi-label">Gói đang mở bán</div></article>
    </div>
    <article class="card">
      <div class="plan-grid">
        ${extra.plans.map(p => `
          <div class="plan-card ${p.featured ? 'featured' : ''} ${p.visible ? '' : 'off'}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <b>${ctx.esc(p.name)}</b>
              ${p.featured ? `<span class="status-pill s-ok"><i></i>Phổ biến nhất</span>` : ''}
            </div>
            <div class="plan-price num">${ctx.vnd(p.price)}</div>
            <p class="muted" style="font-size:0.83rem;">${ctx.esc(p.desc)}</p>
            <ul class="plan-perks">${p.perks.map(k => `<li>✓ ${ctx.esc(k)}</li>`).join('')}</ul>
            <div style="margin-top:auto;padding-top:0.75rem;display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);">
              <button type="button" class="toggle ${p.visible ? 'on' : ''}" data-toggle-plan="${p.id}"><i></i></button>
              <button type="button" class="btn sm" data-edit-plan="${p.id}">Sửa giá</button>
            </div>
          </div>`).join('')}
      </div>
    </article>`;
    }

    function bindPlans(view, ctx) {
        document.getElementById('btnAddPlan')?.addEventListener('click', () => {
            const close = ctx.openSheet({
                title: 'Thêm gói dịch vụ mới',
                bodyHtml: `<form id="plForm" class="form">
          <label class="field"><span>Tên gói *</span><input class="input" name="name" required placeholder="Gói Văn Phòng Hiện Đại"/></label>
          <label class="field"><span>Giá gói (VNĐ) *</span><input class="input" type="number" name="price" required placeholder="8500000"/></label>
          <label class="field"><span>Mô tả ngắn</span><textarea class="input" name="desc"></textarea></label>
        </form>`,
                footHtml: `<button type="submit" form="plForm" class="btn solid">Lưu gói</button>`
            });
            document.getElementById('plForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                extra.plans.push({ id: 'pl' + Date.now(), name: fd.get('name'), price: Number(fd.get('price')), desc: fd.get('desc') || '', perks: ['Tư vấn chuyên sâu 1-1', 'Ưu đãi mua nội thất DAKO'], subscribers: 0, visible: true, featured: false });
                await save(); close(); ctx.toast('Đã thêm gói dịch vụ.'); ctx.renderPage();
            });
        });

        view.querySelectorAll('[data-toggle-plan]').forEach(b => b.addEventListener('click', async () => {
            const p = extra.plans.find(x => x.id === b.dataset.togglePlan);
            if (p) { p.visible = !p.visible; await save(); ctx.toast(p.visible ? 'Đã bật hiển thị gói.' : 'Đã ẩn gói.'); ctx.renderPage(); }
        }));

        view.querySelectorAll('[data-edit-plan]').forEach(b => b.addEventListener('click', () => {
            const p = extra.plans.find(x => x.id === b.dataset.editPlan);
            if (!p) return;
            const close = ctx.openSheet({
                title: `Sửa giá: ${p.name}`,
                bodyHtml: `<form id="plEdit" class="form"><label class="field"><span>Giá mới (VNĐ)</span><input class="input" type="number" name="price" value="${p.price}" required/></label></form>`,
                footHtml: `<button type="submit" form="plEdit" class="btn solid">Cập nhật</button>`
            });
            document.getElementById('plEdit').addEventListener('submit', async (e) => {
                e.preventDefault();
                p.price = Number(new FormData(e.target).get('price'));
                await save(); close(); ctx.toast('Đã cập nhật giá gói.'); ctx.renderPage();
            });
        }));
    }

    function renderCoupons(ctx) {
        const list = extra.coupons.filter(c => cpnFilter === 'all' || (cpnFilter === 'active' ? c.active : !c.active));
        return `
    <header class="page-head">
      <div><h1>Mã giảm giá & Khuyến mãi</h1><p>${extra.coupons.filter(c => c.active).length} mã đang hoạt động</p></div>
      <div class="head-actions"><button type="button" class="btn solid" id="btnAddCpn">+ Tạo mã giảm giá</button></div>
    </header>
    <div class="toolbar">
      <div class="seg">
        <button type="button" class="${cpnFilter === 'all' ? 'on' : ''}" data-cpn-f="all">Tất cả (${extra.coupons.length})</button>
        <button type="button" class="${cpnFilter === 'active' ? 'on' : ''}" data-cpn-f="active">Đang chạy</button>
        <button type="button" class="${cpnFilter === 'paused' ? 'on' : ''}" data-cpn-f="paused">Tạm dừng</button>
      </div>
    </div>
    <div class="grid g-3">
      ${list.map(c => {
            const pct = c.limit ? Math.min(100, Math.round((c.used / c.limit) * 100)) : 50;
            return `
        <article class="card fx tilt coupon">
          <div class="cpn-top">
            <button type="button" class="cpn-code" data-copy-cpn="${ctx.esc(c.code)}" title="Bấm để sao chép">${ctx.esc(c.code)}</button>
            <span class="status-pill ${c.active ? 's-ok' : 's-warn'}"><i></i>${c.active ? 'Đang chạy' : 'Tạm dừng'}</span>
          </div>
          <div class="cpn-val num">${c.type === 'percent' ? `${c.value}%` : ctx.vnd(c.value)} <small style="font-size:0.85rem;font-weight:500;color:var(--muted);">giảm</small></div>
          <div class="cpn-cut"></div>
          <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--muted);">
            <span>Đã dùng: <b style="color:var(--ink)">${c.used}/${c.limit || '∞'}</b></span>
            <span>Hết hạn: ${ctx.esc(c.expires || 'Không giới hạn')}</span>
          </div>
          <div class="gm-bar"><i style="width:${pct}%"></i></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.25rem;">
            <button type="button" class="toggle ${c.active ? 'on' : ''}" data-toggle-cpn="${c.id}"><i></i></button>
            <button type="button" class="btn sm danger-soft" data-del-cpn="${c.id}">Xóa</button>
          </div>
        </article>`;
        }).join('')}
    </div>`;
    }

    function bindCoupons(view, ctx) {
        view.querySelectorAll('[data-cpn-f]').forEach(b => b.addEventListener('click', () => { cpnFilter = b.dataset.cpnF; ctx.renderPage(); }));
        view.querySelectorAll('[data-copy-cpn]').forEach(b => b.addEventListener('click', () => {
            navigator.clipboard?.writeText(b.dataset.copyCpn);
            ctx.toast(`Đã sao chép mã ${b.dataset.copyCpn}`);
        }));
        view.querySelectorAll('[data-toggle-cpn]').forEach(b => b.addEventListener('click', async () => {
            const c = extra.coupons.find(x => x.id === b.dataset.toggleCpn);
            if (c) { c.active = !c.active; await save(); ctx.toast(c.active ? `Đã bật mã ${c.code}` : `Đã tạm dừng ${c.code}`); ctx.renderPage(); }
        }));
        view.querySelectorAll('[data-del-cpn]').forEach(b => b.addEventListener('click', async () => {
            if (!confirm('Xóa mã giảm giá này?')) return;
            extra.coupons = extra.coupons.filter(x => x.id !== b.dataset.delCpn);
            await save(); ctx.toast('Đã xóa mã giảm giá.'); ctx.renderPage();
        }));
        document.getElementById('btnAddCpn')?.addEventListener('click', () => {
            const close = ctx.openSheet({
                title: 'Tạo mã giảm giá mới',
                bodyHtml: `<form id="cpnForm" class="form">
          <div class="field-row">
            <label class="field"><span>Mã code *</span><input class="input" name="code" required placeholder="DAKO20"/></label>
            <label class="field"><span>Loại giảm</span><select class="input" name="type"><option value="percent">Theo phần trăm (%)</option><option value="fixed">Số tiền cố định (VNĐ)</option></select></label>
          </div>
          <div class="field-row">
            <label class="field"><span>Giá trị giảm *</span><input class="input" type="number" name="value" required placeholder="15"/></label>
            <label class="field"><span>Giới hạn lượt dùng</span><input class="input" type="number" name="limit" value="100"/></label>
          </div>
          <label class="field"><span>Ngày hết hạn</span><input class="input" type="date" name="expires"/></label>
        </form>`,
                footHtml: `<button type="submit" form="cpnForm" class="btn solid">Tạo mã</button>`
            });
            document.getElementById('cpnForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                extra.coupons.unshift({ id: 'cp' + Date.now(), code: String(fd.get('code')).trim().toUpperCase(), type: fd.get('type'), value: Number(fd.get('value')), limit: Number(fd.get('limit')) || null, used: 0, expires: fd.get('expires') || '', active: true });
                await save(); close(); ctx.toast('Đã tạo mã giảm giá.'); ctx.renderPage();
            });
        });
    }

    function renderReviews(ctx) {
        const all = Array.isArray(ctx.data.danhGias) ? ctx.data.danhGias : [];
        const pub = all.filter(r => r.trangThai === 'Đã duyệt');
        const pendingCount = all.filter(r => r.trangThai === 'Chờ duyệt').length;
        const avg = pub.length ? (pub.reduce((s, r) => s + r.soSao, 0) / pub.length).toFixed(1) : '0.0';
        const list = all.filter(r =>
            revFilter === 'all' ||
            (revFilter === 'pending' && r.trangThai === 'Chờ duyệt') ||
            (revFilter === 'published' && r.trangThai === 'Đã duyệt') ||
            (revFilter === 'hidden' && r.trangThai === 'Đã ẩn')
        );

        return `
    <header class="page-head">
      <div><h1>Đánh giá khách hàng</h1><p>${pendingCount} đánh giá đang chờ duyệt · Dữ liệu thật từ SQL Server</p></div>
    </header>
    <div class="rev-layout">
      <article class="card" style="text-align:center;">
        <div style="font-size:3rem;font-weight:800;line-height:1;">${avg}</div>
        <div style="color:#d0a23f;font-size:1.2rem;margin:0.35rem 0;">★★★★★</div>
        <small class="muted">Từ ${pub.length} đánh giá đang hiển thị</small>
      </article>
      <div>
        <div class="toolbar">
          <div class="seg">
            <button type="button" class="${revFilter === 'all' ? 'on' : ''}" data-rev-f="all">Tất cả (${all.length})</button>
            <button type="button" class="${revFilter === 'pending' ? 'on' : ''}" data-rev-f="pending">Chờ duyệt (${pendingCount})</button>
            <button type="button" class="${revFilter === 'published' ? 'on' : ''}" data-rev-f="published">Đang hiện</button>
            <button type="button" class="${revFilter === 'hidden' ? 'on' : ''}" data-rev-f="hidden">Đã ẩn</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.85rem;">
          ${list.length === 0 ? `<article class="card"><p class="muted" style="margin:0;">Chưa có đánh giá nào trong mục này.</p></article>` : list.map(r => `
            <article class="card rev-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div><b>${ctx.esc(r.tenSanPham)}</b><br/><small class="muted">${ctx.esc(r.tenKhachHang)} · Đơn ${ctx.esc(r.maDonCode)} · ${ctx.esc(r.ngayTao)}</small></div>
                <span class="status-pill ${r.trangThai === 'Đã duyệt' ? 's-ok' : r.trangThai === 'Chờ duyệt' ? 's-warn' : 's-bad'}"><i></i>${ctx.esc(r.trangThai)}</span>
              </div>
              <div style="color:#d0a23f;">${'★'.repeat(r.soSao)}${'☆'.repeat(5 - r.soSao)}</div>
              <p>${ctx.esc(r.noiDung)}</p>
              ${r.phanHoiAdmin ? `<div class="rev-reply"><b>Phản hồi của DAKO:</b> ${ctx.esc(r.phanHoiAdmin)}</div>` : ''}
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                ${r.trangThai !== 'Đã duyệt' ? `<button type="button" class="btn sm solid" data-rev-st="${r.maDanhGia}" data-st="Đã duyệt">Duyệt hiển thị</button>` : ''}
                ${r.trangThai !== 'Đã ẩn' ? `<button type="button" class="btn sm" data-rev-st="${r.maDanhGia}" data-st="Đã ẩn">Ẩn</button>` : ''}
                <button type="button" class="btn sm" data-rev-reply="${r.maDanhGia}">${r.phanHoiAdmin ? 'Sửa phản hồi' : 'Trả lời'}</button>
              </div>
            </article>`).join('')}
        </div>
      </div>
    </div>`;
    }

    function bindReviews(view, ctx) {
        const all = Array.isArray(ctx.data.danhGias) ? ctx.data.danhGias : [];
        view.querySelectorAll('[data-rev-f]').forEach(b => b.addEventListener('click', () => { revFilter = b.dataset.revF; ctx.renderPage(); }));
        view.querySelectorAll('[data-rev-st]').forEach(b => b.addEventListener('click', async () => {
            const id = Number(b.dataset.revSt);
            const st = b.dataset.st;
            const fd = new FormData();
            fd.append('maDanhGia', id);
            fd.append('trangThai', st);
            const res = await fetch('/Admin/Dashboard/CapNhatDanhGia', { method: 'POST', body: fd });
            const rs = await res.json();
            if (rs.success) {
                const item = all.find(x => x.maDanhGia === id);
                if (item) item.trangThai = st;
                ctx.toast(rs.message);
                ctx.render();
            }
        }));
        view.querySelectorAll('[data-rev-reply]').forEach(b => b.addEventListener('click', () => {
            const id = Number(b.dataset.revReply);
            const r = all.find(x => x.maDanhGia === id);
            if (!r) return;
            const close = ctx.openSheet({
                title: `Trả lời ${r.tenKhachHang}`,
                sub: r.noiDung,
                bodyHtml: `<form id="repForm" class="form"><label class="field"><span>Nội dung phản hồi</span><textarea class="input" name="reply" required>${ctx.esc(r.phanHoiAdmin)}</textarea></label></form>`,
                footHtml: `<button type="submit" form="repForm" class="btn solid">Gửi phản hồi</button>`
            });
            document.getElementById('repForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const reply = new FormData(e.target).get('reply');
                const fd = new FormData();
                fd.append('maDanhGia', id);
                fd.append('trangThai', 'Đã duyệt');
                fd.append('phanHoiAdmin', reply);
                const res = await fetch('/Admin/Dashboard/CapNhatDanhGia', { method: 'POST', body: fd });
                const rs = await res.json();
                if (rs.success) {
                    r.phanHoiAdmin = String(reply);
                    r.trangThai = 'Đã duyệt';
                    close();
                    ctx.toast('Đã lưu phản hồi.');
                    ctx.render();
                }
            });
        }));
    }

    function renderGoals(ctx) {
        const tk = ctx.data.thongKe;
        const computed = extra.goals.map(g => {
            let cur = g.current;
            if (g.auto) {
                if (g.metric === 'revenue') cur = tk.doanhThuThangNay;
                if (g.metric === 'orders') cur = tk.tongDonHang;
                if (g.metric === 'products') cur = tk.tongSanPham;
            }
            const pct = Math.min(100, Math.round((cur / Math.max(1, g.target)) * 100));
            return { ...g, cur, pct };
        });
        const avgPct = computed.length ? Math.round(computed.reduce((s, g) => s + g.pct, 0) / computed.length) : 0;

        return `
    <header class="page-head">
      <div><h1>Mục tiêu kinh doanh</h1><p>Tiến độ trung bình đạt ${avgPct}% trên ${computed.length} mục tiêu</p></div>
      <div class="head-actions"><button type="button" class="btn solid" id="btnAddGoal">+ Thêm mục tiêu</button></div>
    </header>
    <div class="grid g-3">
      ${computed.map(g => `
        <article class="card fx tilt" style="display:flex;flex-direction:column;gap:0.75rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b>${ctx.esc(g.title)}</b>
            <span class="status-pill ${g.pct >= 80 ? 's-ok' : g.pct >= 40 ? 's-warn' : 's-bad'}"><i></i>${g.pct}%</span>
          </div>
          <div style="font-size:1.35rem;font-weight:700;" class="num">
            ${g.metric === 'revenue' ? ctx.vnd(g.cur) : g.cur}
            <span class="muted" style="font-size:0.9rem;font-weight:500;">/ ${g.metric === 'revenue' ? ctx.vnd(g.target) : g.target}</span>
          </div>
          <div class="gm-bar"><i style="width:${g.pct}%"></i></div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;color:var(--muted);">
            <span>Hạn: ${ctx.esc(g.due)} · ${g.auto ? 'Tự động từ SQL' : 'Cập nhật tay'}</span>
            <button type="button" class="btn sm danger-soft" data-del-goal="${g.id}">Xóa</button>
          </div>
        </article>`).join('')}
    </div>`;
    }

    function bindGoals(view, ctx) {
        view.querySelectorAll('[data-del-goal]').forEach(b => b.addEventListener('click', async () => {
            extra.goals = extra.goals.filter(x => x.id !== b.dataset.delGoal);
            await save(); ctx.toast('Đã xóa mục tiêu.'); ctx.renderPage();
        }));
        document.getElementById('btnAddGoal')?.addEventListener('click', () => {
            const close = ctx.openSheet({
                title: 'Thêm mục tiêu mới',
                bodyHtml: `<form id="gForm" class="form">
          <label class="field"><span>Tên mục tiêu *</span><input class="input" name="title" required placeholder="Doanh thu Sofa quý 4"/></label>
          <div class="field-row">
            <label class="field"><span>Chỉ số</span><select class="input" name="metric"><option value="revenue">Doanh thu (VNĐ)</option><option value="orders">Số đơn hàng</option><option value="products">Số sản phẩm</option><option value="custom">Tự nhập tay</option></select></label>
            <label class="field"><span>Mục tiêu *</span><input class="input" type="number" name="target" required placeholder="100000000"/></label>
          </div>
          <label class="field"><span>Hạn hoàn thành</span><input class="input" type="date" name="due" required/></label>
        </form>`,
                footHtml: `<button type="submit" form="gForm" class="btn solid">Lưu mục tiêu</button>`
            });
            document.getElementById('gForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const metric = fd.get('metric');
                extra.goals.push({ id: 'g' + Date.now(), title: fd.get('title'), metric, target: Number(fd.get('target')), current: 0, auto: metric !== 'custom', due: fd.get('due') });
                await save(); close(); ctx.toast('Đã thêm mục tiêu mới.'); ctx.renderPage();
            });
        });
    }

    function renderRoadmap(ctx) {
        const stages = [
            { id: 'idea', label: 'Ý tưởng' },
            { id: 'design', label: 'Thiết kế' },
            { id: 'build', label: 'Đang làm' },
            { id: 'review', label: 'Kiểm duyệt' },
            { id: 'released', label: 'Hoàn thành' }
        ];
        return `
    <header class="page-head">
      <div><h1>Kế hoạch & Lộ trình (Kanban)</h1><p>Quản lý tiến độ ra mắt sản phẩm và tính năng mới (${extra.roadmap.length} đầu việc)</p></div>
      <div class="head-actions"><button type="button" class="btn solid" id="btnAddRm">+ Thêm đầu việc</button></div>
    </header>
    <div class="board">
      ${stages.map(st => {
            const items = extra.roadmap.filter(x => x.stage === st.id);
            return `
        <div class="col">
          <div class="col-head"><span>${st.label}</span><span class="status-pill">${items.length}</span></div>
          ${items.map(it => `
            <div class="deal-card">
              <small class="muted">${ctx.esc(it.category)}</small>
              <b>${ctx.esc(it.title)}</b>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.4rem;">
                <small class="muted">Dự kiến: ${ctx.esc(it.eta || '—')}</small>
                <div style="display:flex;gap:4px;">
                  <button type="button" class="btn sm" data-move-rm="${it.id}" title="Chuyển sang bước tiếp theo">→</button>
                  <button type="button" class="btn sm danger-soft" data-del-rm="${it.id}">×</button>
                </div>
              </div>
            </div>`).join('')}
        </div>`;
        }).join('')}
    </div>`;
    }

    function bindRoadmap(view, ctx) {
        const order = ['idea', 'design', 'build', 'review', 'released'];
        view.querySelectorAll('[data-move-rm]').forEach(b => b.addEventListener('click', async () => {
            const it = extra.roadmap.find(x => x.id === b.dataset.moveRm);
            if (it) {
                const idx = order.indexOf(it.stage);
                it.stage = order[(idx + 1) % order.length];
                await save(); ctx.toast(`Đã chuyển "${it.title}" sang bước tiếp theo.`); ctx.render();
            }
        }));
        view.querySelectorAll('[data-del-rm]').forEach(b => b.addEventListener('click', async () => {
            extra.roadmap = extra.roadmap.filter(x => x.id !== b.dataset.delRm);
            await save(); ctx.render();
        }));
        document.getElementById('btnAddRm')?.addEventListener('click', () => {
            const close = ctx.openSheet({
                title: 'Thêm đầu việc lộ trình',
                bodyHtml: `<form id="rmForm" class="form">
          <label class="field"><span>Tiêu đề *</span><input class="input" name="title" required placeholder="Ra mắt bộ sưu tập đèn ngủ"/></label>
          <div class="field-row">
            <label class="field"><span>Nhóm</span><input class="input" name="category" value="Sản phẩm"/></label>
            <label class="field"><span>Ngày dự kiến</span><input class="input" type="date" name="eta"/></label>
          </div>
        </form>`,
                footHtml: `<button type="submit" form="rmForm" class="btn solid">Thêm</button>`
            });
            document.getElementById('rmForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                extra.roadmap.unshift({ id: 'rm' + Date.now(), title: fd.get('title'), category: fd.get('category'), stage: 'idea', votes: 1, eta: fd.get('eta') });
                await save(); close(); ctx.toast('Đã thêm đầu việc mới.'); ctx.render();
            });
        });
    }

    function renderCalendar(ctx) {
        const y = calMonth.getFullYear(), m = calMonth.getMonth();
        const first = new Date(y, m, 1);
        const startOffset = (first.getDay() + 6) % 7;
        const startDate = new Date(y, m, 1 - startOffset);
        const todayIso = new Date().toISOString().slice(0, 10);
        const cells = Array.from({ length: 42 }, (_, i) => {
            const dt = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
            const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
            return { dt, iso, out: dt.getMonth() !== m, evs: extra.events.filter(e => e.date === iso) };
        });
        const dayEvs = extra.events.filter(e => e.date === calSelected);

        return `
    <header class="page-head">
      <div><h1>Lịch vận hành & Sự kiện</h1><p>Tháng ${m + 1}/${y} · ${extra.events.length} sự kiện đã lên lịch</p></div>
      <div class="head-actions">
        <button type="button" class="btn" id="btnCalToday">Hôm nay</button>
        <button type="button" class="btn solid" id="btnAddEv">+ Thêm sự kiện</button>
      </div>
    </header>
    <div class="g-cal">
      <article class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <button type="button" class="btn sm" id="btnCalPrev">← Tháng trước</button>
          <h3>Tháng ${m + 1} / ${y}</h3>
          <button type="button" class="btn sm" id="btnCalNext">Tháng sau →</button>
        </div>
        <div class="month">
          ${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<span class="mwd">${w}</span>`).join('')}
          ${cells.map(c => `
            <button type="button" class="mday ${c.out ? 'out' : ''} ${c.iso === todayIso ? 'today' : ''} ${c.iso === calSelected ? 'on' : ''}" data-cal-day="${c.iso}">
              <b class="num">${c.dt.getDate()}</b>
              ${c.evs.slice(0, 2).map(e => `<span class="mchip">${ctx.esc(e.title)}</span>`).join('')}
            </button>`).join('')}
        </div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Sự kiện ngày ${calSelected}</h3><p>${dayEvs.length} sự kiện</p></div></div>
        <div style="display:flex;flex-direction:column;gap:0.6rem;">
          ${dayEvs.length === 0 ? `<p class="muted">Ngày này chưa có sự kiện.</p>` : dayEvs.map(e => `
            <div class="ins">
              <div><b>${ctx.esc(e.title)}</b><small>${ctx.esc(e.time)} · ${ctx.esc(e.note || e.type)}</small></div>
              <button type="button" class="btn sm danger-soft" data-del-ev="${e.id}">Xóa</button>
            </div>`).join('')}
        </div>
      </article>
    </div>`;
    }

    function bindCalendar(view, ctx) {
        document.getElementById('btnCalPrev')?.addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); ctx.renderPage(); });
        document.getElementById('btnCalNext')?.addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); ctx.renderPage(); });
        document.getElementById('btnCalToday')?.addEventListener('click', () => { const n = new Date(); calMonth = new Date(n.getFullYear(), n.getMonth(), 1); calSelected = n.toISOString().slice(0, 10); ctx.renderPage(); });
        view.querySelectorAll('[data-cal-day]').forEach(b => b.addEventListener('click', () => { calSelected = b.dataset.calDay; ctx.renderPage(); }));
        view.querySelectorAll('[data-del-ev]').forEach(b => b.addEventListener('click', async () => {
            extra.events = extra.events.filter(x => x.id !== b.dataset.delEv);
            await save(); ctx.toast('Đã xóa sự kiện.'); ctx.renderPage();
        }));
        document.getElementById('btnAddEv')?.addEventListener('click', () => {
            const close = ctx.openSheet({
                title: 'Thêm sự kiện mới',
                bodyHtml: `<form id="evForm" class="form">
          <label class="field"><span>Tên sự kiện *</span><input class="input" name="title" required placeholder="Nhập hàng gỗ sồi đợt mới"/></label>
          <div class="field-row">
            <label class="field"><span>Ngày *</span><input class="input" type="date" name="date" value="${calSelected}" required/></label>
            <label class="field"><span>Giờ</span><input class="input" type="time" name="time" value="09:00"/></label>
          </div>
          <label class="field"><span>Ghi chú</span><input class="input" name="note" placeholder="Địa điểm hoặc mô tả..."/></label>
        </form>`,
                footHtml: `<button type="submit" form="evForm" class="btn solid">Lưu sự kiện</button>`
            });
            document.getElementById('evForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                extra.events.push({ id: 'ev' + Date.now(), title: fd.get('title'), date: fd.get('date'), time: fd.get('time'), type: 'event', note: fd.get('note') });
                await save(); close(); ctx.toast('Đã thêm sự kiện vào lịch.'); ctx.renderPage();
            });
        });
    }

    function answerAi(q, ctx) {
        const t = q.toLowerCase();
        const d = ctx.data;
        const tk = d.thongKe;
        if (t.includes('doanh thu') || t.includes('bán')) {
            return `Doanh thu tháng này của DAKO đạt **${ctx.vnd(tk.doanhThuThangNay)}** (hôm nay: ${ctx.vnd(tk.doanhThuHomNay)}). Tổng doanh thu tích lũy là **${ctx.vnd(tk.tongDoanhThu)}** từ ${tk.donHoanThanh} đơn hoàn thành.`;
        }
        if (t.includes('đơn') || t.includes('chờ')) {
            return `Hiện có tổng cộng **${tk.tongDonHang} đơn hàng**, trong đó **${tk.donChoXacNhan} đơn đang chờ xác nhận**. Bạn có thể vào mục Đơn hàng để duyệt ngay.`;
        }
        if (t.includes('sản phẩm') || t.includes('kho')) {
            const het = d.sanPhams.filter(s => s.soLuongTon <= 3).length;
            return `Kho đang có **${tk.tongSanPham} sản phẩm** (${tk.sanPhamDangBan} đang hiển thị). Có **${het} sản phẩm** sắp hết hàng (tồn kho ≤ 3).`;
        }
        if (t.includes('khách')) {
            return `Hệ thống hiện có **${tk.tongKhachHang} khách hàng** đăng ký và **${tk.tongQuanTri} quản trị viên**.`;
        }
        return `Tổng quan nhanh DAKO: Doanh thu tháng **${ctx.vnd(tk.doanhThuThangNay)}**, **${tk.tongDonHang} đơn hàng**, **${tk.tongSanPham} sản phẩm**, **${tk.tongKhachHang} khách hàng**. Bạn có thể hỏi về doanh thu, đơn chờ duyệt, tồn kho hoặc khách hàng.`;
    }

    function renderAiDrawer(ctx) {
        const box = document.getElementById('aiDrawer');
        if (!aiOpen) { box.innerHTML = ''; return; }
        box.innerHTML = `
    <aside class="ai-panel">
      <div class="ai-head">
        <div><b>Trợ lý AI DAKO</b><br/><small class="muted">Phân tích dữ liệu SQL trực tiếp</small></div>
        <button type="button" class="btn sm" id="btnCloseAi">Đóng</button>
      </div>
      <div class="ai-msgs" id="aiMsgList">
        ${aiMsgs.length === 0 ? `<div class="ai-bubble bot">Xin chào ${ctx.esc(ctx.data.admin.hoTen)}! Bạn cần mình kiểm tra nhanh doanh thu, đơn chờ duyệt hay tồn kho hôm nay?</div>` :
                aiMsgs.map(m => `<div class="ai-bubble ${m.who}">${ctx.esc(m.text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</div>`).join('')}
      </div>
      <div class="ai-sugs">
        <button type="button" class="ai-sug" data-ai-q="Doanh thu tháng này bao nhiêu?">Doanh thu tháng này?</button>
        <button type="button" class="ai-sug" data-ai-q="Có bao nhiêu đơn chờ duyệt?">Đơn đang chờ duyệt?</button>
        <button type="button" class="ai-sug" data-ai-q="Kiểm tra tồn kho sản phẩm">Kiểm tra tồn kho?</button>
        <button type="button" class="ai-sug" data-ai-q="Thống kê khách hàng">Thống kê khách hàng?</button>
      </div>
      <form class="ai-form" id="aiForm">
        <input class="input" id="aiInput" placeholder="Nhập câu hỏi quản trị..." autocomplete="off"/>
        <button type="submit" class="btn solid sm">Gửi</button>
      </form>
    </aside>`;

        document.getElementById('btnCloseAi').addEventListener('click', () => { aiOpen = false; renderAiDrawer(ctx); });
        const ask = (txt) => {
            if (!txt.trim()) return;
            aiMsgs.push({ who: 'me', text: txt.trim() });
            aiMsgs.push({ who: 'bot', text: answerAi(txt, ctx) });
            renderAiDrawer(ctx);
            const list = document.getElementById('aiMsgList');
            if (list) list.scrollTop = list.scrollHeight;
        };
        box.querySelectorAll('[data-ai-q]').forEach(b => b.addEventListener('click', () => ask(b.dataset.aiQ)));
        document.getElementById('aiForm').addEventListener('submit', (e) => {
            e.preventDefault();
            ask(document.getElementById('aiInput').value);
        });
    }

    function openAiDrawer(ctx) {
        aiOpen = !aiOpen;
        renderAiDrawer(ctx);
    }

    function openNotifDetail(ctx, alert) {
        const readMap = getReadMap();
        readMap[alert.id] = alert.sig;
        saveReadMap(readMap);
        syncBellBadge(ctx.data);

        const rowsHtml = alert.kind === 'product'
            ? alert.items.map(s => `
                <div class="notif-detail-row" style="--nt-color:${alert.color}">
                    <div>
                        <b>${ctx.esc(s.tenSanPham)}</b>
                        <div class="muted" style="font-size:0.78rem;">${ctx.esc(s.tenDanhMuc)} · Giá <b style="color:var(--ink);">${ctx.vnd(s.giaBan)}</b></div>
                    </div>
                    <span class="notif-hl num">${s.soLuongTon === 0 ? 'Hết hàng' : `Tồn ${s.soLuongTon}`}</span>
                </div>`).join('')
            : alert.items.map(o => `
                <div class="notif-detail-row" style="--nt-color:${alert.color}">
                    <div>
                        <b>${ctx.esc(o.maCode)} · ${ctx.esc(o.tenNguoiNhan)}</b>
                        <div class="muted" style="font-size:0.78rem;">${ctx.esc(o.soDienThoaiNhan)} · ${ctx.esc(o.ngayDat)}</div>
                    </div>
                    <span class="notif-hl num">${ctx.vnd(o.tongTien)}</span>
                </div>`).join('');

        ctx.openSheet({
            title: alert.titleText,
            sub: `Chi tiết ${alert.items.length} mục cần xử lý`,
            bodyHtml: `<div style="display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow:auto;">${rowsHtml}</div>`,
            footHtml: `<button type="button" class="btn" id="btnNotifBack">← Quay lại danh sách</button>`
        });

        document.getElementById('btnNotifBack')?.addEventListener('click', () => openNotifModal(ctx));
    }

    function openNotifModal(ctx) {
        const sps = ctx.data.sanPhams || [];
        const { alerts, totalCount, unreadCount } = getSystemAlerts(ctx.data);

        const bodyHtml = alerts.length > 0
            ? `<div style="display:flex;flex-direction:column;gap:10px;">
                ${alerts.map(a => `
                    <button type="button" class="notif-item ${a.isUnread ? 'unread' : ''}" data-notif-id="${a.id}" style="--nt-color:${a.color}">
                        <div style="flex:1;min-width:0;">
                            <div class="notif-title-row">
                                ${a.isUnread ? `<i class="notif-unread-dot" title="Thông báo mới"></i>` : ''}
                                <span>${a.titleHtml}</span>
                            </div>
                            <div class="notif-body">${a.bodyHtml}</div>
                        </div>
                        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex-shrink:0;">
                            <span class="notif-tag">${ctx.esc(a.tag)}</span>
                            <small class="muted" style="font-size:0.74rem;">Xem chi tiết →</small>
                        </div>
                    </button>`).join('')}
               </div>`
            : `<div class="ins">
                <div><b>Kho hàng và đơn hàng đang ổn định</b><small>Hiện có ${sps.length} sản phẩm đang quản lý, chưa có cảnh báo cần xử lý gấp.</small></div>
                <small class="muted">Ổn định</small>
               </div>`;

        const close = ctx.openSheet({
            title: `Thông báo vận hành hệ thống${totalCount > 0 ? ` (${totalCount > 99 ? '99+' : totalCount})` : ''}`,
            sub: unreadCount > 0
                ? `Có ${unreadCount} mục mới chưa xem · Bấm từng dòng để xem chi tiết`
                : 'Tất cả thông báo đã được xem · Bấm từng dòng để xem chi tiết',
            bodyHtml,
            footHtml: `<button type="button" class="btn solid" id="btnReadAllNotif">Đã nắm thông tin</button>`
        });

        document.querySelectorAll('[data-notif-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const alert = alerts.find(x => x.id === btn.dataset.notifId);
                if (alert) openNotifDetail(ctx, alert);
            });
        });

        document.getElementById('btnReadAllNotif')?.addEventListener('click', () => {
            const readMap = getReadMap();
            alerts.forEach(a => { readMap[a.id] = a.sig; });
            saveReadMap(readMap);
            syncBellBadge(ctx.data);
            close();
        });
    }

    return {
        init, getCounts,
        renderAnalytics, bindAnalytics,
        renderPlans, bindPlans,
        renderCoupons, bindCoupons,
        renderReviews, bindReviews,
        renderGoals, bindGoals,
        renderRoadmap, bindRoadmap,
        renderCalendar, bindCalendar,
        openAiDrawer, openNotifModal
    };
})();