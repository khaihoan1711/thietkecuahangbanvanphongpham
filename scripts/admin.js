// ============================================================
// KHU QUẢN TRỊ (#quan-tri): chỉ tài khoản Admin vào được
// Dashboard, quản lý sản phẩm, danh mục, đơn hàng và người dùng.
// ============================================================

const adminRoot = document.getElementById("admin-root");

// Từ mức tồn kho này trở xuống được coi là sắp hết hàng.
const LOW_STOCK_LIMIT = 20;

const adminSections = [
  { id: "", label: "Tổng quan", icon: "▦", href: "#quan-tri" },
  { id: "san-pham", label: "Sản phẩm", icon: "✎", href: "#quan-tri/san-pham" },
  { id: "danh-muc", label: "Danh mục", icon: "☰", href: "#quan-tri/danh-muc" },
  { id: "don-hang", label: "Đơn hàng", icon: "▣", href: "#quan-tri/don-hang" },
  { id: "nguoi-dung", label: "Người dùng", icon: "☺", href: "#quan-tri/nguoi-dung" },
  { id: "ma-giam-gia", label: "Mã giảm giá", icon: "%", href: "#quan-tri/ma-giam-gia" },
  { id: "danh-gia", label: "Đánh giá", icon: "✉", href: "#quan-tri/danh-gia" },
  { id: "thong-ke", label: "Thống kê", icon: "★", href: "#quan-tri/thong-ke" },
];

// Giai đoạn mặc định của trang thống kê: từ 28/09/2026 đến hôm nay.
function defaultSalesPeriod() {
  return { from: dayKey(REVENUE_START), to: dayKey(new Date()) };
}

// Bộ lọc và trạng thái hiện tại của các trang quản trị.
const adminState = {
  section: "",
  search: "",
  category: "all",
  stock: "all",
  orderStatus: "all",
  role: "all",
  expandedCategoryId: null,
  // Trang thống kê: "sold" (số lượng bán) hoặc "revenue" (tiền hàng)
  salesSort: "sold",
  // Trang thống kê: ngày đang nhập ở hai ô "Từ ngày – Đến ngày" và giai đoạn hợp lệ gần nhất
  salesDraft: defaultSalesPeriod(),
  salesPeriod: defaultSalesPeriod(),
  // Doanh thu theo "month" hoặc "day"; loại "both", "paid" (đã thu) hoặc "pending" (chờ thu)
  salesUnit: "month",
  salesKind: "both",
  // Trang đánh giá: lọc số sao, lọc đã / chưa trả lời, đánh giá đang viết phản hồi
  reviewStars: "all",
  reviewReply: "all",
  replyingId: null,
};

function resetAdminFilters() {
  adminState.search = "";
  adminState.category = "all";
  adminState.stock = "all";
  adminState.orderStatus = "all";
  adminState.role = "all";
  adminState.expandedCategoryId = null;
  adminState.salesSort = "sold";
  adminState.salesDraft = defaultSalesPeriod();
  adminState.salesPeriod = defaultSalesPeriod();
  adminState.salesUnit = "month";
  adminState.salesKind = "both";
  adminState.reviewStars = "all";
  adminState.reviewReply = "all";
  adminState.replyingId = null;
}

// ---------- Khung trang quản trị ----------

function renderNoPermission() {
  showView("page");
  pageRoot.innerHTML = /* HTML */ `
    <section class="page-section">
      <div class="wrap notice-box">
        <h1>Bạn không có quyền truy cập</h1>
        <p>Trang này chỉ dành cho quản trị viên.</p>
        <a
          class="btn"
          href="#"
        >
          Về trang chủ
        </a>
      </div>
    </section>
  `;
}

// Vẽ trang quản trị. keepScroll = true khi chỉ cập nhật lại sau một thao tác.
function renderAdminPage(sectionId, keepScroll = false) {
  const user = currentUser();

  if (!user) {
    renderLoginRequired("Vui lòng đăng nhập bằng tài khoản Admin để vào khu quản trị.");

    return;
  }

  if (user.role !== "admin") {
    renderNoPermission();

    return;
  }

  const section =
    adminSections.find((item) => item.id === sectionId) || adminSections[0];

  if (adminState.section !== section.id) {
    resetAdminFilters();
    adminState.section = section.id;
  }

  const pendingCount = orders.filter((order) => order.status === "pending").length;
  const links = adminSections
    .map(
      (item) => /* HTML */ `
        <a
          href="${item.href}"
          class="${item.id === section.id ? "active" : ""}"
        >
          <span aria-hidden="true">${item.icon}</span>
          <em>${item.label}</em>
          ${item.id === "don-hang" && pendingCount > 0
            ? "<b>" + pendingCount + "</b>"
            : ""}
        </a>
      `,
    )
    .join("");

  showView("admin");
  document.title = section.label + " — Quản trị KhaiHoanShop";
  adminRoot.innerHTML = /* HTML */ `
    <div class="admin-layout">
      <div
        class="admin-overlay"
        data-action="admin-menu-close"
      ></div>
      <aside
        class="admin-sidebar"
        id="admin-sidebar"
        aria-label="Menu quản trị"
      >
        <a
          class="admin-brand"
          href="#quan-tri"
        >
          KhaiHoanShop
          <small>QUẢN TRỊ</small>
        </a>
        <nav>${links}</nav>
        <a
          class="admin-store-link"
          href="#"
        >
          <span aria-hidden="true">↗</span>
          <em>Xem cửa hàng</em>
        </a>
      </aside>
      <div class="admin-main">
        <header class="admin-header">
          <button
            type="button"
            class="admin-burger"
            data-action="admin-menu"
            aria-label="Mở menu quản trị"
          >
            ☰
          </button>
          <h1>${section.label}</h1>
          <div class="admin-user">
            <span>${esc(user.fullName)}</span>
            <button
              type="button"
              data-action="logout"
            >
              Đăng xuất
            </button>
          </div>
        </header>
        <main
          class="admin-content"
          id="admin-content"
        >
          ${adminSectionHtml(section.id)}
        </main>
      </div>
    </div>
  `;
  refreshAdminTable();

  if (!keepScroll) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

function adminSectionHtml(sectionId) {
  if (sectionId === "san-pham") return productsSectionHtml();
  if (sectionId === "danh-muc") return categoriesSectionHtml();
  if (sectionId === "don-hang") return ordersSectionHtml();
  if (sectionId === "nguoi-dung") return usersSectionHtml();
  if (sectionId === "thong-ke") return salesStatsHtml();
  if (sectionId === "ma-giam-gia") return vouchersSectionHtml();
  if (sectionId === "danh-gia") return reviewsSectionHtml();

  return dashboardHtml();
}

// Vẽ lại riêng phần bảng (khi gõ tìm kiếm hoặc đổi bộ lọc) để ô nhập không bị mất con trỏ.
function refreshAdminTable() {
  if (adminState.section === "san-pham") refreshProductsTable();
  if (adminState.section === "danh-muc") refreshCategoriesTable();
  if (adminState.section === "don-hang") refreshOrdersTable();
  if (adminState.section === "nguoi-dung") refreshUsersTable();
  if (adminState.section === "danh-gia") refreshReviewsList();
  if (adminState.section === "thong-ke") refreshSalesStats();
}

function rerenderAdmin() {
  renderAdminPage(adminState.section, true);
}

actions["admin-menu"] = () => {
  document.getElementById("admin-sidebar").classList.add("open");
  document.querySelector(".admin-overlay").classList.add("open");
};

actions["admin-menu-close"] = () => {
  const sidebar = document.getElementById("admin-sidebar");
  const overlay = document.querySelector(".admin-overlay");

  if (sidebar) sidebar.classList.remove("open");
  if (overlay) overlay.classList.remove("open");
};

// Gõ vào ô tìm kiếm hoặc đổi bộ lọc thì cập nhật bảng.
function handleAdminFilter(event) {
  const name = event.target.dataset.adminFilter;

  if (!name) {
    return;
  }

  // Hai ô "Từ ngày", "Đến ngày" của trang thống kê.
  if (name === "salesFrom" || name === "salesTo") {
    changeSalesPeriod({
      ...adminState.salesDraft,
      [name === "salesFrom" ? "from" : "to"]: event.target.value,
    });

    return;
  }

  adminState[name] = event.target.value;

  refreshAdminTable();
}

// Bấm một liên kết trong menu bên trái thì đóng ngăn kéo (trên điện thoại).
adminRoot.addEventListener("click", (event) => {
  if (event.target.closest(".admin-sidebar a")) {
    actions["admin-menu-close"]();
  }
});

adminRoot.addEventListener("input", handleAdminFilter);
adminRoot.addEventListener("change", handleAdminFilter);

function pageHeaderHtml(title, description, actionHtml = "") {
  return /* HTML */ `
    <div class="admin-page-head">
      <div>
        <h2>${esc(title)}</h2>
        <p>${esc(description)}</p>
      </div>
      ${actionHtml}
    </div>
  `;
}

// ---------- Dashboard ----------

// 1.250.000 -> "1,25 tr", 85.000 -> "85k"
function formatShort(value) {
  if (value >= 1000000) {
    return String(Math.round((value / 1000000) * 100) / 100).replace(".", ",") + " tr";
  }

  if (value >= 1000) {
    return Math.round(value / 1000) + "k";
  }

  return String(value);
}

// Làm tròn mức cao nhất của trục dọc thành số "đẹp" (1, 2, 2,5, 5 × 10^n).
function niceMax(value) {
  if (value <= 0) {
    return 100000;
  }

  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((item) => item * power >= value) || 10;

  return step * power;
}

// Đường cong mềm đi qua các điểm. Tiếp tuyến nằm ngang tại mỗi điểm
// nên đường cong không bao giờ vượt quá điểm cao nhất hay thấp nhất.
function smoothPath(points) {
  return points
    .map((point, index) => {
      if (index === 0) {
        return "M " + point.x + " " + point.y;
      }

      const previous = points[index - 1];
      const handle = (point.x - previous.x) * 0.45;

      return (
        "C " +
        (previous.x + handle) +
        " " +
        previous.y +
        " " +
        (point.x - handle) +
        " " +
        point.y +
        " " +
        point.x +
        " " +
        point.y
      );
    })
    .join(" ");
}

// Biểu đồ vùng ("sơ đồ núi") doanh thu theo tháng, vẽ bằng SVG, không cần thư viện.
function revenueChartHtml(data) {
  const width = 640;
  const height = 280;
  const pad = { top: 36, right: 28, bottom: 44, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const baseY = pad.top + plotH;
  // Chừa khoảng trống hai bên để nhãn ở điểm đầu/cuối không bị cắt.
  const inset = 36;
  const top = niceMax(Math.max(...data.map((item) => item.revenue)) * 1.15);
  const gap = data.length > 1 ? (plotW - inset * 2) / (data.length - 1) : 0;
  const points = data.map((item, index) => ({
    ...item,
    x: data.length > 1 ? pad.left + inset + index * gap : pad.left + plotW / 2,
    y: baseY - (item.revenue / top) * plotH,
  }));
  const line = smoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const area =
    line + " L " + last.x + " " + baseY + " L " + first.x + " " + baseY + " Z";
  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const y = baseY - ratio * plotH;

      return /* HTML */ `
        <line
          x1="${pad.left}"
          x2="${width - pad.right}"
          y1="${y}"
          y2="${y}"
          stroke="#E6E8EC"
          ${ratio === 0 ? "" : 'stroke-dasharray="4 6"'}
        />
        <text
          x="${pad.left - 12}"
          y="${y + 4}"
          text-anchor="end"
          font-size="12"
          fill="#68707B"
        >
          ${ratio === 0 ? "0" : formatShort(ratio * top)}
        </text>
      `;
    })
    .join("");
  const dots = points
    .map(
      (point) => /* HTML */ `
        <line
          x1="${point.x}"
          x2="${point.x}"
          y1="${point.y}"
          y2="${baseY}"
          stroke="#176bc0"
          stroke-opacity="0.25"
          stroke-dasharray="3 4"
        />
        <circle
          cx="${point.x}"
          cy="${point.y}"
          r="6"
          fill="white"
          stroke="#176bc0"
          stroke-width="3"
        >
          <title>${esc(point.label)}: ${money(point.revenue)}</title>
        </circle>
        <text
          x="${point.x}"
          y="${point.y - 14}"
          text-anchor="middle"
          font-size="14"
          font-weight="700"
          fill="#14365b"
        >
          ${formatShort(point.revenue)}
        </text>
        <text
          x="${point.x}"
          y="${baseY + 26}"
          text-anchor="middle"
          font-size="13"
          fill="#68707B"
        >
          ${esc(point.label)}
        </text>
      `,
    )
    .join("");
  const summary = data
    .map((item) => item.label + ": " + money(item.revenue))
    .join(", ");

  return /* HTML */ `
    <svg
      viewBox="0 0 ${width} ${height}"
      role="img"
      aria-label="Biểu đồ doanh thu theo tháng. ${esc(summary)}"
      class="revenue-chart"
    >
      <defs>
        <linearGradient
          id="revenue-fill"
          x1="0"
          x2="0"
          y1="0"
          y2="1"
        >
          <stop
            offset="0%"
            stop-color="#176bc0"
            stop-opacity="0.38"
          />
          <stop
            offset="100%"
            stop-color="#176bc0"
            stop-opacity="0.03"
          />
        </linearGradient>
      </defs>
      ${grid}
      ${points.length > 1 ? '<path d="' + area + '" fill="url(#revenue-fill)"/>' : ""}
      <path
        d="${line}"
        fill="none"
        stroke="#176bc0"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      ${dots}
    </svg>
  `;
}

function statCardHtml(label, value, icon, note = "") {
  return /* HTML */ `
    <div class="stat-card">
      <div>
        <p>${esc(label)}</p>
        <strong>${esc(value)}</strong>
      </div>
      <span aria-hidden="true">${icon}</span>
      ${note ? "<small>" + esc(note) + "</small>" : ""}
    </div>
  `;
}

function dashboardHtml() {
  const pendingCount = orders.filter((order) => order.status === "pending").length;
  const revenueByMonth = getMonthlyRevenue();
  const recent = [...orders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const lowStock = products
    .filter(
      (product) => product.stock !== undefined && product.stock <= LOW_STOCK_LIMIT,
    )
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 6);
  const lowStockHtml =
    lowStock.length === 0
      ? '<p class="muted">Tồn kho các sản phẩm đều ổn.</p>'
      : '<ul class="low-stock">' +
        lowStock
          .map(
            (product) =>
              "<li><span>" +
              esc(product.name) +
              "</span><b>Còn " +
              product.stock +
              "</b></li>",
          )
          .join("") +
        "</ul>";
  const recentRows = recent
    .map(
      (order) => /* HTML */ `
        <tr>
          <td><strong>${esc(order.id)}</strong></td>
          <td>${esc(order.customer.fullName)}</td>
          <td>${formatDate(order.createdAt)}</td>
          <td><strong>${money(order.total)}</strong></td>
          <td>${statusBadge(order.status)}</td>
        </tr>
      `,
    )
    .join("");

  return /* HTML */ `
    ${pageHeaderHtml(
      "Tổng quan",
      "Số liệu cập nhật theo dữ liệu đang lưu trong trình duyệt.",
      '<button type="button" class="btn light small" data-action="reset-data">Khôi phục dữ liệu mẫu</button>',
    )}
    <div class="stat-grid">
      ${statCardHtml("Tổng sản phẩm", String(products.length), "✎")}
      ${statCardHtml(
        "Tổng đơn hàng",
        String(orders.length),
        "▣",
        pendingCount + " đơn đang chờ xác nhận",
      )}
      ${statCardHtml("Tổng người dùng", String(users.length), "☺")}
      ${statCardHtml(
        "Doanh thu",
        money(getTotalRevenue()),
        "₫",
        "Đơn đã giao từ 28/09/2026 (khớp biểu đồ)",
      )}
    </div>
    <div class="admin-two-col">
      <section class="panel">
        <div class="chart-head">
          <div>
            <h3>Doanh thu theo tháng</h3>
            <p class="muted">
              Đơn đã giao, từ 28/09/2026 đến ${formatDate(new Date().toISOString())}
            </p>
          </div>
          <p class="chart-total">
            <span class="muted">Doanh thu giai đoạn</span>
            <strong>
              ${money(revenueByMonth.reduce((sum, item) => sum + item.revenue, 0))}
            </strong>
          </p>
        </div>
        ${revenueChartHtml(revenueByMonth)}
      </section>
      <section class="panel">
        <h3>Sản phẩm sắp hết hàng</h3>
        ${lowStockHtml}
      </section>
    </div>
    <section class="panel top-products">
      <div class="admin-section-head">
        <h3>Sản phẩm bán chạy</h3>
        <a href="#quan-tri/thong-ke">Xem thống kê</a>
      </div>
      ${topProductsHtml(
        getProductSales()
          .filter((item) => item.sold > 0)
          .slice(0, 5),
      )}
    </section>
    <section>
      <div class="admin-section-head">
        <h3>Đơn hàng gần đây</h3>
        <a href="#quan-tri/don-hang">Xem tất cả</a>
      </div>
      ${tableHtml(
        ["Mã đơn", "Khách hàng", "Ngày đặt", "Tổng tiền", "Trạng thái"],
        recentRows,
        recent.length,
        "Chưa có đơn hàng nào.",
      )}
    </section>
  `;
}

actions["reset-data"] = () => {
  confirmDialog({
    title: "Khôi phục dữ liệu mẫu",
    message:
      "Toàn bộ sản phẩm, danh mục, đơn hàng và tài khoản sẽ được đưa về dữ liệu mẫu ban đầu. Bạn sẽ bị đăng xuất. Thao tác này không thể hoàn tác.",
    confirmLabel: "Khôi phục",
    danger: true,
    onConfirm: () => {
      resetAllData();
      renderAccountLinks();
      toast("Đã khôi phục dữ liệu mẫu. Vui lòng đăng nhập lại.");
      route();
    },
  });
};

// ---------- Thống kê bán hàng ----------

// Danh sách ngắn sản phẩm bán chạy (dùng ở trang Tổng quan).
function topProductsHtml(list) {
  if (list.length === 0) {
    return '<p class="muted">Chưa có sản phẩm nào được bán.</p>';
  }

  return (
    '<ol class="top-list">' +
    list
      .map(
        (item, index) => /* HTML */ `
          <li>
            <span class="top-rank">${index + 1}</span>
            <img
              src="${imageSrc(item.image)}"
              alt=""
            />
            <strong>${esc(item.name)}</strong>
            <span class="muted">
              Đã bán
              <b>${item.sold.toLocaleString("vi-VN")}</b>
            </span>
          </li>
        `,
      )
      .join("") +
    "</ol>"
  );
}

// Nhãn tồn kho: "Hết hàng", "Còn 12" (sắp hết) hoặc "Còn 150".
function stockPillHtml(stock) {
  if (stock === undefined) {
    return '<span class="muted">Không giới hạn</span>';
  }

  const kind = stock === 0 ? "out" : stock <= LOW_STOCK_LIMIT ? "low" : "ok";

  return (
    '<span class="stock-pill ' +
    kind +
    '">' +
    (stock === 0 ? "Hết hàng" : "Còn " + stock) +
    "</span>"
  );
}

// Trang "Thống kê bán hàng". Cách tính giống trang Tổng quan và biểu đồ doanh thu:
// doanh thu chỉ gồm đơn đã giao; đơn chưa giao xong được tách riêng là "đang chờ thu".
// Mọi số liệu theo giai đoạn "Từ ngày – Đến ngày" do Admin chọn (theo ngày đặt).
// Hai ô ngày nằm ngoài phần được vẽ lại (#sales-body) để không mất con trỏ khi đang nhập.
function salesStatsHtml() {
  const dateInput = (name, label, value) => /* HTML */ `
    <label>
      ${label}
      <input
        type="date"
        data-admin-filter="${name}"
        value="${esc(value)}"
      />
    </label>
  `;

  return /* HTML */ `
    ${pageHeaderHtml(
      "Thống kê bán hàng",
      "Doanh thu chỉ tính đơn đã giao, giống trang Tổng quan và biểu đồ doanh thu. Đơn chưa giao xong được tính riêng; đơn đã hủy không tính.",
    )}
    <section
      class="period-picker"
      aria-label="Giai đoạn thống kê"
    >
      <div class="period-row">
        ${dateInput("salesFrom", "Từ ngày", adminState.salesDraft.from)}
        ${dateInput("salesTo", "Đến ngày", adminState.salesDraft.to)}
        <div
          class="period-presets"
          id="sales-presets"
        ></div>
      </div>
      <p
        class="period-error"
        id="sales-error"
        role="alert"
      ></p>
      <p
        class="period-text muted"
        id="sales-period-text"
      ></p>
    </section>
    <div id="sales-body"></div>
  `;
}

// Vẽ lại số liệu thống kê theo giai đoạn, loại doanh thu và cách sắp xếp đang chọn.
function refreshSalesStats() {
  const { salesDraft } = adminState;
  const error = getPeriodError(salesDraft);

  document.getElementById("sales-presets").innerHTML = getPeriodPresets()
    .map(({ label, from, to }) => {
      const active = salesDraft.from === from && salesDraft.to === to;

      return /* HTML */ `
        <button
          type="button"
          class="${active ? "active" : ""}"
          aria-pressed="${active}"
          data-action="sales-preset"
          data-from="${from}"
          data-to="${to}"
        >
          ${esc(label)}
        </button>
      `;
    })
    .join("");
  document.getElementById("sales-error").textContent = error
    ? error + " Số liệu bên dưới vẫn theo giai đoạn chọn trước đó."
    : "";

  document.getElementById("sales-period-text").innerHTML = error
    ? ""
    : "Đang xem số liệu <b>" + getPeriodText(salesDraft) + "</b>";

  for (const input of document.querySelectorAll(".period-picker input")) {
    input.classList.toggle("invalid", Boolean(error));
  }

  document.getElementById("sales-body").innerHTML = salesBodyHtml();
}

// Đổi giai đoạn. Nếu chọn sai ngày thì chỉ báo lỗi, số liệu giữ theo giai đoạn cũ.
function changeSalesPeriod(next) {
  adminState.salesDraft = next;

  if (!getPeriodError(next)) {
    adminState.salesPeriod = next;
  }

  refreshSalesStats();
}

actions["sales-preset"] = (button) => {
  const { from, to } = button.dataset;

  document.querySelector('[data-admin-filter="salesFrom"]').value = from;
  document.querySelector('[data-admin-filter="salesTo"]').value = to;
  changeSalesPeriod({ from, to });
};

// Bấm "Theo tháng / Theo ngày" hoặc "Cả hai / Đã thu / Đang chờ thu".
actions["sales-option"] = (button) => {
  const { name, value } = button.dataset;

  adminState[name] = value;
  refreshSalesStats();
  document
    .querySelector(
      '[data-action="sales-option"][data-name="' +
        name +
        '"][data-value="' +
        value +
        '"]',
    )
    .focus({ preventScroll: true });
};

// Nhóm nút chọn một trong nhiều giá trị của adminState[name].
function segmentedHtml(name, label, options) {
  return (
    '<div class="segmented" role="group" aria-label="' +
    label +
    '">' +
    options
      .map(
        ([value, text]) => /* HTML */ `
          <button
            type="button"
            class="${adminState[name] === value ? "active" : ""}"
            aria-pressed="${adminState[name] === value}"
            data-action="sales-option"
            data-name="${name}"
            data-value="${value}"
          >
            ${text}
          </button>
        `,
      )
      .join("") +
    "</div>"
  );
}

// Biểu đồ cột: mỗi cột là một tháng hoặc một ngày, chồng "đã thu" và "đang chờ thu".
// Rê chuột (hoặc Tab) vào một cột để xem số tiền; nhiều ngày thì cuộn ngang.
function revenueBarsHtml(data) {
  const { salesUnit: unit, salesKind: kind } = adminState;
  const plotHeight = 220;
  const bars = data.map((item) => ({
    ...item,
    paidShown: kind === "pending" ? 0 : item.paid,
    pendingShown: kind === "paid" ? 0 : item.pending,
  }));
  const top = niceMax(
    Math.max(0, ...bars.map((item) => item.paidShown + item.pendingShown)) * 1.1,
  );
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const isDense = data.length > 14;
  const minWidth = unit === "month" ? 56 : isDense ? 11 : 48;
  const height = (value) => (value / top) * plotHeight + "px";
  const axis = ticks
    .map(
      (ratio) =>
        '<span style="top: ' +
        (1 - ratio) * 100 +
        '%">' +
        (ratio === 0 ? "0" : formatShort(ratio * top)) +
        "</span>",
    )
    .join("");
  const grid = ticks
    .map((ratio) => '<i style="top: ' + (1 - ratio) * 100 + '%"></i>')
    .join("");
  const columns = bars
    .map((item, index) => {
      const total = item.paidShown + item.pendingShown;
      const position = index / Math.max(1, bars.length - 1);
      const side = position < 0.3 ? "left" : position > 0.7 ? "right" : "middle";

      return /* HTML */ `
        <div
          class="bar-column"
          tabindex="0"
          role="img"
          aria-label="${item.title}: đã thu ${money(item.paid)}, đang chờ thu ${money(
            item.pending,
          )}"
        >
          ${unit === "month" && total > 0
            ? '<b class="bar-value">' + formatShort(total) + "</b>"
            : ""}
          ${item.pendingShown > 0
            ? '<span class="bar pending" style="height: ' +
              height(item.pendingShown) +
              '"></span>'
            : ""}
          ${item.paidShown > 0
            ? '<span class="bar paid" style="height: ' +
              height(item.paidShown) +
              '"></span>'
            : ""}
          ${!isDense || index % 4 === 0
            ? '<small class="bar-label">' + item.label + "</small>"
            : ""}
          <div
            class="bar-tip ${side}"
            aria-hidden="true"
          >
            <strong>${item.title}</strong>
            ${kind === "pending"
              ? ""
              : `<p><i class="key paid"></i>Đã thu <b>${money(item.paid)}</b> · ${item.paidCount} đơn</p>`}
            ${kind === "paid"
              ? ""
              : `<p><i class="key pending"></i>Chờ thu <b>${money(item.pending)}</b> · ${item.pendingCount} đơn</p>`}
          </div>
        </div>
      `;
    })
    .join("");

  return /* HTML */ `
    <div class="bar-chart">
      <div
        class="bar-axis"
        aria-hidden="true"
      >
        ${axis}
      </div>
      <div class="bar-scroll">
        <div
          class="bar-plot"
          style="min-width: ${data.length * minWidth}px"
        >
          ${grid}${columns}
        </div>
      </div>
    </div>
  `;
}

// Doanh thu hai loại (đã thu, đang chờ thu) theo tháng hoặc theo ngày: biểu đồ và bảng số liệu.
function revenueBreakdownHtml(start, end) {
  const { salesUnit: unit, salesKind: kind } = adminState;
  const data = getRevenueSeries(unit, start, end);
  // Bảng: chỉ các tháng / ngày có đơn, mới nhất đứng đầu.
  const rows = data.filter((item) => item.paidCount + item.pendingCount > 0).reverse();
  const total = (pick) => data.reduce((sum, item) => sum + pick(item), 0);
  const tableRows =
    /* HTML */ `
      <tr class="total-row">
        <td>Cả giai đoạn</td>
        <td>${total((item) => item.paidCount)}</td>
        <td>${money(total((item) => item.paid))}</td>
        <td>${total((item) => item.pendingCount)}</td>
        <td>${money(total((item) => item.pending))}</td>
        <td>${money(total((item) => item.paid + item.pending))}</td>
      </tr>
    ` +
    rows
      .map(
        (item) => /* HTML */ `
          <tr>
            <td><b>${item.title}</b></td>
            <td>${item.paidCount || "—"}</td>
            <td>${item.paid ? money(item.paid) : "—"}</td>
            <td>${item.pendingCount || "—"}</td>
            <td>${item.pending ? money(item.pending) : "—"}</td>
            <td><b>${money(item.paid + item.pending)}</b></td>
          </tr>
        `,
      )
      .join("");
  const content =
    rows.length === 0
      ? '<p class="data-table-empty">Không có đơn hàng nào trong giai đoạn này.</p>'
      : /* HTML */ `
          <ul class="bar-legend">
            ${kind === "pending"
              ? ""
              : '<li><i class="key paid"></i>Đã thu (đơn đã giao)</li>'}
            ${kind === "paid"
              ? ""
              : '<li><i class="key pending"></i>Đang chờ thu (đơn chưa giao xong)</li>'}
          </ul>
          ${revenueBarsHtml(data)}
          <div class="scroll-table">
            ${tableHtml(
              [
                unit === "month" ? "Tháng" : "Ngày",
                "Đơn đã giao",
                "Đã thu",
                "Đơn chờ thu",
                "Đang chờ thu",
                "Tổng cộng",
              ],
              tableRows,
              rows.length,
            )}
          </div>
        `;

  return /* HTML */ `
    <section class="panel revenue-breakdown">
      <div class="chart-head">
        <div>
          <h3>Doanh thu ${unit === "month" ? "theo tháng" : "theo ngày"}</h3>
          <p class="muted">Tính theo ngày khách đặt hàng</p>
        </div>
        <div class="segmented-group">
          ${segmentedHtml("salesKind", "Loại doanh thu", [
            ["both", "Cả hai"],
            ["paid", "Đã thu"],
            ["pending", "Đang chờ thu"],
          ])}
          ${segmentedHtml("salesUnit", "Xem theo", [
            ["month", "Theo tháng"],
            ["day", "Theo ngày"],
          ])}
        </div>
      </div>
      ${content}
    </section>
  `;
}

// Từng đơn đang chờ thu tiền (chờ xác nhận, đã xác nhận, đang giao) để Admin đối chiếu.
function pendingOrdersHtml(list) {
  const total = (values) => values.reduce((sum, order) => sum + order.total, 0);
  const groups = ORDER_STATUSES.filter((status) => !isFinalStatus(status.value))
    .map((status) => {
      const group = list.filter((order) => order.status === status.value);

      return /* HTML */ `
        <li>
          <span>
            ${statusBadge(status.value)}
            <span class="muted">${group.length} đơn</span>
          </span>
          <strong>${money(total(group))}</strong>
        </li>
      `;
    })
    .join("");
  const rows = list
    .map(
      (order) => /* HTML */ `
        <tr>
          <td><b>${esc(order.id)}</b></td>
          <td>${esc(order.customer.fullName)}</td>
          <td class="muted">${formatDate(order.createdAt)}</td>
          <td>${order.payment === "bank" ? "Chuyển khoản" : "Khi nhận hàng"}</td>
          <td>${statusBadge(order.status)}</td>
          <td><b>${money(order.total)}</b></td>
          <td class="cell-actions">
            <button
              type="button"
              class="link"
              data-action="order-open"
              data-id="${esc(order.id)}"
            >
              Chi tiết
            </button>
          </td>
        </tr>
      `,
    )
    .join("");

  return /* HTML */ `
    <section class="pending-orders">
      <div class="admin-section-head">
        <div>
          <h3>Đơn đang chờ thu (${list.length})</h3>
          <p class="muted">
            Chuyển đơn sang “Đã giao hàng” thì tiền được tính vào doanh thu đã thu.
          </p>
        </div>
        <p class="muted">
          Tổng chờ thu
          <b class="sold">${money(total(list))}</b>
        </p>
      </div>
      <ul class="pending-groups">
        ${groups}
      </ul>
      <div class="scroll-table">
        ${tableHtml(
          [
            "Mã đơn",
            "Khách hàng",
            "Ngày đặt",
            "Thanh toán",
            "Trạng thái",
            "Chờ thu",
            "Thao tác",
          ],
          rows,
          list.length,
          "Không có đơn nào đang chờ thu trong giai đoạn này.",
        )}
      </div>
    </section>
  `;
}

// Phần số liệu của trang thống kê (mọi thứ bên dưới ô chọn giai đoạn).
function salesBodyHtml() {
  const { start, end } = getPeriodBounds(adminState.salesPeriod);
  const summary = getSalesSummary(start, end);
  const sales = getProductSales(start, end);
  const rows = [...sales].sort((a, b) =>
    adminState.salesSort === "revenue"
      ? b.revenue - a.revenue || b.sold - a.sold
      : b.sold - a.sold || b.revenue - a.revenue || b.pending - a.pending,
  );
  const number = (value) => value.toLocaleString("vi-VN");
  const totalSold = sales.reduce((sum, item) => sum + item.sold, 0);
  const totalPending = sales.reduce((sum, item) => sum + item.pending, 0);
  const best = sales.find((item) => item.sold > 0);
  const notSold = products.filter(
    (product) => !sales.some((item) => item.productId === product.id),
  );
  const byCategory = new Map();

  for (const item of sales) {
    if (item.revenue === 0) {
      continue;
    }

    const product = products.find((value) => value.id === item.productId);
    const label = product ? categoryLabel(product.category) : "Khác";

    byCategory.set(label, (byCategory.get(label) || 0) + item.revenue);
  }

  const categoryRows = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const maxCategory = Math.max(1, ...categoryRows.map(([, revenue]) => revenue));
  const tableRows = rows
    .map((item, index) => {
      const product = products.find((value) => value.id === item.productId);

      return /* HTML */ `
        <tr>
          <td><b>${index + 1}</b></td>
          <td>
            <div class="sales-product">
              <img
                src="${imageSrc(item.image)}"
                alt=""
              />
              <strong>${esc(item.name)}</strong>
            </div>
          </td>
          <td><b class="sold">${number(item.sold)}</b></td>
          <td class="muted">${item.pending ? number(item.pending) : "—"}</td>
          <td>${item.orderCount}</td>
          <td><b>${money(item.revenue)}</b></td>
          <td>${stockPillHtml(product ? product.stock : undefined)}</td>
        </tr>
      `;
    })
    .join("");
  const categoryHtml =
    categoryRows.length === 0
      ? '<p class="muted">Chưa có dữ liệu.</p>'
      : '<ul class="category-bars">' +
        categoryRows
          .map(
            ([label, revenue]) => /* HTML */ `
              <li>
                <div>
                  <strong>${esc(label)}</strong>
                  <span class="muted">
                    ${money(revenue)} ·
                    ${Math.round((revenue / Math.max(1, summary.itemsTotal)) * 100)}%
                  </span>
                </div>
                <i><span style="width: ${(revenue / maxCategory) * 100}%"></span></i>
              </li>
            `,
          )
          .join("") +
        "</ul>";
  const notSoldHtml =
    notSold.length === 0
      ? '<p class="muted">Sản phẩm nào cũng đã có người mua.</p>'
      : '<ul class="not-sold">' +
        notSold
          .map(
            (product) =>
              "<li><span>" +
              esc(product.name) +
              '</span><small class="muted">' +
              (product.stock === undefined
                ? "Không giới hạn"
                : "Tồn " + product.stock) +
              "</small></li>",
          )
          .join("") +
        "</ul>";

  return /* HTML */ `
    <div class="stat-grid">
      ${statCardHtml(
        "Doanh thu (đơn đã giao)",
        money(summary.revenue),
        "₫",
        summary.deliveredCount + " đơn đã giao",
      )}
      ${statCardHtml(
        "Đang chờ thu",
        money(summary.pendingRevenue),
        "⏳",
        summary.pendingCount + " đơn chưa giao xong",
      )}
      ${statCardHtml(
        "Sản phẩm đã bán",
        number(totalSold),
        "▤",
        "Thêm " + number(totalPending) + " sản phẩm trong đơn đang xử lý",
      )}
      ${statCardHtml(
        "Bán chạy nhất",
        best ? best.name : "Chưa có",
        "★",
        best ? "Đã bán " + number(best.sold) + " sản phẩm" : "",
      )}
    </div>
    <p class="revenue-formula">
      <span class="muted">Doanh thu =</span>
      Tiền hàng
      <b>${money(summary.itemsTotal)}</b>
      <span class="muted">+</span>
      Phí giao
      <b>${money(summary.shippingTotal)}</b>
      <span class="muted">−</span>
      Giảm giá
      <b>${money(summary.discountTotal)}</b>
      <span class="muted">=</span>
      <b class="sold">${money(summary.revenue)}</b>
    </p>
    ${revenueBreakdownHtml(start, end)}
    ${pendingOrdersHtml(getPendingOrders(start, end))}
    <section>
      <div class="admin-section-head">
        <h3>Sản phẩm bán chạy</h3>
        <label class="sales-sort">
          Sắp xếp theo
          <select data-admin-filter="salesSort">
            <option
              value="sold"
              ${adminState.salesSort === "sold" ? "selected" : ""}
            >
              Số lượng đã bán
            </option>
            <option
              value="revenue"
              ${adminState.salesSort === "revenue" ? "selected" : ""}
            >
              Tiền hàng
            </option>
          </select>
        </label>
      </div>
      ${tableHtml(
        [
          "#",
          "Sản phẩm",
          "Đã bán",
          "Đang xử lý",
          "Số đơn đã giao",
          "Tiền hàng",
          "Tồn kho",
        ],
        tableRows,
        rows.length,
        "Chưa có sản phẩm nào được bán trong giai đoạn này.",
      )}
    </section>
    <div class="admin-two-col even">
      <section class="panel">
        <h3>Tiền hàng theo danh mục</h3>
        <p class="muted">Các đơn đã giao trong giai đoạn</p>
        ${categoryHtml}
      </section>
      <section class="panel">
        <h3>Sản phẩm chưa có đơn (${notSold.length})</h3>
        <p class="muted">Không có trong đơn nào của giai đoạn</p>
        ${notSoldHtml}
      </section>
    </div>
  `;
}

// ---------- Mã giảm giá ----------

// Số đơn (không tính đơn đã hủy) đã dùng một mã.
function voucherUsedCount(code) {
  return orders.filter(
    (order) => order.voucher === code && order.status !== "cancelled",
  ).length;
}

// Trang "Mã giảm giá": thêm hoặc xóa mã giảm 20.000đ – 30.000đ.
// Mã giảm 30% cho đơn đầu tiên là mã hệ thống, luôn có và không xóa được.
function vouchersSectionHtml() {
  const rows =
    /* HTML */ `
      <tr class="system-row">
        <td><b>${FIRST_ORDER_CODE}</b></td>
        <td>Giảm ${FIRST_ORDER_PERCENT}% cho đơn đầu tiên của tài khoản</td>
        <td class="muted">Mã hệ thống</td>
        <td>${voucherUsedCount(FIRST_ORDER_CODE)} đơn</td>
        <td class="muted">Không xóa được</td>
      </tr>
    ` +
    vouchers
      .map(
        (voucher) => /* HTML */ `
          <tr>
            <td><b>${esc(voucher.code)}</b></td>
            <td>Giảm ${money(voucher.amount)}</td>
            <td>${formatDate(voucher.createdAt)}</td>
            <td>${voucherUsedCount(voucher.code)} đơn</td>
            <td>
              <button
                type="button"
                class="btn light small danger-text"
                data-action="voucher-delete"
                data-code="${esc(voucher.code)}"
              >
                Xóa
              </button>
            </td>
          </tr>
        `,
      )
      .join("");

  return /* HTML */ `
    ${pageHeaderHtml(
      "Mã giảm giá",
      "Khách nhập mã ở trang thanh toán. Mã do Admin tạo giảm từ " +
        money(VOUCHER_MIN) +
        " đến " +
        money(VOUCHER_MAX) +
        " cho mỗi đơn.",
    )}
    <form
      class="panel voucher-form"
      data-form="voucher-add"
      novalidate
    >
      ${fieldHtml({
        name: "code",
        label: "Mã giảm giá",
        placeholder: "Ví dụ: GIAM25K",
      })}
      ${fieldHtml({
        name: "amount",
        label: "Số tiền giảm (đ)",
        type: "number",
        value: String(VOUCHER_MIN),
        min: VOUCHER_MIN,
      })}
      <button
        class="btn"
        type="submit"
      >
        + Thêm mã
      </button>
      <p
        class="form-error"
        data-form-error
        role="alert"
      ></p>
    </form>
    ${tableHtml(["Mã", "Ưu đãi", "Ngày tạo", "Đã dùng", ""], rows, vouchers.length + 1)}
  `;
}

formHandlers["voucher-add"] = (form) => {
  const values = readForm(form);
  const result = addVoucher(values.code, Number(values.amount));

  if (!result.ok) {
    form.querySelector("[data-form-error]").textContent = result.message;
    return;
  }

  rerenderAdmin();
  toast("Đã thêm mã giảm giá.");
};

actions["voucher-delete"] = (button) => {
  const code = button.dataset.code;

  confirmDialog({
    title: "Xóa mã giảm giá",
    message:
      "Xóa mã " +
      code +
      "? Khách sẽ không dùng được mã này nữa. Đơn hàng đã đặt không bị ảnh hưởng.",
    confirmLabel: "Xóa",
    danger: true,
    onConfirm: () => {
      deleteVoucher(code);
      rerenderAdmin();
      toast("Đã xóa mã giảm giá.");
    },
  });
};

// ---------- Đánh giá sản phẩm ----------
// Admin xem đánh giá của khách, trả lời, sửa / xóa phản hồi, xóa đánh giá.

function reviewProductName(productId) {
  const product = getProduct(productId);

  return product ? product.name : "Sản phẩm đã xóa";
}

function reviewsSectionHtml() {
  const unreplied = reviews.filter((review) => !review.reply).length;
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  return /* HTML */ `
    ${pageHeaderHtml(
      "Đánh giá sản phẩm",
      "Đánh giá của khách đã nhận hàng. Admin có thể trả lời, sửa phản hồi hoặc xóa đánh giá.",
    )}
    <div class="stat-grid review-stats">
      ${statCardHtml("Tổng số đánh giá", reviews.length.toLocaleString("vi-VN"), "✉")}
      ${statCardHtml(
        "Điểm trung bình",
        reviews.length
          ? (Math.round(average * 10) / 10).toLocaleString("vi-VN") + " / 5"
          : "—",
        "★",
      )}
      ${statCardHtml("Chưa trả lời", unreplied.toLocaleString("vi-VN"), "!")}
    </div>
    <div class="admin-toolbar">
      <input
        type="search"
        aria-label="Tìm đánh giá"
        placeholder="Tìm theo sản phẩm, tên khách, nội dung..."
        value="${esc(adminState.search)}"
        data-admin-filter="search"
      />
      ${filterSelectHtml(
        "reviewStars",
        "Lọc theo số sao",
        [{ value: "all", label: "Tất cả số sao" }].concat(
          [5, 4, 3, 2, 1].map((star) => ({
            value: String(star),
            label: star + " sao",
          })),
        ),
        adminState.reviewStars,
      )}
      ${filterSelectHtml(
        "reviewReply",
        "Lọc theo phản hồi",
        [
          { value: "all", label: "Tất cả phản hồi" },
          { value: "unreplied", label: "Chưa trả lời" },
          { value: "replied", label: "Đã trả lời" },
        ],
        adminState.reviewReply,
      )}
    </div>
    <p
      class="muted"
      id="admin-count"
    ></p>
    <div id="admin-table"></div>
  `;
}

function adminReviewHtml(review) {
  const product = getProduct(review.productId);
  const editing = adminState.replyingId === review.id;

  return /* HTML */ `
    <li class="admin-review">
      <div class="admin-review-head">
        ${product ? '<img src="' + imageSrc(product.image) + '" alt="" />' : ""}
        <div>
          ${product
            ? '<a href="#san-pham/' +
              encodeURIComponent(product.id) +
              '" class="admin-review-product">' +
              esc(product.name) +
              "</a>"
            : '<p class="muted">Sản phẩm đã xóa</p>'}
          <div class="review-head">
            <strong>${esc(review.userName)}</strong>
            ${starsHtml(review.rating)}
            <span class="muted">${formatDateTime(review.createdAt)}</span>
            ${review.reply ? "" : '<span class="pill-unreplied">Chưa trả lời</span>'}
          </div>
        </div>
      </div>
      <p class="admin-review-text">
        ${review.comment
          ? esc(review.comment)
          : '<span class="muted">(Khách chỉ chấm sao)</span>'}
      </p>
      ${review.reply && !editing ? replyHtml(review.reply) : ""}
      ${editing
        ? /* HTML */ `
            <form
              class="admin-reply-form"
              data-form="review-reply"
              data-review="${esc(review.id)}"
              novalidate
            >
              <label for="reply-${esc(review.id)}">Phản hồi của cửa hàng</label>
              <textarea
                id="reply-${esc(review.id)}"
                name="reply"
                rows="3"
                maxlength="${REVIEW_MAX_LENGTH}"
                placeholder="Cảm ơn bạn đã tin tưởng KhaiHoanShop…"
              >
${review.reply ? esc(review.reply.text) : ""}</textarea
              >
              <p
                class="form-error"
                data-form-error
                role="alert"
              ></p>
              <div class="admin-review-actions">
                <button
                  type="submit"
                  class="btn small"
                >
                  Lưu phản hồi
                </button>
                <button
                  type="button"
                  class="btn light small"
                  data-action="review-reply-cancel"
                >
                  Hủy
                </button>
              </div>
            </form>
          `
        : /* HTML */ `
            <div class="admin-review-actions">
              <button
                type="button"
                class="btn light small"
                data-action="review-reply-open"
                data-review="${esc(review.id)}"
              >
                ${review.reply ? "Sửa phản hồi" : "Trả lời"}
              </button>
              ${review.reply
                ? '<button type="button" class="btn light small" data-action="review-reply-delete" data-review="' +
                  esc(review.id) +
                  '">Xóa phản hồi</button>'
                : ""}
              <button
                type="button"
                class="btn light small danger-text"
                data-action="review-delete"
                data-review="${esc(review.id)}"
              >
                Xóa đánh giá
              </button>
            </div>
          `}
    </li>
  `;
}

function refreshReviewsList() {
  const needle = simplify(adminState.search.trim());
  const visible = reviews
    .filter(
      (review) =>
        (!needle ||
          simplify(
            reviewProductName(review.productId) +
              " " +
              review.userName +
              " " +
              review.comment,
          ).includes(needle)) &&
        (adminState.reviewStars === "all" ||
          review.rating === Number(adminState.reviewStars)) &&
        (adminState.reviewReply === "all" ||
          (adminState.reviewReply === "replied") === Boolean(review.reply)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  document.getElementById("admin-count").innerHTML =
    "Hiển thị <strong>" +
    visible.length +
    "</strong> / " +
    reviews.length +
    " đánh giá";
  document.getElementById("admin-table").innerHTML = visible.length
    ? '<ul class="admin-review-list">' + visible.map(adminReviewHtml).join("") + "</ul>"
    : '<p class="panel empty-note">Không có đánh giá nào.</p>';

  const textarea = document.querySelector(".admin-reply-form textarea");
  if (textarea) {
    textarea.value = textarea.value.trim();
    textarea.focus();
  }
}

actions["review-reply-open"] = (button) => {
  adminState.replyingId = button.dataset.review;
  refreshReviewsList();
};

actions["review-reply-cancel"] = () => {
  adminState.replyingId = null;
  refreshReviewsList();
};

formHandlers["review-reply"] = (form) => {
  const result = replyReview(form.dataset.review, form.elements.reply.value);

  if (!result.ok) {
    form.querySelector("[data-form-error]").textContent = result.message;
    return;
  }

  adminState.replyingId = null;
  rerenderAdmin();
  toast("Đã lưu phản hồi.");
};

actions["review-reply-delete"] = (button) => {
  const id = button.dataset.review;

  confirmDialog({
    title: "Xóa phản hồi",
    message: "Xóa phản hồi của cửa hàng cho đánh giá này?",
    confirmLabel: "Xóa",
    danger: true,
    onConfirm: () => {
      removeReply(id);
      rerenderAdmin();
      toast("Đã xóa phản hồi.");
    },
  });
};

actions["review-delete"] = (button) => {
  const id = button.dataset.review;

  confirmDialog({
    title: "Xóa đánh giá",
    message:
      "Xóa đánh giá này? Đánh giá sẽ biến mất khỏi trang sản phẩm và điểm trung bình được tính lại.",
    confirmLabel: "Xóa",
    danger: true,
    onConfirm: () => {
      if (adminState.replyingId === id) adminState.replyingId = null;
      deleteReview(id);
      rerenderAdmin();
      toast("Đã xóa đánh giá.");
    },
  });
};

// ---------- Quản lý sản phẩm ----------

function productsSectionHtml() {
  const categoryOptions = [{ value: "all", label: "Tất cả danh mục" }].concat(
    categories.map((category) => ({ value: category.id, label: category.label })),
  );
  const stockOptions = [
    { value: "all", label: "Mọi tồn kho" },
    { value: "low", label: "Sắp hết hàng" },
    { value: "out", label: "Hết hàng" },
    { value: "unlimited", label: "Không giới hạn" },
  ];

  return /* HTML */ `
    ${pageHeaderHtml(
      "Quản lý sản phẩm",
      "Thêm, sửa, xóa sản phẩm. Thay đổi hiển thị ngay ở trang bán hàng.",
      '<button type="button" class="btn small" data-action="product-new">+ Thêm sản phẩm</button>',
    )}
    <div class="admin-toolbar">
      <input
        type="search"
        aria-label="Tìm sản phẩm"
        placeholder="Tìm theo tên, mã, thương hiệu..."
        value="${esc(adminState.search)}"
        data-admin-filter="search"
      />
      ${filterSelectHtml(
        "category",
        "Lọc theo danh mục",
        categoryOptions,
        adminState.category,
      )}
      ${filterSelectHtml("stock", "Lọc theo tồn kho", stockOptions, adminState.stock)}
    </div>
    <p
      class="muted"
      id="admin-count"
    ></p>
    <div id="admin-table"></div>
  `;
}

// Ô chọn dùng làm bộ lọc ở thanh công cụ.
function filterSelectHtml(filterName, label, options, current) {
  const optionsHtml = options
    .map(
      (option) =>
        '<option value="' +
        esc(option.value) +
        '"' +
        (option.value === current ? " selected" : "") +
        ">" +
        esc(option.label) +
        "</option>",
    )
    .join("");

  return (
    '<select aria-label="' +
    esc(label) +
    '" data-admin-filter="' +
    filterName +
    '">' +
    optionsHtml +
    "</select>"
  );
}

function matchesStock(product, filter) {
  if (filter === "unlimited") return product.stock === undefined;
  if (filter === "out") return product.stock === 0;
  if (filter === "low") {
    return (
      product.stock !== undefined &&
      product.stock > 0 &&
      product.stock <= LOW_STOCK_LIMIT
    );
  }

  return true;
}

function refreshProductsTable() {
  const needle = simplify(adminState.search.trim());
  const visible = products.filter(
    (product) =>
      (!needle ||
        simplify(product.name + " " + product.sku + " " + product.brand).includes(
          needle,
        )) &&
      (adminState.category === "all" || product.category === adminState.category) &&
      matchesStock(product, adminState.stock),
  );
  const rows = visible
    .map((product) => {
      const stockHtml =
        product.stock === undefined
          ? '<span class="muted">Không giới hạn</span>'
          : '<span class="' +
            (product.stock <= LOW_STOCK_LIMIT ? "stock-low" : "") +
            '">' +
            product.stock +
            "</span>";

      return /* HTML */ `
        <tr>
          <td>
            <div class="cell-product">
              <img
                src="${imageSrc(product.image)}"
                alt=""
              />
              <div>
                <strong>${esc(product.name)}</strong>
                <small>${esc(product.sku)}</small>
              </div>
            </div>
          </td>
          <td>${esc(categoryLabel(product.category))}</td>
          <td>${esc(product.brand)}</td>
          <td>
            <strong>${money(product.price)}</strong>
            ${product.oldPrice ? "<del>" + money(product.oldPrice) + "</del>" : ""}
          </td>
          <td>${stockHtml}</td>
          <td class="cell-actions">
            <button
              type="button"
              class="link"
              data-action="product-edit"
              data-id="${esc(product.id)}"
            >
              Sửa
            </button>
            <button
              type="button"
              class="link-danger"
              data-action="product-delete"
              data-id="${esc(product.id)}"
            >
              Xóa
            </button>
          </td>
        </tr>
      `;
    })
    .join("");

  document.getElementById("admin-count").innerHTML =
    "Hiển thị <strong>" +
    visible.length +
    "</strong> / " +
    products.length +
    " sản phẩm";
  document.getElementById("admin-table").innerHTML = tableHtml(
    ["Sản phẩm", "Danh mục", "Thương hiệu", "Giá", "Tồn kho", "Thao tác"],
    rows,
    visible.length,
    "Không tìm thấy sản phẩm phù hợp.",
  );
}

actions["product-new"] = () => openProductForm(null);

actions["product-edit"] = (button) => openProductForm(getProduct(button.dataset.id));

actions["product-delete"] = (button) => {
  const product = getProduct(button.dataset.id);

  if (!product) {
    return;
  }

  confirmDialog({
    title: "Xóa sản phẩm",
    message:
      'Bạn có chắc muốn xóa "' +
      product.name +
      '"? Sản phẩm sẽ biến mất khỏi trang bán hàng. Thao tác này không thể hoàn tác.',
    confirmLabel: "Xóa sản phẩm",
    danger: true,
    onConfirm: () => {
      deleteProduct(product.id);
      toast('Đã xóa sản phẩm "' + product.name + '".');
      rerenderAdmin();
    },
  });
};

// Form thêm mới (product = null) hoặc chỉnh sửa sản phẩm.
function openProductForm(product) {
  // Sản phẩm có nhiều đơn vị (hộp, cây...) thì giá hiển thị là giá của đơn vị đầu tiên.
  const firstUnit = product && product.units ? product.units[0] : null;
  const price = firstUnit ? firstUnit.price : product ? product.price : "";
  const oldPrice = (firstUnit ? firstUnit.oldPrice : product && product.oldPrice) || "";
  const image = product ? product.image : "";
  const isUploaded = image.startsWith("data:");
  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: category.label,
  }));

  openModal(
    product ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm",
    /* HTML */ `
      <form
        class="stack-form"
        data-form="product"
        data-id="${esc(product ? product.id : "")}"
        novalidate
      >
        <div class="form-grid">
          <div class="span-2">
            ${fieldHtml({
              name: "name",
              label: "Tên sản phẩm",
              value: product ? product.name : "",
            })}
          </div>
          ${fieldHtml({
            name: "sku",
            label: "Mã sản phẩm (SKU)",
            value: product ? product.sku : "",
          })}
          ${fieldHtml({
            name: "brand",
            label: "Thương hiệu",
            value: product ? product.brand : "",
          })}
          ${selectHtml({
            name: "category",
            label: "Danh mục",
            value: product ? product.category : categoryOptions[0].value,
            options: categoryOptions,
          })}
          ${fieldHtml({
            name: "pack",
            label: "Quy cách",
            value: product ? product.pack : "",
            placeholder: "Ví dụ: Cuốn, Hộp, 1 cây",
          })}
          ${fieldHtml({
            name: "price",
            label: "Giá bán (₫)",
            type: "number",
            min: 0,
            value: String(price),
            hint: firstUnit
              ? "Sản phẩm có nhiều đơn vị: đây là giá của đơn vị đầu tiên."
              : "",
          })}
          ${fieldHtml({
            name: "oldPrice",
            label: "Giá cũ (₫, nếu đang giảm giá)",
            type: "number",
            min: 0,
            value: String(oldPrice),
          })}
          ${fieldHtml({
            name: "stock",
            label: "Số lượng tồn kho",
            type: "number",
            min: 0,
            value: product && product.stock !== undefined ? String(product.stock) : "",
            hint: "Để trống nếu không giới hạn số lượng.",
          })}
        </div>
        ${textareaHtml({
          name: "shortDescription",
          label: "Mô tả ngắn",
          rows: 2,
          value: product ? product.shortDescription : "",
        })}
        ${textareaHtml({
          name: "description",
          label: "Mô tả chi tiết",
          rows: 4,
          value: product ? product.description.join("\n\n") : "",
          hint: "Cách nhau một dòng trống để tách thành các đoạn.",
        })}
        <fieldset class="image-field">
          <legend>Hình ảnh</legend>
          <div class="image-field-row">
            <img
              id="image-preview"
              src="${image ? imageSrc(image) : ""}"
              alt="Ảnh sản phẩm"
              ${image ? "" : "hidden"}
            />
            <div class="image-field-controls">
              <input
                type="hidden"
                name="image"
                value="${isUploaded ? esc(image) : ""}"
              />
              ${fieldHtml({
                name: "imageUrl",
                label: "Đường dẫn ảnh",
                value: isUploaded ? "" : image,
                placeholder: "/images/products/ten-anh.jpg hoặc https://...",
              })}
              <label class="btn light small file-button">
                Tải ảnh từ máy
                <input
                  type="file"
                  accept="image/*"
                  data-image-file
                />
              </label>
            </div>
          </div>
        </fieldset>
        <fieldset class="check-row">
          <legend>Nhãn hiển thị</legend>
          <label class="check">
            <input
              type="checkbox"
              name="isHot"
              ${product && product.isHot ? "checked" : ""}
            />
            Nổi bật
          </label>
          <label class="check">
            <input
              type="checkbox"
              name="isNew"
              ${product && product.isNew ? "checked" : ""}
            />
            Sản phẩm mới
          </label>
        </fieldset>
        <p
          class="form-error"
          data-form-error
          role="alert"
        ></p>
        <div class="modal-actions">
          <button
            type="button"
            class="btn light"
            data-close
          >
            Hủy
          </button>
          <button
            type="submit"
            class="btn"
          >
            ${product ? "Xác nhận cập nhật" : "Xác nhận thêm sản phẩm"}
          </button>
        </div>
      </form>
    `,
    "lg",
  );
}

// Chọn ảnh từ máy: thu nhỏ rồi lưu dạng base64 vào ô ẩn.
modalContent.addEventListener("change", async (event) => {
  if (!event.target.matches("[data-image-file]")) {
    return;
  }

  const form = event.target.closest("form");
  const file = event.target.files[0];

  event.target.value = "";

  if (!file) {
    return;
  }

  try {
    const dataUrl = await resizeImageFile(file);
    const preview = document.getElementById("image-preview");

    form.elements.image.value = dataUrl;
    form.elements.imageUrl.value = "";
    preview.src = dataUrl;
    preview.hidden = false;
    showFormErrors(form, {});
  } catch (error) {
    showFormErrors(form, { imageUrl: error.message });
  }
});

// Gõ đường dẫn ảnh thì cập nhật ảnh xem trước và bỏ ảnh đã tải lên.
modalContent.addEventListener("input", (event) => {
  if (event.target.name !== "imageUrl") {
    return;
  }

  const form = event.target.closest("form");
  const preview = document.getElementById("image-preview");

  form.elements.image.value = "";
  preview.src = event.target.value ? imageSrc(event.target.value.trim()) : "";
  preview.hidden = !event.target.value;
});

function isWholeNumber(text) {
  return /^\d+$/.test(String(text).trim());
}

formHandlers.product = (form) => {
  const values = readForm(form);
  const existing = form.dataset.id ? getProduct(form.dataset.id) : null;
  const errors = {};
  const image = values.image || values.imageUrl.trim();
  const skuTaken = products.some(
    (item) =>
      (!existing || item.id !== existing.id) &&
      item.sku.toLowerCase() === values.sku.trim().toLowerCase(),
  );

  if (values.name.trim() === "") errors.name = "Vui lòng nhập tên sản phẩm";

  if (values.sku.trim() === "") errors.sku = "Vui lòng nhập mã sản phẩm";
  else if (skuTaken) errors.sku = "Mã sản phẩm này đã tồn tại";

  if (values.brand.trim() === "") errors.brand = "Vui lòng nhập thương hiệu";
  if (values.category === "") errors.category = "Vui lòng chọn danh mục";
  if (values.pack.trim() === "")
    errors.pack = "Vui lòng nhập quy cách (ví dụ: Cuốn, Hộp)";

  if (!isWholeNumber(values.price) || Number(values.price) <= 0) {
    errors.price = "Giá phải là số nguyên lớn hơn 0";
  }

  if (values.oldPrice.trim() !== "") {
    if (!isWholeNumber(values.oldPrice)) {
      errors.oldPrice = "Giá cũ phải là số nguyên";
    } else if (Number(values.oldPrice) <= Number(values.price)) {
      errors.oldPrice = "Giá cũ phải lớn hơn giá bán";
    }
  }

  if (values.stock.trim() !== "" && !isWholeNumber(values.stock)) {
    errors.stock = "Số lượng phải là số nguyên không âm";
  }

  if (values.shortDescription.trim() === "") {
    errors.shortDescription = "Vui lòng nhập mô tả ngắn";
  }

  if (image === "") errors.imageUrl = "Vui lòng nhập đường dẫn hoặc tải ảnh lên";

  const errorLine = form.querySelector("[data-form-error]");

  if (showFormErrors(form, errors)) {
    errorLine.textContent = "Vui lòng kiểm tra lại các thông tin được đánh dấu.";

    return;
  }

  const price = Number(values.price);
  const oldPrice = values.oldPrice.trim() === "" ? undefined : Number(values.oldPrice);
  const stock = values.stock.trim() === "" ? undefined : Number(values.stock);
  const shortDescription = values.shortDescription.trim();
  const paragraphs = values.description
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const saved = {
    // Giữ nguyên các trường form không chỉnh sửa (ảnh phụ, màu sắc, xếp hạng...)
    ...existing,
    id: existing
      ? existing.id
      : uniqueSlug(
          values.name,
          products.map((item) => item.id),
        ),
    sku: values.sku.trim(),
    name: values.name.trim(),
    brand: values.brand.trim(),
    category: values.category,
    pack: values.pack.trim(),
    price,
    oldPrice,
    stock,
    shortDescription,
    description: paragraphs.length > 0 ? paragraphs : [shortDescription],
    image,
    alt: values.name.trim(),
    isHot: values.isHot,
    isNew: values.isNew,
    isBestSeller: Boolean(existing && existing.isBestSeller),
  };

  // Sản phẩm có nhiều đơn vị: cập nhật giá của đơn vị đầu tiên, các đơn vị khác giữ nguyên.
  if (existing && existing.units) {
    saved.units = existing.units.map((unit, index) =>
      index === 0 ? { ...unit, price, oldPrice } : unit,
    );
  }

  saveProduct(saved);
  closeModal();
  toast(existing ? "Đã cập nhật sản phẩm." : "Đã thêm sản phẩm mới.");
  rerenderAdmin();
};

// ---------- Quản lý danh mục ----------

function categoriesSectionHtml() {
  return /* HTML */ `
    ${pageHeaderHtml(
      "Quản lý danh mục",
      "Danh mục hiển thị trên thanh menu và trang chủ của cửa hàng.",
      '<button type="button" class="btn small" data-action="category-new">+ Thêm danh mục</button>',
    )}
    <div id="admin-table"></div>
  `;
}

function refreshCategoriesTable() {
  const rows = categories
    .map((category) => {
      const list = products.filter((product) => product.category === category.id);
      const isExpanded = adminState.expandedCategoryId === category.id;
      const productsHtml =
        list.length === 0
          ? '<p class="muted">Danh mục này chưa có sản phẩm.</p>'
          : '<ul class="mini-products">' +
            list
              .map(
                (product) =>
                  '<li><img src="' +
                  imageSrc(product.image) +
                  '" alt=""><div><strong>' +
                  esc(product.name) +
                  "</strong><small>" +
                  money(product.price) +
                  "</small></div></li>",
              )
              .join("") +
            "</ul>";

      return /* HTML */ `
        <tr>
          <td>
            <div class="cell-product">
              <span
                class="cat-icon"
                aria-hidden="true"
              >
                ${esc(category.icon)}
              </span>
              <div>
                <strong>${esc(category.label)}</strong>
                <small>${esc(category.short)}</small>
              </div>
            </div>
          </td>
          <td class="muted">#danh-muc/${esc(category.id)}</td>
          <td>
            <button
              type="button"
              class="link"
              data-action="category-toggle"
              data-id="${esc(category.id)}"
              aria-expanded="${isExpanded}"
            >
              ${list.length} sản phẩm ${isExpanded ? "▴" : "▾"}
            </button>
          </td>
          <td class="cell-actions">
            <button
              type="button"
              class="link"
              data-action="category-edit"
              data-id="${esc(category.id)}"
            >
              Sửa
            </button>
            <button
              type="button"
              class="link-danger"
              data-action="category-delete"
              data-id="${esc(category.id)}"
            >
              Xóa
            </button>
          </td>
        </tr>
        ${isExpanded
          ? '<tr class="expanded-row"><td colspan="4">' + productsHtml + "</td></tr>"
          : ""}
      `;
    })
    .join("");

  document.getElementById("admin-table").innerHTML = tableHtml(
    ["Danh mục", "Mã (đường dẫn)", "Số sản phẩm", "Thao tác"],
    rows,
    categories.length,
    "Chưa có danh mục nào.",
  );
}

actions["category-toggle"] = (button) => {
  adminState.expandedCategoryId =
    adminState.expandedCategoryId === button.dataset.id ? null : button.dataset.id;
  refreshCategoriesTable();
};

actions["category-new"] = () => openCategoryForm(null);

actions["category-edit"] = (button) => openCategoryForm(getCategory(button.dataset.id));

actions["category-delete"] = (button) => {
  const category = getCategory(button.dataset.id);

  if (!category) {
    return;
  }

  confirmDialog({
    title: "Xóa danh mục",
    message:
      'Bạn có chắc muốn xóa danh mục "' +
      category.label +
      '"? Danh mục còn sản phẩm sẽ không xóa được.',
    confirmLabel: "Xóa danh mục",
    danger: true,
    onConfirm: () => {
      const result = deleteCategory(category.id);

      if (result.ok) {
        toast('Đã xóa danh mục "' + category.label + '".');
      } else {
        toast(result.message, "error");
      }

      rerenderAdmin();
    },
  });
};

function openCategoryForm(category) {
  openModal(
    category ? "Chỉnh sửa danh mục" : "Thêm danh mục",
    /* HTML */ `
      <form
        class="stack-form"
        data-form="category"
        data-id="${esc(category ? category.id : "")}"
        novalidate
      >
        ${fieldHtml({
          name: "label",
          label: "Tên danh mục",
          value: category ? category.label : "",
        })}
        ${fieldHtml({
          name: "short",
          label: "Mô tả ngắn",
          value: category ? category.short : "",
          placeholder: "Ví dụ: Bút bi, bút gel, bút chì",
        })}
        ${fieldHtml({
          name: "icon",
          label: "Biểu tượng (không bắt buộc)",
          value: category ? category.icon : "",
          hint: "Một ký tự hoặc emoji hiển thị ở trang chủ.",
        })}
        <div class="modal-actions">
          <button
            type="button"
            class="btn light"
            data-close
          >
            Hủy
          </button>
          <button
            type="submit"
            class="btn"
          >
            ${category ? "Xác nhận cập nhật" : "Xác nhận thêm danh mục"}
          </button>
        </div>
      </form>
    `,
    "sm",
  );
}

formHandlers.category = (form) => {
  const values = readForm(form);
  const existing = form.dataset.id ? getCategory(form.dataset.id) : null;
  const errors = {};
  const labelTaken = categories.some(
    (item) =>
      (!existing || item.id !== existing.id) &&
      item.label.toLowerCase() === values.label.trim().toLowerCase(),
  );

  if (values.label.trim() === "") errors.label = "Vui lòng nhập tên danh mục";
  else if (labelTaken) errors.label = "Tên danh mục này đã tồn tại";

  if (values.short.trim() === "") errors.short = "Vui lòng nhập mô tả ngắn";
  if (values.icon.trim().length > 2) errors.icon = "Biểu tượng tối đa 2 ký tự";

  if (showFormErrors(form, errors)) {
    return;
  }

  saveCategory({
    // Mã danh mục dùng trong đường dẫn nên không đổi khi sửa.
    id: existing
      ? existing.id
      : uniqueSlug(
          values.label,
          categories.map((item) => item.id),
        ),
    label: values.label.trim(),
    short: values.short.trim(),
    icon: values.icon.trim() || "◆",
  });
  closeModal();
  toast(existing ? "Đã cập nhật danh mục." : "Đã thêm danh mục mới.");
  rerenderAdmin();
};

// ---------- Quản lý đơn hàng ----------

function ordersSectionHtml() {
  const statusOptions = [{ value: "all", label: "Tất cả trạng thái" }].concat(
    ORDER_STATUSES.map((status) => ({ value: status.value, label: status.label })),
  );

  return /* HTML */ `
    ${pageHeaderHtml(
      "Quản lý đơn hàng",
      "Xem chi tiết và cập nhật trạng thái các đơn hàng.",
    )}
    <div class="admin-toolbar">
      <input
        type="search"
        aria-label="Tìm đơn hàng"
        placeholder="Tìm theo mã đơn, tên, số điện thoại..."
        value="${esc(adminState.search)}"
        data-admin-filter="search"
      />
      ${filterSelectHtml(
        "orderStatus",
        "Lọc theo trạng thái",
        statusOptions,
        adminState.orderStatus,
      )}
    </div>
    <p
      class="muted"
      id="admin-count"
    ></p>
    <div id="admin-table"></div>
  `;
}

function refreshOrdersTable() {
  const needle = simplify(adminState.search.trim());
  const visible = orders
    .filter(
      (order) =>
        (!needle ||
          simplify(
            order.id + " " + order.customer.fullName + " " + order.customer.phone,
          ).includes(needle)) &&
        (adminState.orderStatus === "all" || order.status === adminState.orderStatus),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const rows = visible
    .map(
      (order) => /* HTML */ `
        <tr>
          <td><strong>${esc(order.id)}</strong></td>
          <td>
            <strong>${esc(order.customer.fullName)}</strong>
            <small>${esc(order.customer.phone)}</small>
          </td>
          <td>${formatDateTime(order.createdAt)}</td>
          <td><strong>${money(order.total)}</strong></td>
          <td>${statusBadge(order.status)}</td>
          <td class="cell-actions">
            <button
              type="button"
              class="link"
              data-action="order-open"
              data-id="${esc(order.id)}"
            >
              Chi tiết
            </button>
          </td>
        </tr>
      `,
    )
    .join("");

  document.getElementById("admin-count").innerHTML =
    "Hiển thị <strong>" + visible.length + "</strong> / " + orders.length + " đơn hàng";
  document.getElementById("admin-table").innerHTML = tableHtml(
    ["Mã đơn", "Khách hàng", "Ngày đặt", "Tổng tiền", "Trạng thái", "Thao tác"],
    rows,
    visible.length,
    "Không tìm thấy đơn hàng phù hợp.",
  );
}

actions["order-open"] = (button) => openOrderModal(button.dataset.id);

// Hộp thoại chi tiết đơn hàng, cho phép Admin cập nhật trạng thái.
function openOrderModal(orderId) {
  const order = orders.find((item) => item.id === orderId);

  if (!order) {
    return;
  }

  const locked = isFinalStatus(order.status);

  openModal(
    "Đơn hàng " + order.id,
    /* HTML */ `
      ${orderTrackerHtml(order.status)}
      <div class="status-editor">
        ${selectHtml({
          name: "status",
          label: "Trạng thái đơn hàng",
          value: order.status,
          options: ORDER_STATUSES.map((status) => ({
            value: status.value,
            label: status.label,
          })),
        }).replace("<select", locked ? "<select disabled" : "<select")}
        <button
          type="button"
          class="btn small"
          data-action="order-save-status"
          data-id="${esc(order.id)}"
          ${locked ? "disabled" : ""}
        >
          Cập nhật trạng thái
        </button>
      </div>
      ${locked
        ? '<p class="muted">Đơn đã giao hoặc đã hủy nên không thể đổi trạng thái.</p>'
        : ""}
      ${orderDetailHtml(order)}
    `,
    "lg",
  );
}

actions["order-save-status"] = (button) => {
  const orderId = button.dataset.id;
  const select = document.getElementById("f-status");
  const order = orders.find((item) => item.id === orderId);

  if (!order || select.value === order.status) {
    return;
  }

  const result = updateOrderStatus(orderId, select.value);

  if (result.ok) {
    toast("Đã cập nhật đơn " + orderId + ".");
  } else {
    toast(result.message, "error");
  }

  rerenderAdmin();
  openOrderModal(orderId);
};

// ---------- Quản lý người dùng ----------

function usersSectionHtml() {
  const roleOptions = [
    { value: "all", label: "Mọi quyền" },
    { value: "admin", label: "Admin" },
    { value: "user", label: "User" },
  ];

  return /* HTML */ `
    ${pageHeaderHtml(
      "Quản lý người dùng",
      "Khóa/mở khóa tài khoản và phân biệt quyền Admin, User.",
    )}
    <div class="admin-toolbar">
      <input
        type="search"
        aria-label="Tìm người dùng"
        placeholder="Tìm theo tên, email, số điện thoại..."
        value="${esc(adminState.search)}"
        data-admin-filter="search"
      />
      ${filterSelectHtml("role", "Lọc theo quyền", roleOptions, adminState.role)}
    </div>
    <p
      class="muted"
      id="admin-count"
    ></p>
    <div id="admin-table"></div>
  `;
}

function refreshUsersTable() {
  const needle = simplify(adminState.search.trim());
  const me = currentUser();
  const visible = users.filter(
    (user) =>
      (!needle ||
        simplify(user.fullName + " " + user.email + " " + user.phone).includes(
          needle,
        )) &&
      (adminState.role === "all" || user.role === adminState.role),
  );
  const rows = visible
    .map((user) => {
      const isSelf = me && user.id === me.id;
      const disabled = isSelf ? "disabled" : "";

      return /* HTML */ `
        <tr>
          <td>
            <strong>
              ${esc(user.fullName)}${isSelf ? " <small>(Bạn)</small>" : ""}
            </strong>
            <small>${esc(user.email)}</small>
          </td>
          <td>${esc(user.phone)}</td>
          <td>
            <span class="role role-${user.role}">
              ${user.role === "admin" ? "Admin" : "User"}
            </span>
          </td>
          <td>
            <span
              class="status ${user.isLocked ? "status-cancelled" : "status-delivered"}"
            >
              ${user.isLocked ? "Đã khóa" : "Hoạt động"}
            </span>
          </td>
          <td>${formatDate(user.createdAt)}</td>
          <td class="cell-actions">
            <button
              type="button"
              class="link"
              data-action="user-view"
              data-id="${esc(user.id)}"
            >
              Xem
            </button>
            <button
              type="button"
              class="link-danger"
              data-action="${user.isLocked ? "user-unlock" : "user-lock"}"
              data-id="${esc(user.id)}"
              ${disabled}
            >
              ${user.isLocked ? "Mở khóa" : "Khóa"}
            </button>
            <button
              type="button"
              class="link"
              data-action="user-role"
              data-id="${esc(user.id)}"
              ${disabled}
            >
              ${user.role === "admin" ? "Thu quyền" : "Cấp Admin"}
            </button>
          </td>
        </tr>
      `;
    })
    .join("");

  document.getElementById("admin-count").innerHTML =
    "Hiển thị <strong>" + visible.length + "</strong> / " + users.length + " tài khoản";
  document.getElementById("admin-table").innerHTML = tableHtml(
    ["Người dùng", "Số điện thoại", "Quyền", "Trạng thái", "Ngày tạo", "Thao tác"],
    rows,
    visible.length,
    "Không tìm thấy người dùng phù hợp.",
  );
}

// Xác nhận rồi chạy một thao tác trên tài khoản.
function confirmUserAction(userId, config) {
  const user = users.find((item) => item.id === userId);

  if (!user) {
    return;
  }

  confirmDialog({
    title: config.title,
    message: config.message(user),
    confirmLabel: config.confirmLabel(user),
    danger: Boolean(config.danger),
    onConfirm: () => {
      const result = config.run(user);

      if (result.ok) {
        toast("Đã cập nhật tài khoản.");
      } else {
        toast(result.message, "error");
      }

      rerenderAdmin();
    },
  });
}

actions["user-lock"] = (button) =>
  confirmUserAction(button.dataset.id, {
    title: "Khóa tài khoản",
    message: (user) =>
      "Khóa tài khoản của " +
      user.fullName +
      "? Người này sẽ không thể đăng nhập cho đến khi được mở khóa.",
    confirmLabel: () => "Khóa tài khoản",
    danger: true,
    run: (user) => setUserLocked(user.id, true),
  });

actions["user-unlock"] = (button) =>
  confirmUserAction(button.dataset.id, {
    title: "Mở khóa tài khoản",
    message: (user) =>
      "Mở khóa tài khoản của " +
      user.fullName +
      "? Người này có thể đăng nhập trở lại.",
    confirmLabel: () => "Mở khóa",
    run: (user) => setUserLocked(user.id, false),
  });

actions["user-role"] = (button) =>
  confirmUserAction(button.dataset.id, {
    title: "Đổi quyền tài khoản",
    message: (user) =>
      user.role === "user"
        ? "Cấp quyền Admin cho " +
          user.fullName +
          "? Người này sẽ vào được khu vực quản trị."
        : "Thu hồi quyền Admin của " +
          user.fullName +
          "? Người này sẽ trở thành người dùng thường.",
    confirmLabel: (user) =>
      user.role === "user" ? "Cấp quyền Admin" : "Thu hồi quyền",
    run: (user) => setUserRole(user.id, user.role === "admin" ? "user" : "admin"),
  });

// Hộp thoại xem thông tin tài khoản và các đơn hàng của người dùng.
actions["user-view"] = (button) => {
  const user = users.find((item) => item.id === button.dataset.id);

  if (!user) {
    return;
  }

  const list = getUserOrders(user);
  const spent = list
    .filter((order) => order.status === "delivered")
    .reduce((sum, order) => sum + order.total, 0);
  // Sổ địa chỉ (tối đa 3), địa chỉ đầu tiên là mặc định.
  const addresses = user.addresses || [];
  const address = addresses.length
    ? addresses
        .map(
          (item, index) =>
            index +
            1 +
            ". " +
            item.fullName +
            " · " +
            item.phone +
            " — " +
            formatAddress(item),
        )
        .join("\n")
    : "Chưa cập nhật";
  const infoRows = [
    ["Họ và tên", user.fullName],
    ["Email", user.email],
    ["Số điện thoại", user.phone],
    ["Quyền", user.role === "admin" ? "Quản trị viên (Admin)" : "Người dùng (User)"],
    ["Trạng thái", user.isLocked ? "Đã bị khóa" : "Đang hoạt động"],
    ["Ngày tạo", formatDate(user.createdAt)],
    ["Sổ địa chỉ (" + addresses.length + ")", address],
    ["Tổng đã mua (đơn đã giao)", money(spent)],
  ]
    .map(
      ([label, value]) =>
        "<div><dt>" +
        esc(label) +
        '</dt><dd class="pre-line">' +
        esc(value) +
        "</dd></div>",
    )
    .join("");
  const orderRows =
    list.length === 0
      ? '<p class="muted">Người dùng này chưa có đơn hàng nào.</p>'
      : '<ul class="user-orders">' +
        list
          .map(
            (order) =>
              "<li><strong>" +
              esc(order.id) +
              "</strong><span>" +
              formatDate(order.createdAt) +
              "</span><b>" +
              money(order.total) +
              "</b>" +
              statusBadge(order.status) +
              "</li>",
          )
          .join("") +
        "</ul>";

  openModal(
    "Thông tin tài khoản",
    '<dl class="info-grid">' +
      infoRows +
      "</dl><h3>Đơn hàng (" +
      list.length +
      ")</h3>" +
      orderRows,
    "md",
  );
};
