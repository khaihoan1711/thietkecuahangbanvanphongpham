// ============================================================
// TRANG BÁN HÀNG: danh sách sản phẩm, giỏ hàng, chi tiết sản phẩm, trang danh mục và điều hướng.
// Dữ liệu lấy từ store.js, các trang tài khoản và quản trị nằm ở account.js và admin.js.
// ============================================================

// Biểu tượng trái tim (giống icon "heart" của bản Next.js).
const HEART_ICON =
  '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';

// Nút trái tim ở góc ảnh sản phẩm: bấm để thêm hoặc bỏ khỏi danh sách yêu thích.
function favoriteButtonHtml(p) {
  const active = isFavorite(p.id);
  const label =
    (active ? "Bỏ " : "Thêm ") +
    p.name +
    (active ? " khỏi" : " vào") +
    " danh sách yêu thích";

  return (
    '<button type="button" class="fav-button" data-fav="' +
    esc(p.id) +
    '" aria-pressed="' +
    active +
    '" aria-label="' +
    esc(label) +
    '" title="' +
    (active ? "Bỏ yêu thích" : "Thêm vào yêu thích") +
    '">' +
    HEART_ICON +
    "</button>"
  );
}

// Hàng 5 ngôi sao, tô vàng theo điểm (có thể lẻ, ví dụ 4,5 sao).
function starsHtml(value, className = "") {
  const label = value
    ? value.toLocaleString("vi-VN") + " trên 5 sao"
    : "Chưa có đánh giá";

  return (
    '<span class="stars ' +
    className +
    '" role="img" aria-label="' +
    label +
    '"><span aria-hidden="true">★★★★★</span><span class="stars-fill" aria-hidden="true" style="width:' +
    Math.max(0, Math.min(100, (value / 5) * 100)) +
    '%">★★★★★</span></span>'
  );
}

const card = (p) => /* HTML */ `
  <article class="card">
    <div class="card-art">
      <a
        href="#san-pham/${encodeURIComponent(p.id)}"
        aria-label="Xem chi tiết ${esc(p.name)}"
      >
        <img
          loading="lazy"
          src="${imageSrc(p.image)}"
          alt="${esc(p.alt)}"
        />
      </a>
      <span class="badge">${esc(categoryLabel(p.category))}</span>
      ${favoriteButtonHtml(p)}
      ${rankOf(p.id)
        ? '<span class="badge top-seller">Top ' + rankOf(p.id) + "</span>"
        : ""}
      ${p.isNew ? '<span class="badge new">MỚI</span>' : ""}${p.oldPrice
        ? /* HTML */ `
            <span class="badge sale">
              -${Math.round((1 - p.price / p.oldPrice) * 100)}%
            </span>
          `
        : ""}
    </div>
    <div class="card-body">
      <span class="brand">${esc(p.brand)} · ${esc(p.sku)}</span>
      <h3><a href="#san-pham/${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>
      <div class="pack-row">
        <span class="pack">${esc(p.pack)}</span>
        <span class="sold">Đã bán ${soldCount(p.id).toLocaleString("vi-VN")}</span>
      </div>
      <div class="prices">
        <span class="price">${money(p.price)}</span>
        ${p.oldPrice
          ? /* HTML */ `
              <del>${money(p.oldPrice)}</del>
            `
          : ""}
      </div>
      <div class="card-rating">
        ${ratingOf(p.id).count
          ? "<strong>" + ratingOf(p.id).average.toLocaleString("vi-VN") + "</strong>"
          : ""}
        ${starsHtml(ratingOf(p.id).average)}
        <span>(${ratingOf(p.id).count})</span>
      </div>
      ${p.stock === 0
        ? '<button class="add" disabled>Hết hàng</button>'
        : '<button class="add" data-add="' + esc(p.id) + '">+ Thêm vào giỏ</button>'}
    </div>
  </article>
`;
const render = (id, list) =>
  (document.getElementById(id).innerHTML = list.map(card).join(""));
// ---------- Menu danh mục xổ xuống ----------

// Mục con của menu cho các danh mục mặc định. Danh mục Admin thêm mới chỉ hiện một liên kết.
const menuGroups = [
  {
    category: "but",
    children: [
      {
        label: "Bút bi",
        q: "bút bi",
        children: [
          { label: "Bút bi Thiên Long", q: "bút bi thiên long" },
          { label: "Bút bi cao cấp", q: "cao cấp" },
        ],
      },
      { label: "Bút gel", q: "bút gel" },
      { label: "Bút chì", q: "bút chì" },
      { label: "Bút dạ quang", q: "dạ quang" },
      { label: "Bút lông bảng", q: "lông bảng" },
      { label: "Bút xóa", q: "bút xóa" },
    ],
  },
  {
    category: "vo-so",
    children: [
      { label: "Tập học sinh", q: "tập" },
      { label: "Sổ lò xo", q: "sổ lò xo" },
      { label: "Sổ còng", q: "sổ còng" },
    ],
  },
  {
    category: "giay",
    children: [
      { label: "Giấy in A4", q: "giấy in" },
      { label: "Ream giấy A4", q: "ream" },
      { label: "Giấy ghi chú", q: "ghi chú" },
      { label: "Giấy phân trang", q: "phân trang" },
      { label: "Bìa hồ sơ", q: "bìa" },
    ],
  },
  {
    category: "dung-cu",
    children: [
      { label: "Kéo", q: "kéo" },
      { label: "Bấm kim & kim bấm", q: "kim" },
      { label: "Kẹp bướm", q: "kẹp bướm" },
      { label: "Băng keo", q: "băng keo" },
      { label: "Gôm tẩy", q: "gôm" },
      {
        label: "Thước & compa",
        q: "thước",
        children: [
          { label: "Thước kẻ", q: "thước" },
          { label: "Compa", q: "compa" },
        ],
      },
      { label: "Máy tính", q: "máy tính" },
    ],
  },
  {
    category: "hoa-pham",
    children: [
      { label: "Màu nước", q: "màu nước" },
      { label: "Sáp màu", q: "sáp" },
      { label: "Bút chì màu", q: "chì màu" },
      { label: "Bút lông màu", q: "lông màu" },
      { label: "Cọ vẽ", q: "cọ" },
    ],
  },
  {
    category: "balo",
    children: [
      { label: "Balo & cặp", q: "balo" },
      { label: "Hộp bút", q: "hộp" },
      { label: "Bóp viết", q: "bóp" },
    ],
  },
];
const categoryHref = (category, q) =>
  "#danh-muc/" + category + (q ? "?q=" + encodeURIComponent(q) : "");
const subLink = (categoryId, item) =>
  `<a href="${categoryHref(categoryId, item.q)}">${esc(item.label)}${
    item.children ? '<span aria-hidden="true">›</span>' : ""
  }</a>`;

// Phiên bản dữ liệu đã dùng để vẽ menu và trang chủ (so với dataVersion trong store.js).
let navVersion = -1;
let renderedVersion = -1;

// Vẽ thanh menu danh mục. Danh mục lấy từ kho dữ liệu nên Admin thêm, sửa, xóa là menu đổi theo.
function renderNav() {
  const groupsHtml = categories
    .map((category) => {
      const configured = menuGroups.find((group) => group.category === category.id);
      const children = configured ? configured.children : [];
      const dropdown = children.length
        ? `<ul class="mega-drop">${children
            .map(
              (item) =>
                `<li class="${item.children ? "has-sub" : ""}">${subLink(category.id, item)}${
                  item.children
                    ? `<ul class="mega-sub">${item.children
                        .map((child) => `<li>${subLink(category.id, child)}</li>`)
                        .join("")}</ul>`
                    : ""
                }</li>`,
            )
            .join("")}</ul>`
        : "";

      return (
        `<li class="mega-item"><a class="mega-top" href="${categoryHref(category.id)}">${esc(category.label)}` +
        (children.length ? '<i aria-hidden="true"></i>' : "") +
        `</a>${dropdown}</li>`
      );
    })
    .join("");

  document.getElementById("mega-menu").innerHTML =
    '<li><a class="mega-top" href="#">Trang chủ</a></li>' +
    groupsHtml +
    '<li><a class="mega-top" href="#khuyen-mai">Khuyến mãi</a></li>' +
    '<li><a class="mega-top" href="#tin-tuc">Tin tức</a></li>' +
    '<li><a class="mega-top" href="#lien-he">Liên hệ</a></li>';
  document.getElementById("category-menu").innerHTML = categories
    .map(
      (category) =>
        `<button data-category="${esc(category.id)}">${esc(category.icon)} ${esc(category.label)}</button>`,
    )
    .join("");
  navVersion = dataVersion;
}

// Banner chung: ảnh đầu tiên của slideshow, đã nhúng sẵn ở đầu trang.
const bannerSrc = document.querySelector(".shop-banner").src;

// Ảnh banner riêng của từng danh mục mẫu (nhúng sẵn trong productImages).
// Danh mục do Admin tạo thêm chưa có ảnh riêng thì dùng banner chung.
const CATEGORY_BANNERS = ["but", "vo-so", "giay", "dung-cu", "hoa-pham", "balo"];

function categoryBannerSrc(category) {
  return CATEGORY_BANNERS.includes(category)
    ? imageSrc("/images/products/banner-" + category + ".jpg")
    : bannerSrc;
}

// Vẽ các khu sản phẩm của trang chủ. Gọi lại khi Admin thay đổi dữ liệu.
function renderHome() {
  render("featured-grid", products.filter((p) => p.isHot).slice(0, 8));
  render("best-grid", bestSellers());
  render(
    "new-grid",
    products.filter((p) => p.isNew),
  );
  render("sale-grid", products.filter((p) => p.oldPrice > p.price).slice(0, 8));
  document.getElementById("categories").innerHTML = categories
    .map(
      (category) => /* HTML */ `
        <button
          class="category"
          data-category="${esc(category.id)}"
        >
          <b aria-hidden="true">${esc(category.icon)}</b>
          <span>${esc(category.label)}</span>
        </button>
      `,
    )
    .join("");

  // Danh sách danh mục trong ô lọc, giữ nguyên lựa chọn hiện tại nếu còn.
  const filterSelect = document.getElementById("filter-category");
  const kept = filterSelect.value || "all";

  filterSelect.innerHTML =
    '<option value="all">Tất cả danh mục</option>' +
    categories
      .map(
        (category) =>
          `<option value="${esc(category.id)}">${esc(category.label)}</option>`,
      )
      .join("");
  filterSelect.value = categoryExists(kept) ? kept : "all";
  catalog();
  renderedVersion = dataVersion;
}

function catalog() {
  const q = simplify(document.getElementById("catalog-search").value.trim()),
    cat = document.getElementById("filter-category").value,
    sort = document.getElementById("sort").value;
  const list = products.filter(
    (p) =>
      (cat === "all" || cat === p.category) &&
      simplify(
        p.name + " " + p.brand + " " + p.sku + " " + p.shortDescription,
      ).includes(q),
  );
  if (sort === "asc") list.sort((a, b) => a.price - b.price);
  if (sort === "desc") list.sort((a, b) => b.price - a.price);
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "vi"));
  if (sort === "featured")
    list.sort((a, b) => Number(Boolean(b.isHot)) - Number(Boolean(a.isHot)));
  render("all-grid", list);
  if (!list.length)
    document.getElementById("all-grid").innerHTML =
      '<p class="empty">Không tìm thấy sản phẩm phù hợp.</p>';
  document.getElementById("results").textContent = list.length + " sản phẩm";
}
["catalog-search", "filter-category", "sort"].forEach((id) =>
  document
    .getElementById(id)
    .addEventListener(id === "catalog-search" ? "input" : "change", catalog),
);
// ---------- Sản phẩm yêu thích (lưu mã sản phẩm, sản phẩm vừa thêm đứng đầu) ----------
let favorites = [];
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites) || "[]");
  favorites = Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
} catch {}

function isFavorite(productId) {
  return favorites.includes(productId);
}

// Sản phẩm yêu thích còn tồn tại (Admin có thể đã xóa sản phẩm).
function favoriteProducts() {
  return favorites.map((id) => products.find((p) => p.id === id)).filter(Boolean);
}

function refreshFavorites() {
  const count = favoriteProducts().length;
  const badge = document.getElementById("fav-count");

  badge.textContent = count;
  badge.hidden = count === 0;
  document.querySelectorAll("[data-fav]").forEach((button) => {
    const p = products.find((item) => item.id === button.dataset.fav);

    if (p) button.outerHTML = favoriteButtonHtml(p);
  });
}

function toggleFavorite(productId) {
  const removing = isFavorite(productId);

  favorites = removing
    ? favorites.filter((id) => id !== productId)
    : [productId, ...favorites];
  try {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  } catch {}
  toast(
    removing
      ? "Đã bỏ sản phẩm khỏi danh sách yêu thích."
      : "Đã thêm sản phẩm vào danh sách yêu thích.",
  );
  // Đang ở trang yêu thích thì vẽ lại danh sách, còn lại chỉ đổi trạng thái nút.
  if (location.hash === "#yeu-thich") renderFavoritesPage();
  else refreshFavorites();
}

// Trang "Sản phẩm yêu thích".
function renderFavoritesPage() {
  const list = favoriteProducts();

  showView("page");
  document.title = "Sản phẩm yêu thích — KhaiHoanShop";
  pageRoot.innerHTML =
    list.length === 0
      ? /* HTML */ `
          <section class="page-section">
            <div class="wrap notice-box">
              <h1>Bạn chưa có sản phẩm yêu thích</h1>
              <p>Bấm vào biểu tượng trái tim ở góc mỗi sản phẩm để lưu lại.</p>
              <div class="buttons center">
                <a
                  class="btn"
                  href="#tat-ca"
                >
                  Xem sản phẩm
                </a>
              </div>
            </div>
          </section>
        `
      : /* HTML */ `
          <section class="page-section">
            <div class="wrap">
              <h1>Sản phẩm yêu thích</h1>
              <p class="muted">${list.length} sản phẩm</p>
              <div class="grid">${list.map(card).join("")}</div>
            </div>
          </section>
        `;
  refreshFavorites();
}

renderNav();
renderHome();
document.getElementById("header-search").addEventListener("submit", (e) => {
  e.preventDefault();
  showHome();
  location.hash = "tat-ca";
  document.getElementById("catalog-search").value = e.target.elements.q.value;
  document.getElementById("filter-category").value = "all";
  catalog();
  document.getElementById("tat-ca").scrollIntoView();
});
let cart = [];
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) || "[]");
  cart = normalizeCart(
    Array.isArray(saved)
      ? saved.map(
          (i) =>
            i && {
              ...i,
              productId: i.productId ?? i.id,
              quantity: i.quantity ?? i.qty,
            },
        )
      : [],
    products,
  );
} catch {}
const detailRoot = document.getElementById("product-detail");
let activeProduct = null,
  activeImages = [],
  activeSelection = {},
  activeImage = "";

function save() {
  try {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  } catch {}
  refreshCart();
  if (activeProduct) syncDetail();
}
function clearCart() {
  cart = [];
  save();
}

// Các dòng trong giỏ hàng. Sản phẩm đã bị Admin xóa thì được bỏ qua.
function cartLines() {
  return cart.flatMap((item) => {
    const base = getProduct(item.productId);

    if (!base) {
      return [];
    }

    return [
      { base, product: selectedProduct(base, item), quantity: item.quantity, item },
    ];
  });
}

// Tạm tính, phí vận chuyển, giảm giá và tổng cộng của một danh sách dòng giỏ hàng.
// Tổng cộng = tạm tính + phí giao − giảm giá (giảm giá chỉ có khi khách nhập mã hợp lệ).
function calculateTotals(lines, discount = 0) {
  const subtotal = lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  );

  return {
    subtotal,
    shipping: SHIPPING_FEE,
    discount,
    total: subtotal + SHIPPING_FEE - discount,
  };
}

function refreshCart() {
  const lines = cartLines();

  document.getElementById("place-order").disabled = lines.length === 0;
  document.getElementById("cart-count").textContent = lines.reduce(
    (sum, line) => sum + line.quantity,
    0,
  );
  document.getElementById("cart-lines").innerHTML = lines.length
    ? lines
        .map((line) => {
          const p = line.product,
            key = cartKey(line.item);
          return /* HTML */ `
            <div class="cart-line">
              <img
                src="${imageSrc(p.image)}"
                alt="${esc(p.alt)}"
              />
              <div class="info">
                <a
                  href="#san-pham/${encodeURIComponent(p.id)}"
                  data-cart-detail
                >
                  <strong>${esc(p.name)}</strong>
                </a>
                <div class="muted">${esc(p.pack)}</div>
                <div class="muted">${money(p.price)} × ${line.quantity}</div>
                <strong>${money(p.price * line.quantity)}</strong>
              </div>
              <input
                aria-label="Số lượng ${esc(p.name)} ${esc(p.pack)}"
                type="number"
                min="1"
                max="${maxCartQuantity(line.base, cart, line.item)}"
                value="${line.quantity}"
                data-qty="${esc(key)}"
              />
              <button
                class="remove"
                data-remove="${esc(key)}"
                aria-label="Xóa ${esc(p.name)} ${esc(p.pack)}"
              >
                Xóa
              </button>
            </div>
          `;
        })
        .join("")
    : '<p class="empty">Giỏ hàng đang trống. Chọn món đồ bạn yêu thích nhé!</p>';
  document.getElementById("cart-total").textContent =
    "Tạm tính: " + money(calculateTotals(lines).subtotal);
}
refreshCart();
refreshFavorites();

// Các khung hiển thị: mỗi lúc chỉ hiện một khung (trang chủ, chi tiết, danh mục, trang thường, quản trị).
const VIEW_ROOTS = {
  home: "main",
  product: "product-detail",
  category: "category-page",
  page: "page-view",
  admin: "admin-root",
};
let currentView = "home";

function showView(name) {
  currentView = name;

  for (const [key, id] of Object.entries(VIEW_ROOTS)) {
    document.getElementById(id).hidden = key !== name;
  }

  // Khu quản trị có khung riêng nên ẩn phần đầu và chân trang của cửa hàng.
  document.body.classList.toggle("is-admin", name === "admin");
}

// Vẽ lại menu và trang chủ nếu dữ liệu đã thay đổi (ví dụ Admin vừa sửa sản phẩm).
function syncStorefront() {
  if (navVersion !== dataVersion) renderNav();
  if (renderedVersion !== dataVersion) renderHome();
  refreshCart();
}

function showHome() {
  showView("home");
  syncStorefront();
  activeProduct = null;
  document.title = "KhaiHoanShop | KhaiHoan Stationery";
}
function remaining() {
  const existing = cart.find(
    (item) =>
      cartKey(item) ===
      cartKey({
        productId: activeProduct.id,
        ...selectionFor(activeProduct, activeSelection),
      }),
  );
  return (
    maxCartQuantity(activeProduct, cart, activeSelection) - (existing?.quantity ?? 0)
  );
}
function detailQuantity() {
  const n = Number(document.getElementById("detail-quantity").value);
  return Number.isFinite(n)
    ? Math.max(1, Math.min(Math.max(1, remaining()), Math.floor(n)))
    : 1;
}
function syncQuantity(value) {
  const limit = Math.max(1, remaining());
  document.getElementById("detail-quantity").value = Math.max(
    1,
    Math.min(limit, value),
  );
  document.getElementById("detail-quantity").max = limit;
  document.getElementById("quantity-minus").disabled = value <= 1;
  document.getElementById("quantity-plus").disabled = value >= limit;
}
function syncDetail() {
  const p = selectedProduct(activeProduct, activeSelection);
  document.getElementById("detail-image").src = imageSrc(activeImage);
  document.getElementById("selected-price").textContent = money(p.price);
  const old = document.getElementById("selected-old-price");
  old.textContent = p.oldPrice ? money(p.oldPrice) : "";
  old.hidden = !p.oldPrice;
  detailRoot
    .querySelectorAll("[data-gallery]")
    .forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(activeImages[Number(button.dataset.gallery)] === activeImage),
      ),
    );
  detailRoot
    .querySelectorAll("[data-unit]")
    .forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.unit === activeSelection.unitId),
      ),
    );
  detailRoot
    .querySelectorAll("[data-color]")
    .forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.color === activeSelection.colorId),
      ),
    );
  const name = document.getElementById("selected-color");
  if (name)
    name.textContent =
      activeProduct.colors.find((c) => c.id === activeSelection.colorId)?.label || "";
  detailRoot.querySelectorAll("[data-purchase]").forEach((button) => {
    button.disabled = remaining() <= 0;
  });
  const hint = document.getElementById("stock-hint");
  if (hint)
    hint.textContent =
      activeProduct.stock === 0
        ? "Sản phẩm đã hết hàng."
        : remaining() <= 0
          ? "Bạn đã chọn hết số lượng có sẵn."
          : `Còn ${activeProduct.stock} sản phẩm trong kho`;
  const unitName = document.getElementById("selected-unit");
  if (unitName) unitName.textContent = p.pack.split(" · ")[0];
  syncQuantity(detailQuantity());
}
function chooseImage(src) {
  activeImage = src;
  // Chỉ đổi màu khi ảnh này là ảnh riêng của đúng một màu
  // (nhiều màu dùng chung ảnh chính thì giữ nguyên màu đang chọn).
  const colors = (activeProduct.colors || []).filter((c) => c.image === src);
  if (colors.length === 1) activeSelection.colorId = colors[0].id;
  syncDetail();
  syncQuantity(1);
  document.getElementById("purchase-message").textContent = "";
}
function renderDetail(product) {
  activeProduct = product;
  activeSelection = selectionFor(product);
  activeImage = selectedProduct(product).image;
  activeImages = [
    ...new Set([
      product.image,
      ...(product.images || []),
      ...(product.colors || []).map((color) => color.image),
    ]),
  ];
  // Mọi sản phẩm dùng chung một bố cục: chọn quy cách (nếu có), chọn màu (nếu có),
  // số lượng, Mua ngay / Thêm vào giỏ.
  const category = categoryLabel(product.category);
  const related = [
    ...products.filter((p) => p.id !== product.id && p.category === product.category),
    ...products.filter((p) => p.id !== product.id && p.category !== product.category),
  ].slice(0, 4);
  detailRoot.innerHTML = /* HTML */ `
    <section class="detail-heading">
      <div class="wrap">
        <h2>${esc(category)}</h2>
        <nav
          class="breadcrumbs"
          aria-label="Đường dẫn sản phẩm"
        >
          <a href="#">Trang chủ</a>
          <span aria-hidden="true">›</span>
          <a
            href="#tat-ca"
            data-category="${product.category}"
          >
            ${esc(category)}
          </a>
          <span aria-hidden="true">›</span>
          <span aria-current="page">${esc(product.name)}</span>
        </nav>
      </div>
    </section>
    <section class="detail-top">
      <div class="wrap detail-layout">
        <div>
          <div class="gallery-main">
            <img
              id="detail-image"
              src="${imageSrc(activeImage)}"
              alt="${esc(product.alt)}"
            />
            ${activeImages.length > 1
              ? '<button type="button" class="gallery-arrow previous" data-gallery-step="-1" aria-label="Ảnh trước">‹</button><button type="button" class="gallery-arrow next" data-gallery-step="1" aria-label="Ảnh tiếp theo">›</button>'
              : ""}
          </div>
          <div
            class="gallery-thumbs"
            aria-label="Ảnh sản phẩm"
          >
            ${activeImages
              .map(
                (image, i) => /* HTML */ `
                  <button
                    type="button"
                    data-gallery="${i}"
                    aria-label="Xem ảnh ${i + 1}"
                    aria-pressed="${activeImage === image}"
                  >
                    <img
                      src="${imageSrc(image)}"
                      alt="${esc(product.name)} — ảnh ${i + 1}"
                    />
                  </button>
                `,
              )
              .join("")}
          </div>
        </div>
        <div class="detail-info">
          <h1
            id="detail-title"
            tabindex="-1"
          >
            ${esc(product.name)}
          </h1>
          <div
            class="detail-rating"
            id="detail-rating"
          >
            ${detailRatingHtml(product)}
          </div>
          <div class="detail-meta">
            <div>
              Thương hiệu:
              <span>${esc(product.brand)}</span>
            </div>
            <div>
              Quy cách:
              <span id="selected-unit">${esc(product.pack)}</span>
            </div>
            <div>
              Tình trạng:
              <span class="${product.stock === 0 ? "out-of-stock" : ""}">
                ${product.stock === 0 ? "Hết hàng" : "Còn hàng"}
              </span>
            </div>
          </div>
          <div
            class="detail-price"
            aria-live="polite"
          >
            <strong id="selected-price">${money(product.price)}</strong>
            <del
              id="selected-old-price"
              ${product.oldPrice ? "" : "hidden"}
            >
              ${product.oldPrice ? money(product.oldPrice) : ""}
            </del>
          </div>
          <p class="detail-summary">${esc(product.shortDescription)}</p>
          ${product.units?.length
            ? /* HTML */ `
                <fieldset class="option-row">
                  <legend class="sr-only">Quy cách</legend>
                  <span class="option-label">Quy cách:</span>
                  ${product.units
                    .map(
                      (unit) => /* HTML */ `
                        <button
                          type="button"
                          class="unit-option"
                          data-unit="${esc(unit.id)}"
                          aria-pressed="${unit.id === activeSelection.unitId}"
                        >
                          ${esc(unit.label)}
                        </button>
                      `,
                    )
                    .join("")}
                </fieldset>
              `
            : ""}
          ${product.colors?.length
            ? /* HTML */ `
                <fieldset class="option-row">
                  <legend class="sr-only">Màu sắc</legend>
                  <span class="option-label">Màu sắc:</span>
                  ${product.colors
                    .map(
                      (color) => /* HTML */ `
                        <button
                          type="button"
                          class="color-option"
                          data-color="${esc(color.id)}"
                          aria-label="Màu ${esc(color.label)}"
                          title="${esc(color.label)}"
                          style="background:${color.hex}"
                          aria-pressed="${color.id === activeSelection.colorId}"
                        ></button>
                      `,
                    )
                    .join("")}
                  <span
                    id="selected-color"
                    class="muted"
                  ></span>
                </fieldset>
              `
            : ""}
          <label
            class="quantity-label"
            for="detail-quantity"
          >
            Số lượng:
          </label>
          <div class="quantity-control">
            <button
              type="button"
              id="quantity-minus"
              data-step="-1"
              aria-label="Giảm số lượng"
              disabled
            >
              −
            </button>
            <input
              id="detail-quantity"
              type="number"
              min="1"
              max="999"
              value="1"
            />
            <button
              type="button"
              id="quantity-plus"
              data-step="1"
              aria-label="Tăng số lượng"
            >
              +
            </button>
          </div>
          ${product.stock !== undefined ? '<p id="stock-hint" class="muted"></p>' : ""}
          <div class="purchase-buttons">
            <button
              type="button"
              class="btn"
              data-purchase="buy"
            >
              MUA NGAY
            </button>
            <button
              type="button"
              class="btn light"
              data-purchase="add"
            >
              + Thêm vào giỏ
            </button>
          </div>
          <p
            id="purchase-message"
            class="purchase-message"
            role="status"
          ></p>
          <a
            class="back-products"
            href="#tat-ca"
            data-category="${product.category}"
          >
            ← Xem thêm ${esc(category.toLowerCase())}
          </a>
        </div>
      </div>
    </section>
    <div class="wrap detail-sections">
      <section class="detail-panel">
        <h2>Mô tả sản phẩm</h2>
        ${product.description
          .map(
            (text) => /* HTML */ `
              <p>${esc(text)}</p>
            `,
          )
          .join("")}
      </section>
      <section class="detail-panel">
        <h2>Thông tin sản phẩm</h2>
        <dl>
          ${[
            ["Mã sản phẩm", product.sku],
            ["Thương hiệu", product.brand],
            ["Danh mục", category],
            [
              "Quy cách",
              product.units
                ? product.units.map((u) => u.label).join(" / ")
                : product.pack,
            ],
            ...(product.colors?.length
              ? [["Màu sắc", product.colors.map((c) => c.label).join(", ")]]
              : []),
            ...(product.stock !== undefined
              ? [["Số lượng còn", product.stock + " sản phẩm"]]
              : []),
          ]
            .map(
              ([label, value]) => /* HTML */ `
                <div>
                  <dt>${label}</dt>
                  <dd>${esc(value)}</dd>
                </div>
              `,
            )
            .join("")}
        </dl>
      </section>
    </div>
    <div class="wrap">${reviewsHtml(product)}</div>
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <h2>Sản phẩm liên quan</h2>
          <a href="#tat-ca">Xem tất cả →</a>
        </div>
        <div class="grid">${related.map(card).join("")}</div>
      </div>
    </section>
  `;
  showView("product");
  document.title = product.name + " — KhaiHoanShop";
  syncDetail();
  window.scrollTo({ top: 0, behavior: "instant" });
  document.getElementById("detail-title").focus({ preventScroll: true });
}
// ---------- Đánh giá sản phẩm ở trang chi tiết ----------

const STAR_LABELS = ["Rất tệ", "Tệ", "Bình thường", "Tốt", "Rất tốt"];

// Dòng "4,5 ★★★★★ 2 đánh giá | Đã bán 12" dưới tên sản phẩm.
function detailRatingHtml(product) {
  const rating = ratingOf(product.id);

  return /* HTML */ `
    <button
      type="button"
      data-action="scroll-reviews"
    >
      ${rating.count
        ? "<strong>" + rating.average.toLocaleString("vi-VN") + "</strong>"
        : ""}
      ${starsHtml(rating.average)}
      <span class="link">
        ${rating.count ? rating.count + " đánh giá" : "Chưa có đánh giá"}
      </span>
    </button>
    <span aria-hidden="true">|</span>
    <span>Đã bán ${soldCount(product.id).toLocaleString("vi-VN")}</span>
  `;
}

function reviewNoticeHtml(permission) {
  if (permission === "login") {
    return '<a href="#" data-login>Đăng nhập</a> để đánh giá. Chỉ khách đã mua và nhận được sản phẩm mới đánh giá được.';
  }
  if (permission === "reviewed") {
    return "Bạn đã đánh giá sản phẩm này. Cảm ơn bạn!";
  }
  return "Chỉ khách đã mua và nhận được sản phẩm này (đơn ở trạng thái “Đã giao hàng”) mới đánh giá được.";
}

// Phần "Đánh giá sản phẩm": điểm trung bình, số đánh giá theo mức sao,
// ô viết đánh giá (chỉ cho khách đã nhận hàng) và danh sách đánh giá.
function reviewsHtml(product) {
  const summary = ratingOf(product.id);
  const list = getReviews(product.id);
  const permission = reviewPermission(product.id);

  return /* HTML */ `
    <section
      class="detail-panel reviews"
      id="reviews"
    >
      <h2>Đánh giá sản phẩm</h2>
      <div class="review-summary">
        <div class="review-score">
          <p>
            ${(summary.count ? summary.average.toLocaleString("vi-VN") : "0") +
            "<small>/5</small>"}
          </p>
          ${starsHtml(summary.average, "large")}
          <span>
            ${summary.count ? summary.count + " đánh giá" : "Chưa có đánh giá"}
          </span>
        </div>
        <ul class="review-bars">
          ${[5, 4, 3, 2, 1]
            .map((star) => {
              const count = summary.counts[star - 1];
              const width = summary.count ? (count / summary.count) * 100 : 0;

              return /* HTML */ `
                <li>
                  <span>${star} ★</span>
                  <span class="bar"><span style="width:${width}%"></span></span>
                  <span>${count}</span>
                </li>
              `;
            })
            .join("")}
        </ul>
      </div>
      ${permission === "allowed"
        ? /* HTML */ `
            <form
              class="review-form"
              data-form="review"
              data-product="${esc(product.id)}"
              novalidate
            >
              <p class="review-form-title">Viết đánh giá của bạn</p>
              <input
                type="hidden"
                name="rating"
                value="0"
              />
              <div
                class="star-picker"
                role="radiogroup"
                aria-label="Số sao"
              >
                ${[1, 2, 3, 4, 5]
                  .map(
                    (star) => /* HTML */ `
                      <button
                        type="button"
                        role="radio"
                        aria-checked="false"
                        data-action="review-star"
                        data-star="${star}"
                        aria-label="${star} sao — ${STAR_LABELS[star - 1]}"
                      >
                        ★
                      </button>
                    `,
                  )
                  .join("")}
                <span class="star-label">Chọn số sao</span>
              </div>
              <label for="review-comment">Nhận xét (không bắt buộc)</label>
              <textarea
                id="review-comment"
                name="comment"
                rows="3"
                maxlength="${REVIEW_MAX_LENGTH}"
                placeholder="Chất lượng sản phẩm, mực viết, giấy, đóng gói…"
              ></textarea>
              <p
                class="form-error"
                data-form-error
                role="alert"
              ></p>
              <button
                type="submit"
                class="review-submit"
              >
                Gửi đánh giá
              </button>
            </form>
          `
        : '<p class="review-notice">' + reviewNoticeHtml(permission) + "</p>"}
      ${list.length
        ? '<ul class="review-list">' +
          list
            .map(
              (review) => /* HTML */ `
                <li>
                  <div class="review-head">
                    <strong>${esc(review.userName)}</strong>
                    ${starsHtml(review.rating)}
                    <span class="muted">${formatDateTime(review.createdAt)}</span>
                  </div>
                  <p class="review-bought">✓ Đã mua hàng</p>
                  ${review.comment
                    ? '<p class="review-text">' + esc(review.comment) + "</p>"
                    : ""}
                  ${review.reply ? replyHtml(review.reply) : ""}
                </li>
              `,
            )
            .join("") +
          "</ul>"
        : ""}
    </section>
  `;
}

// Phản hồi của cửa hàng dưới một đánh giá (dùng ở trang sản phẩm và trang quản trị).
function replyHtml(reply) {
  return /* HTML */ `
    <div class="review-reply">
      <p class="review-reply-head">
        Phản hồi của KhaiHoanShop · ${formatDateTime(reply.createdAt)}
      </p>
      <p class="review-reply-text">${esc(reply.text)}</p>
    </div>
  `;
}

// Vẽ lại phần đánh giá và dòng sao dưới tên sản phẩm (sau khi gửi đánh giá).
function refreshReviews(product) {
  document.getElementById("reviews").outerHTML = reviewsHtml(product);
  document.getElementById("detail-rating").innerHTML = detailRatingHtml(product);
}

// Tô sao đến mức đang chọn (hoặc đang rê chuột).
function paintStars(picker, value) {
  picker.querySelectorAll("[data-star]").forEach((button) => {
    button.classList.toggle("on", Number(button.dataset.star) <= value);
  });
  picker.querySelector(".star-label").textContent = value
    ? STAR_LABELS[value - 1]
    : "Chọn số sao";
}

actions["review-star"] = (button) => {
  const form = button.closest("form");
  const value = Number(button.dataset.star);

  form.elements.rating.value = value;
  form.querySelectorAll("[data-star]").forEach((star) => {
    star.setAttribute("aria-checked", String(star === button));
  });
  form.querySelector("[data-form-error]").textContent = "";
  paintStars(button.parentElement, value);
};

actions["scroll-reviews"] = () => {
  document.getElementById("reviews").scrollIntoView({ behavior: "smooth" });
};

detailRoot.addEventListener("mouseover", (event) => {
  const star = event.target.closest(".star-picker [data-star]");
  if (star) paintStars(star.parentElement, Number(star.dataset.star));
});
detailRoot.addEventListener("mouseout", (event) => {
  const picker = event.target.closest(".star-picker");
  if (picker && !picker.contains(event.relatedTarget)) {
    paintStars(picker, Number(picker.closest("form").elements.rating.value));
  }
});

formHandlers.review = (form) => {
  const product = getProduct(form.dataset.product);
  const result = addReview(
    product.id,
    Number(form.elements.rating.value),
    form.elements.comment.value,
  );

  if (!result.ok) {
    form.querySelector("[data-form-error]").textContent = result.message;
    return;
  }

  refreshReviews(product);
  toast("Cảm ơn bạn đã đánh giá sản phẩm!");
};

const categoryRoot = document.getElementById("category-page");
const priceRanges = [
  ["under-50", "Dưới 50.000₫", 0, 50000],
  ["50-100", "50.000₫ - 100.000₫", 50000, 100000],
  ["100-200", "100.000₫ - 200.000₫", 100000, 200000],
  ["over-200", "Trên 200.000₫", 200000, Infinity],
];
let categoryState = {
  category: "",
  search: "",
  brands: [],
  prices: [],
  sort: "featured",
};
function categoryProducts() {
  const s = categoryState,
    needle = simplify(s.search.trim());
  const list = products.filter(
    (p) =>
      p.category === s.category &&
      (!needle ||
        simplify(
          p.name + " " + p.brand + " " + p.sku + " " + p.shortDescription,
        ).includes(needle)) &&
      (!s.brands.length || s.brands.includes(p.brand)) &&
      (!s.prices.length ||
        priceRanges.some(
          ([id, , min, max]) =>
            s.prices.includes(id) && p.price >= min && p.price < max,
        )),
  );
  if (s.sort === "asc") list.sort((a, b) => a.price - b.price);
  if (s.sort === "desc") list.sort((a, b) => b.price - a.price);
  if (s.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "vi"));
  if (s.sort === "featured")
    list.sort((a, b) => Number(Boolean(b.isHot)) - Number(Boolean(a.isHot)));
  return list;
}
function refreshCategory() {
  const list = categoryProducts(),
    s = categoryState;
  // Dòng tóm tắt của ô chọn thương hiệu
  const brandSummary = document.getElementById("brand-select-summary");
  if (brandSummary) {
    brandSummary.textContent = !s.brands.length
      ? "Tất cả thương hiệu"
      : s.brands.length <= 2
        ? s.brands.join(", ")
        : "Đã chọn " + s.brands.length + " thương hiệu";
    brandSummary.classList.toggle("has-value", s.brands.length > 0);
    brandSummary.parentElement.querySelector(".brand-select-clear").hidden =
      !s.brands.length;
  }
  document.getElementById("category-grid").innerHTML = list.length
    ? list.map(card).join("")
    : '<p class="empty">Không có sản phẩm phù hợp. Hãy bỏ bớt bộ lọc.</p>';
  document.getElementById("category-count").innerHTML =
    "Tìm thấy <strong>" + list.length + "</strong> sản phẩm";
  document.getElementById("category-chips").innerHTML =
    s.search || s.brands.length || s.prices.length
      ? (s.search
          ? `<button type="button" class="chip" data-category-clear="search">Từ khóa: ${esc(s.search)} ✕</button>`
          : "") +
        '<button type="button" class="chip plain" data-category-clear="all">Xóa bộ lọc</button>'
      : "";
}
function renderCategory(category, search) {
  categoryState = { category, search, brands: [], prices: [], sort: "featured" };
  const label = categoryLabel(category),
    brands = [
      ...new Set(products.filter((p) => p.category === category).map((p) => p.brand)),
    ].sort();
  const checkbox = (attribute, value, text) =>
    `<label><input type="checkbox" ${attribute}="${esc(value)}" /> ${esc(text)}</label>`;
  categoryRoot.innerHTML = /* HTML */ `
    <section class="category-page">
      <div class="wrap">
        <nav
          class="category-crumbs"
          aria-label="Đường dẫn"
        >
          <a href="#">Trang chủ</a>
          <span aria-hidden="true">/</span>
          <a href="#tat-ca">Danh mục</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${esc(label)}</span>
        </nav>
        <h1
          id="category-title"
          tabindex="-1"
        >
          ${esc(label)}
        </h1>
        <div class="category-layout">
          <aside
            class="category-side"
            aria-label="Bộ lọc sản phẩm"
          >
            <div class="category-sort">
              <label for="category-sort">Sắp xếp</label>
              <select id="category-sort">
                <option value="featured">Nổi bật</option>
                <option value="asc">Giá thấp đến cao</option>
                <option value="desc">Giá cao đến thấp</option>
                <option value="name">Tên A-Z</option>
              </select>
            </div>
            <details
              class="category-filter"
              open
            >
              <summary>Nhãn hàng</summary>
              <div>
                <details class="brand-select">
                  <summary id="brand-select-summary">Tất cả thương hiệu</summary>
                  <div class="brand-select-list">
                    ${brands.map((b) => checkbox("data-category-brand", b, b)).join("")}
                    <button
                      type="button"
                      class="brand-select-clear"
                      data-category-clear="brands"
                      hidden
                    >
                      Bỏ chọn tất cả
                    </button>
                  </div>
                </details>
              </div>
            </details>
            <details
              class="category-filter"
              open
            >
              <summary>Lọc giá</summary>
              <div>
                ${priceRanges
                  .map(([id, text]) => checkbox("data-category-price", id, text))
                  .join("")}
              </div>
            </details>
          </aside>
          <div class="category-main">
            <img
              class="category-banner"
              src="${categoryBannerSrc(category)}"
              alt="Banner danh mục ${esc(label)}"
            />
            <div
              class="category-chips"
              id="category-chips"
            ></div>
            <p
              class="muted"
              id="category-count"
              aria-live="polite"
            ></p>
            <div
              class="grid category-grid"
              id="category-grid"
            ></div>
          </div>
        </div>
      </div>
    </section>
  `;
  showView("category");
  activeProduct = null;
  document.title = label + " — KhaiHoanShop";
  refreshCategory();
  window.scrollTo({ top: 0, behavior: "instant" });
}
categoryRoot.addEventListener("change", (event) => {
  const t = event.target,
    s = categoryState,
    flip = (list, value) =>
      t.checked ? [...new Set([...list, value])] : list.filter((v) => v !== value);
  if (t.id === "category-sort") s.sort = t.value;
  else if (t.dataset.categoryBrand !== undefined)
    s.brands = flip(s.brands, t.dataset.categoryBrand);
  else if (t.dataset.categoryPrice !== undefined)
    s.prices = flip(s.prices, t.dataset.categoryPrice);
  else return;
  refreshCategory();
});
categoryRoot.addEventListener("click", (event) => {
  const clear = event.target.closest("[data-category-clear]");
  if (!clear) return;
  if (clear.dataset.categoryClear === "brands") {
    categoryState.brands = [];
    categoryRoot
      .querySelectorAll("[data-category-brand]")
      .forEach((box) => (box.checked = false));
    refreshCategory();
    return;
  }
  categoryState.search = "";
  if (clear.dataset.categoryClear === "all") {
    categoryState.brands = [];
    categoryState.prices = [];
    categoryRoot
      .querySelectorAll('input[type="checkbox"]')
      .forEach((box) => (box.checked = false));
  }
  refreshCategory();
});
// Bấm ra ngoài hoặc nhấn Esc thì đóng ô chọn thương hiệu.
document.addEventListener("click", (event) => {
  document.querySelectorAll("details.brand-select[open]").forEach((select) => {
    if (!select.contains(event.target)) select.open = false;
  });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    document
      .querySelectorAll("details.brand-select[open]")
      .forEach((select) => (select.open = false));
  }
});
function route() {
  const hash = location.hash;

  if (navVersion !== dataVersion) renderNav();

  if (/^#quan-tri(\/|$)/.test(hash)) {
    renderAdminPage(hash.slice(10).split("?")[0]);
    return;
  }
  if (/^#tai-khoan(\/|$)/.test(hash)) {
    renderAccountPage(hash.slice(11).split("?")[0]);
    return;
  }
  if (/^#thanh-toan(\/|$)/.test(hash)) {
    renderCheckoutPage();
    return;
  }
  if (hash === "#yeu-thich") {
    renderFavoritesPage();
    return;
  }
  if (hash.startsWith("#danh-muc/")) {
    const [slug, query = ""] = hash.slice(10).split("?");
    let category = "";
    try {
      category = decodeURIComponent(slug);
    } catch {}
    if (categoryExists(category)) {
      renderCategory(category, new URLSearchParams(query).get("q") || "");
      return;
    }
    showHome();
    toast("Không tìm thấy danh mục. Vui lòng chọn danh mục khác.", "error");
    return;
  }
  if (hash.startsWith("#san-pham/")) {
    let id;
    try {
      id = decodeURIComponent(hash.slice(10));
    } catch {
      id = "";
    }
    const product = getProduct(id);
    if (product) {
      renderDetail(product);
      return;
    }
    showHome();
    toast("Không tìm thấy sản phẩm. Vui lòng chọn sản phẩm khác.", "error");
    return;
  }
  const wasOtherView = currentView !== "home";
  showHome();
  if (wasOtherView) {
    const target = document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }
}
document.addEventListener("click", (event) => {
  const target = event.target;
  const fav = target.closest("[data-fav]");
  if (fav) {
    toggleFavorite(fav.dataset.fav);
    return;
  }
  const add = target.closest("[data-add]");
  // Tài khoản quản trị viên không được thêm sản phẩm vào giỏ.
  if ((add || target.closest("[data-purchase]")) && isAdmin()) {
    toast(ADMIN_CANNOT_BUY, "error");
    return;
  }
  if (add) {
    const p = products.find((p) => p.id === add.dataset.add);
    if (p) {
      // So số lượng trong giỏ trước và sau khi thêm để biết còn hàng hay không.
      const key = cartKey({ productId: p.id, ...selectionFor(p, {}) });
      const quantityOf = (list) =>
        list.find((item) => cartKey(item) === key)?.quantity ?? 0;
      const next = putCartItem(cart, p, 1, {}, true);

      if (quantityOf(next) <= quantityOf(cart)) {
        toast(
          p.stock === 0
            ? "Sản phẩm đã hết hàng."
            : "Số lượng trong giỏ đã bằng số hàng còn lại trong kho.",
          "error",
        );
      } else {
        cart = next;
        save();
        toast("Đã thêm sản phẩm vào giỏ hàng");
      }
    }
  }
  const category = target.closest("[data-category]");
  if (category) {
    event.preventDefault();
    location.hash = "danh-muc/" + category.dataset.category;
  }
  const remove = target.closest("[data-remove]");
  if (remove) {
    cart = cart.filter((item) => cartKey(item) !== remove.dataset.remove);
    save();
  }
  if (target.closest("[data-login]")) {
    event.preventDefault();
    openLoginModal();
  }
  if (target.closest("[data-register]")) {
    event.preventDefault();
    openRegisterModal();
  }
  const close = target.closest("[data-close]");
  if (close) close.closest("dialog").close();
  if (target.closest("[data-cart-detail]"))
    document.getElementById("cart-dialog").close();
  if (!activeProduct) return;
  const thumb = target.closest("[data-gallery]");
  if (thumb) chooseImage(activeImages[Number(thumb.dataset.gallery)]);
  const arrow = target.closest("[data-gallery-step]");
  if (arrow)
    chooseImage(
      activeImages[
        (activeImages.indexOf(activeImage) +
          Number(arrow.dataset.galleryStep) +
          activeImages.length) %
          activeImages.length
      ],
    );
  const unit = target.closest("[data-unit]");
  if (unit) {
    activeSelection.unitId = unit.dataset.unit;
    syncDetail();
    syncQuantity(1);
    document.getElementById("purchase-message").textContent = "";
  }
  const color = target.closest("[data-color]");
  if (color) {
    activeSelection.colorId = color.dataset.color;
    chooseImage(activeProduct.colors.find((c) => c.id === color.dataset.color).image);
  }
  const step = target.closest("[data-step]");
  if (step) syncQuantity(detailQuantity() + Number(step.dataset.step));
  const purchase = target.closest("[data-purchase]");
  if (purchase && remaining() > 0) {
    const quantity = detailQuantity(),
      p = selectedProduct(activeProduct, activeSelection);
    cart = putCartItem(cart, activeProduct, quantity, activeSelection, true);
    save();
    syncQuantity(1);
    document.getElementById("purchase-message").textContent =
      `Đã thêm ${quantity} ${p.pack.toLowerCase()} vào giỏ hàng.`;
    if (purchase.dataset.purchase === "buy") goTo("#thanh-toan");
    else toast("Đã thêm sản phẩm vào giỏ hàng");
  }
});
document.addEventListener("change", (event) => {
  if (event.target.matches("[data-qty]")) {
    const item = cart.find((i) => cartKey(i) === event.target.dataset.qty);
    if (item) {
      cart = putCartItem(
        cart,
        products.find((p) => p.id === item.productId),
        Number(event.target.value),
        item,
      );
      save();
    }
  }
  if (event.target.id === "detail-quantity" && activeProduct)
    syncQuantity(detailQuantity());
});
document
  .getElementById("cart-button")
  .addEventListener("click", () => document.getElementById("cart-dialog").showModal());
// Nút "Tiến hành thanh toán" trong giỏ hàng: sang trang thanh toán để chọn địa chỉ giao hàng.
document.getElementById("place-order").addEventListener("click", () => {
  if (isAdmin()) {
    toast(ADMIN_CANNOT_BUY, "error");
    return;
  }
  if (!cartLines().length) return;
  document.getElementById("cart-dialog").close();
  goTo("#thanh-toan");
});

// ---------- Slideshow banner: 3 ảnh, tự chuyển sau 5 giây ----------
function initHeroSlider() {
  const INTERVAL = 5000;
  const slider = document.getElementById("hero-slider");
  const slides = [...slider.querySelectorAll(".slide")];
  const dots = [...slider.querySelectorAll(".slider-dots button")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = 0;
  let timer = null;
  let paused = false;

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const isActive = slideIndex === current;

      slide.classList.toggle("active", isActive);
      slide.setAttribute("aria-hidden", String(!isActive));
      slide.tabIndex = isActive ? 0 : -1;
    });
    dots.forEach((dot, dotIndex) =>
      dot.setAttribute("aria-current", String(dotIndex === current)),
    );
  }

  // Đặt lại đồng hồ 5 giây (gọi sau mỗi lần người dùng tự bấm chuyển ảnh).
  function restart() {
    clearInterval(timer);

    if (reduceMotion) {
      return;
    }

    timer = setInterval(() => {
      const homeIsVisible = !document.getElementById("main").hidden;

      if (!paused && !document.hidden && homeIsVisible) {
        show(current + 1);
      }
    }, INTERVAL);
  }

  dots.forEach((dot, dotIndex) =>
    dot.addEventListener("click", () => {
      show(dotIndex);
      restart();
    }),
  );
  slider.querySelector(".prev").addEventListener("click", () => {
    show(current - 1);
    restart();
  });
  slider.querySelector(".next").addEventListener("click", () => {
    show(current + 1);
    restart();
  });
  // Rê chuột hoặc dùng bàn phím trên slideshow thì tạm dừng.
  slider.addEventListener("mouseenter", () => (paused = true));
  slider.addEventListener("mouseleave", () => (paused = false));
  slider.addEventListener("focusin", () => (paused = true));
  slider.addEventListener("focusout", () => (paused = false));
  show(0);
  restart();
}
initHeroSlider();

window.addEventListener("hashchange", route);
renderAccountLinks();
route();
