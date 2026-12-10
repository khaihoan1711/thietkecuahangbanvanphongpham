// ============================================================
// KHO DỮ LIỆU CỦA BẢN HTML
// Sản phẩm, danh mục, tài khoản, đơn hàng và đăng nhập được lưu trong LocalStorage.
// Không có backend: mọi thứ chỉ chạy trong trình duyệt (mở thẳng file .html bằng Chrome được).
// ============================================================

const STORAGE_KEYS = {
  products: "khaihoanshop-html-products-v3",
  categories: "khaihoanshop-html-categories",
  users: "khaihoanshop-html-users-v2",
  orders: "khaihoanshop-html-orders",
  // Id người đang đăng nhập
  session: "khaihoanshop-html-session",
  cart: "khaihoanshop-html-cart",
  // Mã các sản phẩm yêu thích
  favorites: "khaihoanshop-html-favorites",
  // Đánh dấu đã gán tồn kho ban đầu cho sản phẩm đã lưu (xem bên dưới)
  stockFilled: "khaihoanshop-html-stock-filled",
  // Mã giảm giá do Admin tạo
  vouchers: "khaihoanshop-html-vouchers",
  // Đánh giá sản phẩm của khách
  reviews: "khaihoanshop-html-reviews",
  // Phiên bản bộ đánh giá mẫu đã nạp (xem phần Đánh giá sản phẩm)
  reviewSeedVersion: "khaihoanshop-html-review-seed-version",
};

// Phí giao hàng cố định cho mọi đơn. Giảm giá chỉ có khi khách nhập mã giảm giá.
const SHIPPING_FEE = 30000;
// Đơn mẫu được tạo khi mọi đơn còn tự trừ 20.000đ: giữ nguyên để số liệu cũ không đổi.
const SEED_ORDER_DISCOUNT = 20000;

// ---------- Hàm tiện ích ----------

function money(value) {
  return new Intl.NumberFormat("vi-VN").format(value) + "₫";
}

// Chống chèn mã HTML khi hiển thị dữ liệu người dùng nhập.
function esc(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

    return map[character];
  });
}

// Bỏ dấu tiếng Việt để tìm kiếm: "Bút Gel" -> "but gel"
function simplify(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
}

// "Bút lông & Bảng" -> "but-long-bang"
function slugify(text) {
  return simplify(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Tạo mã chưa trùng với danh sách `existing` bằng cách thêm hậu tố -2, -3...
function uniqueSlug(text, existing) {
  const base = slugify(text) || "muc";
  let candidate = base;
  let counter = 2;

  while (existing.includes(candidate)) {
    candidate = base + "-" + counter;
    counter += 1;
  }

  return candidate;
}

function pad(number) {
  return String(number).padStart(2, "0");
}

// "2026-11-08T09:30:00.000Z" -> "08/11/2026"
function formatDate(iso) {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return (
    pad(date.getDate()) + "/" + pad(date.getMonth() + 1) + "/" + date.getFullYear()
  );
}

// "2026-11-08T09:30:00.000Z" -> "08/11/2026 16:30"
function formatDateTime(iso) {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return formatDate(iso) + " " + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

// Email của khách bắt buộc là Gmail: ten@gmail.com (không phân biệt chữ hoa/thường).
function isValidEmail(email) {
  return /^[a-z0-9._%+-]+@gmail\.com$/i.test(String(email).trim());
}

// Chỉ kiểm tra định dạng chung, dùng cho ô đăng nhập để tài khoản cũ vẫn đăng nhập được.
function isEmailFormat(email) {
  return /^\S+@\S+\.\S+$/.test(String(email).trim());
}

// Số điện thoại Việt Nam: 10 số bắt đầu bằng 0 (hoặc +84 và 9 số).
function isValidPhone(phone) {
  return /^(0|\+84)\d{9}$/.test(String(phone).replace(/[\s.-]/g, ""));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

// Ảnh sản phẩm mẫu được nhúng sẵn trong file HTML (productImages),
// ảnh Admin tải lên là dữ liệu base64 nên dùng trực tiếp.
// movedImages: đường dẫn ảnh cũ (còn lưu trong LocalStorage) -> đường dẫn mới.
function imageSrc(path) {
  return productImages[movedImages[path] || path] || path;
}

// ---------- Địa chỉ giao hàng ----------
// Bản chép tay của src/data/provinces.ts và src/lib/address.ts.

// 34 tỉnh, thành phố của Việt Nam từ ngày 1/7/2025 (Nghị quyết 202/2025/QH15).
// Từ ngày này không còn cấp quận/huyện: địa chỉ gồm tỉnh/thành → phường/xã → số nhà, đường.
const PROVINCES = [
  "An Giang",
  "Bắc Ninh",
  "Cà Mau",
  "Cao Bằng",
  "Cần Thơ",
  "Đà Nẵng",
  "Đắk Lắk",
  "Điện Biên",
  "Đồng Nai",
  "Đồng Tháp",
  "Gia Lai",
  "Hà Nội",
  "Hà Tĩnh",
  "Hải Phòng",
  "Huế",
  "Hưng Yên",
  "Khánh Hòa",
  "Lai Châu",
  "Lạng Sơn",
  "Lào Cai",
  "Lâm Đồng",
  "Nghệ An",
  "Ninh Bình",
  "Phú Thọ",
  "Quảng Ngãi",
  "Quảng Ninh",
  "Quảng Trị",
  "Sơn La",
  "Tây Ninh",
  "Thái Nguyên",
  "Thanh Hóa",
  "TP. Hồ Chí Minh",
  "Tuyên Quang",
  "Vĩnh Long",
];

// Tên cũ hay gặp trong dữ liệu đã lưu → tên hiện nay.
const RENAMED_PROVINCES = {
  "Thừa Thiên Huế": "Huế",
  "Hồ Chí Minh": "TP. Hồ Chí Minh",
  "Thành phố Hồ Chí Minh": "TP. Hồ Chí Minh",
  "TP Hồ Chí Minh": "TP. Hồ Chí Minh",
  "TP.HCM": "TP. Hồ Chí Minh",
};

function normalizeProvince(name) {
  const trimmed = String(name || "").trim();

  return RENAMED_PROVINCES[trimmed] || trimmed;
}

function isProvince(name) {
  return PROVINCES.includes(name);
}

// Mỗi tài khoản lưu tối đa 3 địa chỉ giao hàng, địa chỉ đầu tiên là mặc định.
const MAX_ADDRESSES = 3;

// "12 Lê Lợi, Phường Thuận Hóa, Huế" (quận/huyện chỉ có ở dữ liệu cũ).
function formatAddress(address) {
  return [address.address, address.ward, address.district, address.province]
    .filter(Boolean)
    .join(", ");
}

// Phần địa chỉ lưu vào đơn hàng (không gồm mã, người nhận).
function toShipping(address) {
  return { province: address.province, ward: address.ward, address: address.address };
}

// Kiểm tra các ô của một địa chỉ có người nhận. Trả về { tên ô: thông báo lỗi }.
function validateAddressValues(values) {
  const errors = {};

  if (!String(values.fullName || "").trim())
    errors.fullName = "Vui lòng nhập họ tên người nhận";
  if (!String(values.phone || "").trim()) errors.phone = "Vui lòng nhập số điện thoại";
  else if (!isValidPhone(values.phone))
    errors.phone = "Số điện thoại không hợp lệ (ví dụ: 0901234567)";
  if (!isProvince(values.province)) errors.province = "Vui lòng chọn tỉnh / thành phố";
  if (!String(values.ward || "").trim()) errors.ward = "Vui lòng nhập phường / xã";
  if (!String(values.address || "").trim())
    errors.address = "Vui lòng nhập số nhà, tên đường";

  return errors;
}

// ---------- Dữ liệu mẫu ----------

const seedCategories = [
  {
    id: "but",
    label: "Bút viết",
    short: "Bút bi, bút gel, bút chì, highlight",
    icon: "✎",
  },
  { id: "vo-so", label: "Vở & Sổ", short: "Vở học sinh, sổ tay, sổ lò xo", icon: "▤" },
  {
    id: "giay",
    label: "Giấy văn phòng",
    short: "Giấy in, giấy note, giấy màu",
    icon: "▱",
  },
  { id: "dung-cu", label: "Dụng cụ", short: "Kéo, thước, dập ghim, compa", icon: "⌁" },
  { id: "hoa-pham", label: "Họa phẩm", short: "Màu vẽ, cọ, sáp màu", icon: "◉" },
  { id: "balo", label: "Balo & Hộp bút", short: "Balo, túi bút, phụ kiện", icon: "▣" },
];

// Tài khoản mẫu (chỉ mô phỏng):
//   Admin   : khaihoanhuetran@gmail.com (mật khẩu đặt ở bên dưới)
//   User    : nguyenvana@gmail.com      / User@123
//   Bị khóa : phamvand@gmail.com        / User@123
const seedUsers = [
  {
    id: "u-admin",
    fullName: "Quản trị viên",
    email: "khaihoanhuetran@gmail.com",
    phone: "0365392002",
    password: "Hoan1711@",
    role: "admin",
    isLocked: false,
    createdAt: "2026-05-01T08:00:00.000Z",
  },
  {
    id: "u-nguyenvana",
    fullName: "Nguyễn Văn A",
    email: "nguyenvana@gmail.com",
    phone: "0901234567",
    password: "User@123",
    role: "user",
    isLocked: false,
    createdAt: "2026-05-20T09:15:00.000Z",
    addresses: [
      {
        id: "dc-1",
        fullName: "Nguyễn Văn A",
        phone: "0901234567",
        province: "Huế",
        ward: "Phường Thuận Hóa",
        address: "12 Lê Lợi",
      },
      {
        id: "dc-2",
        fullName: "Nguyễn Văn A",
        phone: "0901234567",
        province: "Đà Nẵng",
        ward: "Phường Hải Châu",
        address: "20 Bạch Đằng",
      },
    ],
  },
  {
    id: "u-tranthib",
    fullName: "Trần Thị B",
    email: "tranthib@gmail.com",
    phone: "0912345678",
    password: "User@123",
    role: "user",
    isLocked: false,
    createdAt: "2026-06-02T10:30:00.000Z",
    addresses: [
      {
        id: "dc-1",
        fullName: "Trần Thị B",
        phone: "0912345678",
        province: "Đà Nẵng",
        ward: "Phường Hải Châu",
        address: "45 Trần Phú",
      },
    ],
  },
  {
    id: "u-lethic",
    fullName: "Lê Thị C",
    email: "lethic@gmail.com",
    phone: "0987654321",
    password: "User@123",
    role: "user",
    isLocked: false,
    createdAt: "2026-07-18T14:00:00.000Z",
    addresses: [
      {
        id: "dc-1",
        fullName: "Lê Thị C",
        phone: "0987654321",
        province: "Hà Nội",
        ward: "Phường Cầu Giấy",
        address: "8 Xuân Thủy",
      },
    ],
  },
  {
    id: "u-phamvand",
    fullName: "Phạm Văn D",
    email: "phamvand@gmail.com",
    phone: "0935551122",
    password: "User@123",
    role: "user",
    isLocked: true,
    createdAt: "2026-09-05T16:45:00.000Z",
  },
];

// Tạo một đơn hàng mẫu: lines là danh sách [mã sản phẩm, số lượng].
function seedOrder(id, userId, createdAt, status, lines) {
  const user = seedUsers.find((item) => item.id === userId);
  const items = lines.map(([productId, quantity]) => {
    const product = seedProducts.find((item) => item.id === productId);

    return {
      productId: product.id,
      name: product.name,
      image: product.image,
      pack: product.pack,
      price: product.price,
      quantity,
      stockUnits: 1,
    };
  });
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return {
    id,
    userId,
    customer: { fullName: user.fullName, phone: user.phone, email: user.email },
    shipping: toShipping(user.addresses[0]),
    note: "",
    payment: "cod",
    items,
    subtotal,
    shippingFee: SHIPPING_FEE,
    discount: SEED_ORDER_DISCOUNT,
    total: subtotal + SHIPPING_FEE - SEED_ORDER_DISCOUNT,
    status,
    createdAt,
  };
}

// Đơn hàng mẫu từ tháng 6 đến tháng 11/2026 để Dashboard có dữ liệu.
const seedOrders = [
  seedOrder("DH-1001", "u-nguyenvana", "2026-06-12T09:00:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 10],
    ["but-bi-tl-027", 20],
  ]),
  seedOrder("DH-1002", "u-tranthib", "2026-06-28T13:20:00.000Z", "delivered", [
    ["giay-in-double-a-a4-70gsm", 3],
    ["bam-kim-mini-so-10-thien-long", 2],
  ]),
  seedOrder("DH-1003", "u-nguyenvana", "2026-07-15T10:10:00.000Z", "delivered", [
    ["balo-thien-long-lite-bp-038", 1],
    ["hop-but-diem-10-tp-pca016", 1],
  ]),
  seedOrder("DH-1004", "u-lethic", "2026-08-03T15:40:00.000Z", "delivered", [
    ["mau-nuoc-pentel-12-mau", 2],
    ["sap-24-mau-colokit-cr-c09", 2],
    ["tui-2-co-ve-colokit-brw-c01", 1],
  ]),
  seedOrder("DH-1005", "u-tranthib", "2026-08-21T08:30:00.000Z", "delivered", [
    ["so-lo-xo-thien-long-a5-120-trang", 3],
    ["giay-ghi-chu-neon-thien-long", 5],
  ]),
  seedOrder("DH-1006", "u-nguyenvana", "2026-09-09T11:00:00.000Z", "delivered", [
    ["giay-in-double-a-a4-80gsm", 5],
    ["keo-van-phong-thien-long-sc-021", 2],
  ]),
  seedOrder("DH-1007", "u-lethic", "2026-09-26T17:25:00.000Z", "cancelled", [
    ["dao-roc-giay-flexoffice-fo-kn03b", 1],
  ]),
  seedOrder("DH-1008", "u-tranthib", "2026-10-11T09:45:00.000Z", "delivered", [
    ["but-bi-bizner-biz-01", 1],
    ["so-lo-xo-klong-b5-120-trang", 4],
  ]),
  seedOrder("DH-1009", "u-nguyenvana", "2026-10-30T14:15:00.000Z", "shipping", [
    ["tap-thien-long-buddies-travel-200-trang-nb-153", 12],
    ["thuoc-ke-nhua-thien-long-sr-02-20cm", 6],
  ]),
  seedOrder("DH-1010", "u-lethic", "2026-11-04T10:00:00.000Z", "confirmed", [
    ["giay-phan-trang-thien-long-sn-011", 4],
    ["bang-keo-duc-opp-flexoffice-fo-bkd06", 3],
  ]),
  seedOrder("DH-1011", "u-nguyenvana", "2026-11-07T08:20:00.000Z", "pending", [
    ["but-gel-gel-012", 10],
    ["bo-compa-chi-kim-deli", 1],
  ]),
  seedOrder("DH-1012", "u-tranthib", "2026-11-07T16:05:00.000Z", "pending", [
    ["hop-but-diem-10-tp-pca016", 2],
  ]),
  // Thêm sau: đơn đã giao từ 28/09/2026 đến nay (biểu đồ doanh thu tính từ ngày này).
  seedOrder("DH-2001", "u-nguyenvana", "2026-09-28T02:30:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 10],
    ["but-bi-tl-027", 10],
  ]),
  seedOrder("DH-2002", "u-tranthib", "2026-09-30T08:10:00.000Z", "delivered", [
    ["giay-in-double-a-a4-80gsm", 2],
    ["bam-kim-mini-so-10-thien-long", 1],
  ]),
  seedOrder("DH-2003", "u-lethic", "2026-10-05T03:20:00.000Z", "delivered", [
    ["balo-thien-long-charmie-bp-039", 1],
    ["hop-but-diem-10-tp-pca016", 1],
  ]),
  seedOrder("DH-2004", "u-nguyenvana", "2026-10-19T12:45:00.000Z", "delivered", [
    ["may-tinh-van-phong-thien-long-flexio-cal-009", 1],
    ["but-gel-thien-long-gel-070", 5],
  ]),
  seedOrder("DH-2005", "u-tranthib", "2026-10-26T01:15:00.000Z", "delivered", [
    ["mau-gouache-tuyp-12ml-colokit", 1],
    ["but-long-mau-fiber-brush-colokit-classic", 2],
  ]),
  seedOrder("DH-2006", "u-lethic", "2026-11-03T07:00:00.000Z", "delivered", [
    ["balo-chong-gu-clever-hippo-fancy", 1],
  ]),
  seedOrder("DH-2007", "u-nguyenvana", "2026-11-10T04:30:00.000Z", "delivered", [
    ["giay-a4-80gsm-ik-copy", 3],
    ["kep-buom-flexoffice-25mm-fo-dc03", 2],
  ]),
  seedOrder("DH-2008", "u-tranthib", "2026-11-16T09:40:00.000Z", "delivered", [
    ["tap-thien-long-kindays-96-trang-nb-130", 20],
  ]),
  seedOrder("DH-2009", "u-lethic", "2026-11-21T02:05:00.000Z", "delivered", [
    ["so-cong-binder-campus-a5", 2],
    ["but-xoa-cp-02", 3],
  ]),
  // Thêm sau: khách mua lại các sản phẩm bán chạy (để có nhiều đánh giá hơn).
  seedOrder("DH-2010", "u-lethic", "2026-10-08T02:15:00.000Z", "delivered", [
    ["tap-thien-long-kindays-96-trang-nb-130", 5],
    ["but-bi-tl-027", 10],
    ["but-gel-thien-long-gel-070", 3],
  ]),
  seedOrder("DH-2011", "u-nguyenvana", "2026-10-14T06:40:00.000Z", "delivered", [
    ["tap-thien-long-kindays-96-trang-nb-130", 10],
    ["so-lo-xo-klong-b5-120-trang", 2],
  ]),
  seedOrder("DH-2012", "u-tranthib", "2026-10-22T03:30:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 10],
    ["but-bi-tl-027", 5],
    ["but-xoa-cp-02", 2],
  ]),
  seedOrder("DH-2013", "u-lethic", "2026-11-12T08:05:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 5],
    ["so-lo-xo-klong-b5-120-trang", 1],
    ["giay-in-double-a-a4-80gsm", 1],
  ]),
  seedOrder("DH-2014", "u-tranthib", "2026-11-25T01:50:00.000Z", "delivered", [
    ["but-gel-thien-long-gel-070", 4],
    ["giay-a4-80gsm-ik-copy", 2],
  ]),
];

// Trạng thái đơn hàng, dùng chung cho trang tài khoản và trang quản trị.
const ORDER_STATUSES = [
  { value: "pending", label: "Chờ xác nhận" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "shipping", label: "Đang giao hàng" },
  { value: "delivered", label: "Đã giao hàng" },
  { value: "cancelled", label: "Đã hủy" },
];

// Các bước theo dõi đơn hàng (không gồm "Đã hủy").
const TRACKING_STEPS = ["pending", "confirmed", "shipping", "delivered"];

function statusLabel(status) {
  const found = ORDER_STATUSES.find((item) => item.value === status);

  return found ? found.label : status;
}

// Đơn đã giao hoặc đã hủy thì không đổi trạng thái được nữa.
function isFinalStatus(status) {
  return status === "delivered" || status === "cancelled";
}

// ---------- Trạng thái và lưu trữ ----------

// Đọc một danh sách từ LocalStorage. Chưa có hoặc bị hỏng thì dùng dữ liệu mẫu.
function loadList(key, seed) {
  try {
    const raw = localStorage.getItem(key);

    if (raw) {
      const saved = JSON.parse(raw);

      if (Array.isArray(saved)) {
        return saved;
      }
    }
  } catch {
    // Dữ liệu hỏng thì dùng dữ liệu mẫu bên dưới.
  }

  return clone(seed);
}

function saveList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));

    return true;
  } catch {
    return false;
  }
}

let products = loadList(STORAGE_KEYS.products, seedProducts);

// Chạy một lần trên mỗi trình duyệt: sản phẩm đã lưu từ trước khi có số lượng tồn kho
// nhận số tồn kho ban đầu, để khách mua hàng thì tồn kho giảm. Sau lần này,
// Admin vẫn có thể để trống số lượng (không giới hạn) mà không bị đặt lại.
try {
  if (!localStorage.getItem(STORAGE_KEYS.stockFilled)) {
    products = products.map((product) => {
      const seed = seedProducts.find((item) => item.id === product.id);

      return product.stock === undefined && seed && seed.stock !== undefined
        ? { ...product, stock: seed.stock }
        : product;
    });
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    localStorage.setItem(STORAGE_KEYS.stockFilled, "1");
  }
} catch {
  // Trình duyệt chặn LocalStorage: dùng dữ liệu đang có.
}

// Sản phẩm mẫu đã lưu từ trước khi có lựa chọn màu thì nhận danh sách màu mới.
// Admin không sửa màu trong form, nên thêm mỗi lần đọc dữ liệu vẫn an toàn.
products = products.map((product) => {
  const seed = seedProducts.find((item) => item.id === product.id);

  return !product.colors && seed && seed.colors
    ? { ...product, colors: clone(seed.colors) }
    : product;
});
let categories = loadList(STORAGE_KEYS.categories, seedCategories);
let users = loadList(STORAGE_KEYS.users, seedUsers);

// Dữ liệu đã lưu từ trước chỉ có một địa chỉ (`address`): chuyển sang sổ địa chỉ.
users = users.map((user) => {
  if (user.addresses || !user.address) {
    return user;
  }

  const { address: legacy, ...rest } = user;

  return {
    ...rest,
    addresses: [
      {
        id: "dc-1",
        fullName: user.fullName,
        phone: user.phone,
        province: normalizeProvince(legacy.province),
        district: legacy.district,
        ward: legacy.ward,
        address: legacy.address,
      },
    ],
  };
});
let orders = loadList(STORAGE_KEYS.orders, seedOrders);

// Trình duyệt đã lưu đơn hàng từ trước vẫn nhận thêm các đơn mẫu mới (theo mã đơn).
// Không đơn nào bị xóa hay sửa, nên đơn thật của khách được giữ nguyên.
orders = orders.concat(
  seedOrders.filter((seed) => !orders.some((order) => order.id === seed.id)).map(clone),
);

// Tăng lên mỗi khi dữ liệu thay đổi, để trang bán hàng biết cần vẽ lại.
let dataVersion = 0;

// Lưu một danh sách và đánh dấu dữ liệu đã đổi.
function commit(key, list) {
  dataVersion += 1;

  if (!saveList(key, list)) {
    toast("Không lưu được dữ liệu (bộ nhớ trình duyệt đầy hoặc bị chặn).", "error");
  }
}

// ---------- Sản phẩm và danh mục ----------

function getProduct(id) {
  return products.find((product) => product.id === id);
}

function getCategory(id) {
  return categories.find((category) => category.id === id);
}

function categoryExists(id) {
  return Boolean(getCategory(id));
}

// Tên danh mục để hiển thị. Danh mục đã bị xóa thì hiện chính mã đó.
function categoryLabel(id) {
  const category = getCategory(id);

  return category ? category.label : id;
}

// Thêm mới hoặc cập nhật (nếu mã sản phẩm đã có).
function saveProduct(product) {
  const exists = products.some((item) => item.id === product.id);

  products = exists
    ? products.map((item) => (item.id === product.id ? product : item))
    : [product, ...products];
  commit(STORAGE_KEYS.products, products);
}

function deleteProduct(id) {
  products = products.filter((product) => product.id !== id);
  commit(STORAGE_KEYS.products, products);
}

// Cộng hoặc trừ tồn kho (delta âm là trừ). Sản phẩm không theo dõi tồn kho thì bỏ qua.
function adjustStock(productId, delta) {
  products = products.map((product) => {
    if (product.id !== productId || product.stock === undefined) {
      return product;
    }

    return { ...product, stock: Math.max(0, product.stock + delta) };
  });
  commit(STORAGE_KEYS.products, products);
}

function saveCategory(category) {
  const exists = categories.some((item) => item.id === category.id);

  categories = exists
    ? categories.map((item) => (item.id === category.id ? category : item))
    : [...categories, category];
  commit(STORAGE_KEYS.categories, categories);
}

// Không cho xóa danh mục còn sản phẩm.
function deleteCategory(id) {
  const count = products.filter((product) => product.category === id).length;

  if (count > 0) {
    return {
      ok: false,
      message:
        "Danh mục còn " + count + " sản phẩm. Hãy chuyển hoặc xóa sản phẩm trước.",
    };
  }

  categories = categories.filter((category) => category.id !== id);
  commit(STORAGE_KEYS.categories, categories);

  return { ok: true };
}

// ---------- Đăng nhập, đăng ký, tài khoản ----------

function readSession() {
  try {
    return (
      localStorage.getItem(STORAGE_KEYS.session) ||
      sessionStorage.getItem(STORAGE_KEYS.session)
    );
  } catch {
    return null;
  }
}

let sessionUserId = readSession();

// Người đang đăng nhập (null nếu chưa đăng nhập hoặc tài khoản bị khóa).
function currentUser() {
  const user = users.find((item) => item.id === sessionUserId);

  return user && !user.isLocked ? user : null;
}

function isAdmin() {
  const user = currentUser();

  return Boolean(user) && user.role === "admin";
}

// Thông báo khi tài khoản quản trị viên cố mua hàng.
const ADMIN_CANNOT_BUY =
  "Tài khoản quản trị viên không thể mua hàng. Vui lòng dùng tài khoản khách hàng.";

// "Ghi nhớ đăng nhập" lưu ở localStorage, nếu không thì chỉ lưu đến khi đóng tab.
function startSession(userId, remember) {
  try {
    localStorage.removeItem(STORAGE_KEYS.session);
    sessionStorage.removeItem(STORAGE_KEYS.session);
    (remember ? localStorage : sessionStorage).setItem(STORAGE_KEYS.session, userId);
  } catch {
    // Không lưu được thì đăng nhập chỉ có hiệu lực đến khi tải lại trang.
  }

  sessionUserId = userId;
}

function logoutUser() {
  try {
    localStorage.removeItem(STORAGE_KEYS.session);
    sessionStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    // Không có gì để xóa.
  }

  sessionUserId = null;
}

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

function registerUser(input) {
  const email = normalizeEmail(input.email);

  if (users.some((user) => user.email === email)) {
    return { ok: false, message: "Email này đã được đăng ký." };
  }

  const user = {
    id: "u-" + Date.now().toString(36),
    fullName: input.fullName.trim(),
    email,
    phone: input.phone.trim(),
    password: input.password,
    role: "user",
    isLocked: false,
    createdAt: new Date().toISOString(),
  };

  users = [...users, user];
  commit(STORAGE_KEYS.users, users);
  // Đăng ký xong thì đăng nhập luôn.
  startSession(user.id, true);

  return { ok: true };
}

function loginUser(email, password, remember) {
  const user = users.find((item) => item.email === normalizeEmail(email));

  if (!user || user.password !== password) {
    return { ok: false, message: "Email hoặc mật khẩu không đúng." };
  }

  if (user.isLocked) {
    return {
      ok: false,
      message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ cửa hàng.",
    };
  }

  startSession(user.id, remember);

  return { ok: true };
}

// Cập nhật một phần thông tin của người đang đăng nhập.
function patchCurrentUser(patch) {
  const current = currentUser();

  if (!current) {
    return;
  }

  users = users.map((user) => (user.id === current.id ? { ...user, ...patch } : user));
  commit(STORAGE_KEYS.users, users);
}

function updateProfile(input) {
  const current = currentUser();

  if (!current) {
    return { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
  }

  const email = normalizeEmail(input.email);

  if (users.some((user) => user.id !== current.id && user.email === email)) {
    return { ok: false, message: "Email này đã được dùng bởi tài khoản khác." };
  }

  patchCurrentUser({
    fullName: input.fullName.trim(),
    email,
    phone: input.phone.trim(),
  });

  return { ok: true };
}

// Sổ địa chỉ (tối đa 3): thêm mới khi không có `id`, sửa khi có `id`.
function saveAddress(values, id) {
  const user = currentUser();

  if (!user) {
    return { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
  }

  const list = user.addresses || [];

  if (!id && list.length >= MAX_ADDRESSES) {
    return {
      ok: false,
      message:
        "Mỗi tài khoản chỉ lưu được " +
        MAX_ADDRESSES +
        " địa chỉ. Hãy sửa hoặc xóa bớt.",
    };
  }

  const address = {
    id: id || "dc-" + Date.now().toString(36),
    fullName: values.fullName.trim(),
    phone: values.phone.trim(),
    province: values.province,
    ward: values.ward.trim(),
    address: values.address.trim(),
  };

  patchCurrentUser({
    addresses: id
      ? list.map((item) => (item.id === id ? address : item))
      : [...list, address],
  });

  return { ok: true };
}

function deleteAddress(id) {
  const user = currentUser();

  if (user) {
    patchCurrentUser({
      addresses: (user.addresses || []).filter((item) => item.id !== id),
    });
  }
}

// Đưa địa chỉ lên đầu danh sách, trở thành địa chỉ mặc định.
function setDefaultAddress(id) {
  const user = currentUser();
  const list = (user && user.addresses) || [];
  const chosen = list.find((item) => item.id === id);

  if (chosen) {
    patchCurrentUser({ addresses: [chosen, ...list.filter((item) => item.id !== id)] });
  }
}

function changePassword(currentPassword, newPassword) {
  const current = currentUser();

  if (!current) {
    return { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
  }

  if (current.password !== currentPassword) {
    return { ok: false, message: "Mật khẩu hiện tại không đúng." };
  }

  patchCurrentUser({ password: newPassword });

  return { ok: true };
}

function setUserLocked(userId, locked) {
  const current = currentUser();

  if (locked && current && current.id === userId) {
    return { ok: false, message: "Bạn không thể khóa chính tài khoản của mình." };
  }

  users = users.map((user) =>
    user.id === userId ? { ...user, isLocked: locked } : user,
  );
  commit(STORAGE_KEYS.users, users);

  return { ok: true };
}

function setUserRole(userId, role) {
  const current = currentUser();

  if (current && current.id === userId) {
    return { ok: false, message: "Bạn không thể đổi quyền của chính mình." };
  }

  users = users.map((user) => (user.id === userId ? { ...user, role } : user));
  commit(STORAGE_KEYS.users, users);

  return { ok: true };
}

// ---------- Đơn hàng ----------

// Mã đơn hàng mới, ví dụ "DHMIDC3K8A7F".
// Không có máy chủ nên mỗi trình duyệt tự tạo mã: dùng thời điểm đặt (mili giây, hệ 36)
// cộng 2 ký tự ngẫu nhiên để mã của các khách không trùng nhau. Chỉ gồm chữ in hoa
// và số để ngân hàng nào cũng giữ nguyên khi dùng làm nội dung chuyển khoản.
function newOrderId(existing) {
  let id = "";

  do {
    const time = Date.now().toString(36).toUpperCase();
    const random = Math.floor(Math.random() * 36 * 36)
      .toString(36)
      .toUpperCase()
      .padStart(2, "0");

    id = "DH" + time + random;
  } while (existing.some((order) => order.id === id));

  return id;
}

// Tạo đơn hàng mới (trạng thái "Chờ xác nhận") và trừ tồn kho.
function placeOrder(input) {
  const order = {
    ...input,
    id: newOrderId(orders),
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  orders = [order, ...orders];
  commit(STORAGE_KEYS.orders, orders);

  for (const item of order.items) {
    adjustStock(item.productId, -(item.quantity * item.stockUnits));
  }

  return order;
}

// Đổi trạng thái. Hủy đơn thì trả hàng về kho.
function updateOrderStatus(orderId, status) {
  const order = orders.find((item) => item.id === orderId);

  if (!order) {
    return { ok: false, message: "Không tìm thấy đơn hàng." };
  }

  if (isFinalStatus(order.status)) {
    return {
      ok: false,
      message: "Đơn hàng đã giao hoặc đã hủy nên không thể đổi trạng thái.",
    };
  }

  if (status === "cancelled") {
    for (const item of order.items) {
      adjustStock(item.productId, item.quantity * item.stockUnits);
    }
  }

  orders = orders.map((item) => (item.id === orderId ? { ...item, status } : item));
  commit(STORAGE_KEYS.orders, orders);

  return { ok: true };
}

// Đơn của người dùng gồm đơn gắn với tài khoản và đơn đặt bằng cùng email lúc chưa đăng nhập.
function getUserOrders(user) {
  return orders
    .filter((order) => order.userId === user.id || order.customer.email === user.email)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------- Thống kê cho Dashboard ----------
// Bản chép tay của src/lib/stats.ts. Mọi số liệu bán hàng dùng CHUNG một cách tính:
// - Doanh thu = tổng tiền các đơn ĐÃ GIAO (tiền hàng + phí giao − giảm giá).
// - Đơn chờ xác nhận / đã xác nhận / đang giao: tiền "đang chờ thu", chưa là doanh thu.
// - Đơn đã hủy: không tính (hàng đã được hoàn lại kho).
// - Mặc định chỉ tính đơn đặt từ ngày REVENUE_START (giống biểu đồ doanh thu).

// Ngày bắt đầu tính doanh thu (giờ Việt Nam). `null` nghĩa là toàn bộ thời gian.
const REVENUE_START = new Date("2026-09-28T00:00:00+07:00");

// Đơn có ngày đặt nằm trong [start, end). `null` nghĩa là không giới hạn đầu đó.
function inPeriod(order, start, end) {
  const date = new Date(order.createdAt);

  return (!start || date >= start) && (!end || date < end);
}

// Đơn chưa giao xong (chờ xác nhận, đã xác nhận, đang giao): tiền còn chờ thu.
function isPendingOrder(order) {
  return order.status !== "delivered" && order.status !== "cancelled";
}

// Các đơn đã giao trong giai đoạn.
function getRevenueOrders(start = REVENUE_START, end = null) {
  return orders.filter(
    (order) => order.status === "delivered" && inPeriod(order, start, end),
  );
}

// Các đơn đang chờ thu tiền trong giai đoạn, đơn chờ lâu nhất đứng đầu.
function getPendingOrders(start = REVENUE_START, end = null) {
  return orders
    .filter((order) => isPendingOrder(order) && inPeriod(order, start, end))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function getTotalRevenue(start = REVENUE_START) {
  return getRevenueOrders(start).reduce((sum, order) => sum + order.total, 0);
}

// Doanh thu = tiền hàng + phí giao − giảm giá (đơn đã giao); kèm tiền đang chờ thu.
function getSalesSummary(start = REVENUE_START, end = null) {
  const delivered = getRevenueOrders(start, end);
  const pending = getPendingOrders(start, end);
  const sum = (list, pick) => list.reduce((total, order) => total + pick(order), 0);

  return {
    deliveredCount: delivered.length,
    itemsTotal: sum(delivered, (order) => order.subtotal),
    shippingTotal: sum(delivered, (order) => order.shippingFee),
    discountTotal: sum(delivered, (order) => order.discount),
    revenue: sum(delivered, (order) => order.total),
    pendingCount: pending.length,
    pendingRevenue: sum(pending, (order) => order.total),
  };
}

function monthKey(date) {
  return date.getFullYear() + "-" + pad(date.getMonth() + 1);
}

// Doanh thu từng tháng, từ tháng của REVENUE_START đến tháng hiện tại (tháng cũ nhất đứng đầu).
function getMonthlyRevenue() {
  const now = new Date();
  const result = [];
  const date = new Date(REVENUE_START.getFullYear(), REVENUE_START.getMonth(), 1);

  while (date <= now) {
    result.push({
      label: "T" + (date.getMonth() + 1) + "/" + String(date.getFullYear()).slice(-2),
      key: monthKey(date),
      revenue: 0,
    });
    date.setMonth(date.getMonth() + 1);
  }

  for (const order of getRevenueOrders(REVENUE_START)) {
    const entry = result.find(
      (item) => item.key === monthKey(new Date(order.createdAt)),
    );

    if (entry) {
      entry.revenue += order.total;
    }
  }

  return result;
}

// ---------- Giai đoạn tự chọn (trang Thống kê) ----------

// Giai đoạn là { from, to }, mỗi ngày dạng "2026-09-28" (đúng định dạng của ô
// <input type="date">). Để trống = không giới hạn.

// Ngày (theo giờ máy) dạng "2026-09-28".
function dayKey(date) {
  return `${monthKey(date)}-${pad(date.getDate())}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// Câu báo lỗi nếu giai đoạn chọn sai, hoặc "" nếu hợp lệ.
function getPeriodError({ from, to }) {
  return from && to && from > to
    ? "Ngày bắt đầu phải trước hoặc trùng ngày kết thúc."
    : "";
}

// Đổi giai đoạn thành hai mốc thời gian [start, end): tính trọn cả ngày kết thúc.
function getPeriodBounds({ from, to }) {
  return {
    start: from ? new Date(`${from}T00:00:00`) : null,
    end: to ? addDays(new Date(`${to}T00:00:00`), 1) : null,
  };
}

// "từ 28/09/2026 đến 10/12/2026" (ô chọn ngày của trình duyệt có thể hiện kiểu tháng/ngày).
function getPeriodText({ from, to }) {
  const text = (key) => key.split("-").reverse().join("/");

  return (
    (from ? "từ " + text(from) : "từ đơn đầu tiên") + " đến " + (to ? text(to) : "nay")
  );
}

// Các giai đoạn chọn nhanh.
function getPeriodPresets(now = new Date()) {
  const today = dayKey(now);
  const year = now.getFullYear();
  const month = now.getMonth();
  const first = orders.reduce((min, order) => {
    const key = dayKey(new Date(order.createdAt));

    return key < min ? key : min;
  }, dayKey(REVENUE_START));

  return [
    { label: "Hôm nay", from: today, to: today },
    { label: "7 ngày qua", from: dayKey(addDays(now, -6)), to: today },
    { label: "Tháng này", from: dayKey(new Date(year, month, 1)), to: today },
    {
      label: "Tháng trước",
      from: dayKey(new Date(year, month - 1, 1)),
      to: dayKey(new Date(year, month, 0)),
    },
    { label: "Từ 28/09/2026", from: dayKey(REVENUE_START), to: today },
    { label: "Toàn bộ", from: first, to: today },
  ];
}

// ---------- Doanh thu theo tháng / theo ngày, tách "đã thu" và "đang chờ thu" ----------

function makeBucket(date, unit) {
  const [year, month, day] = dayKey(date).split("-");

  return {
    key: unit === "month" ? monthKey(date) : dayKey(date),
    label: unit === "month" ? `T${Number(month)}/${year.slice(-2)}` : `${day}/${month}`,
    title: unit === "month" ? `Tháng ${month}/${year}` : `${day}/${month}/${year}`,
    paidCount: 0,
    paid: 0,
    pendingCount: 0,
    pending: 0,
  };
}

// Mỗi tháng (hoặc mỗi ngày) trong giai đoạn là một mục, cũ nhất đứng đầu, tính theo ngày đặt.
// Chỉ lấy từ ngày có đơn đầu tiên của cửa hàng đến hôm nay để không có cột trống vô nghĩa.
function getRevenueSeries(unit, start, end, now = new Date()) {
  if (orders.length === 0) {
    return [];
  }

  const times = orders.map((order) => new Date(order.createdAt).getTime());
  const firstDay = startOfDay(new Date(Math.min(...times)));
  const lastDay = startOfDay(new Date(Math.max(now.getTime(), ...times)));
  const from = start && start > firstDay ? start : firstDay;
  const until = end && addDays(end, -1) < lastDay ? addDays(end, -1) : lastDay;
  const buckets = new Map();
  let date = unit === "month" ? new Date(from.getFullYear(), from.getMonth(), 1) : from;

  while (from <= until && date <= until) {
    const bucket = makeBucket(date, unit);

    buckets.set(bucket.key, bucket);
    date =
      unit === "month"
        ? new Date(date.getFullYear(), date.getMonth() + 1, 1)
        : addDays(date, 1);
  }

  for (const order of orders) {
    const created = new Date(order.createdAt);
    const bucket = buckets.get(unit === "month" ? monthKey(created) : dayKey(created));

    if (!bucket || order.status === "cancelled" || !inPeriod(order, start, end)) {
      continue;
    }

    if (isPendingOrder(order)) {
      bucket.pendingCount += 1;
      bucket.pending += order.total;
    } else {
      bucket.paidCount += 1;
      bucket.paid += order.total;
    }
  }

  return [...buckets.values()];
}

// ---------- Thống kê theo sản phẩm ----------

// Doanh số từng sản phẩm, bán nhiều nhất (theo đơn đã giao) đứng đầu.
// sold: số sản phẩm trong đơn đã giao (hộp 10 cây được tính là 10);
// pending: số sản phẩm trong đơn chưa giao xong; revenue: tiền hàng trong đơn đã giao.
function getProductSales(start = REVENUE_START, end = null) {
  const byProduct = new Map();

  for (const order of orders) {
    if (order.status === "cancelled" || !inPeriod(order, start, end)) {
      continue;
    }

    const delivered = order.status === "delivered";
    const counted = new Set();

    for (const item of order.items) {
      const entry = byProduct.get(item.productId) || {
        productId: item.productId,
        name: item.name,
        image: item.image,
        sold: 0,
        pending: 0,
        orderCount: 0,
        revenue: 0,
      };
      const units = item.quantity * item.stockUnits;

      if (delivered) {
        entry.sold += units;
        entry.revenue += item.price * item.quantity;

        if (!counted.has(item.productId)) {
          entry.orderCount += 1;
          counted.add(item.productId);
        }
      } else {
        entry.pending += units;
      }

      byProduct.set(item.productId, entry);
    }
  }

  return [...byProduct.values()].sort(
    (a, b) => b.sold - a.sold || b.revenue - a.revenue || b.pending - a.pending,
  );
}

// ---------- Mã giảm giá (bản chép tay của src/lib/vouchers.ts) ----------

// Mã đặc biệt: giảm 30% cho đơn hàng đầu tiên của mỗi tài khoản (Admin không xóa được).
const FIRST_ORDER_CODE = "CHUSHOPDEPTRAI";
const FIRST_ORDER_PERCENT = 30;

// Mã do Admin tạo giảm một số tiền trong khoảng này.
const VOUCHER_MIN = 20000;
const VOUCHER_MAX = 30000;

const seedVouchers = [
  { code: "KHAIHOAN20", amount: 20000, createdAt: "2026-11-01T08:00:00.000Z" },
  { code: "KHAIHOAN30", amount: 30000, createdAt: "2026-11-01T08:00:00.000Z" },
];

let vouchers = loadList(STORAGE_KEYS.vouchers, seedVouchers);

// Khách gõ chữ thường hoặc có dấu cách vẫn nhận: "  khaihoan20 " -> "KHAIHOAN20".
function normalizeCode(code) {
  return String(code || "")
    .trim()
    .toUpperCase();
}

// Tài khoản chưa có đơn nào (không tính đơn đã hủy) thì đơn sắp đặt là đơn đầu tiên.
function isFirstOrder(user) {
  return !orders.some(
    (order) =>
      order.status !== "cancelled" &&
      (order.userId === user.id || order.customer.email === user.email),
  );
}

// Kiểm tra mã khách nhập và tính số tiền được giảm (không vượt quá tiền hàng).
// Trả về { ok: true, code, discount, description } hoặc { ok: false, message }.
function applyVoucher(rawCode, subtotal) {
  const code = normalizeCode(rawCode);
  const user = currentUser();

  if (!code) {
    return { ok: false, message: "Vui lòng nhập mã giảm giá." };
  }

  if (code === FIRST_ORDER_CODE) {
    if (!user) {
      return {
        ok: false,
        message: "Mã này dành cho đơn đầu tiên của tài khoản: vui lòng đăng nhập.",
      };
    }

    if (!isFirstOrder(user)) {
      return {
        ok: false,
        message: "Mã này chỉ dùng cho đơn hàng đầu tiên của tài khoản.",
      };
    }

    return {
      ok: true,
      code,
      discount: Math.round((subtotal * FIRST_ORDER_PERCENT) / 100),
      description: "Giảm " + FIRST_ORDER_PERCENT + "% cho đơn đầu tiên",
    };
  }

  const voucher = vouchers.find((item) => item.code === code);

  if (!voucher) {
    return { ok: false, message: "Mã giảm giá không tồn tại hoặc đã hết hạn." };
  }

  return {
    ok: true,
    code,
    discount: Math.min(voucher.amount, subtotal),
    description: "Giảm " + money(voucher.amount),
  };
}

function addVoucher(rawCode, amount) {
  const code = normalizeCode(rawCode);

  if (!/^[A-Z0-9]{4,20}$/.test(code)) {
    return {
      ok: false,
      message: "Mã gồm 4–20 ký tự, chỉ dùng chữ không dấu và số (ví dụ: GIAM25K).",
    };
  }

  if (code === FIRST_ORDER_CODE || vouchers.some((item) => item.code === code)) {
    return { ok: false, message: "Mã này đã tồn tại." };
  }

  if (!Number.isInteger(amount) || amount < VOUCHER_MIN || amount > VOUCHER_MAX) {
    return {
      ok: false,
      message:
        "Số tiền giảm phải từ " +
        money(VOUCHER_MIN) +
        " đến " +
        money(VOUCHER_MAX) +
        ".",
    };
  }

  vouchers = [{ code, amount, createdAt: new Date().toISOString() }, ...vouchers];
  commit(STORAGE_KEYS.vouchers, vouchers);

  return { ok: true };
}

function deleteVoucher(code) {
  vouchers = vouchers.filter((item) => item.code !== code);
  commit(STORAGE_KEYS.vouchers, vouchers);
}

// ---------- Đánh giá sản phẩm (bản chép tay của src/lib/reviews.ts) ----------
// Chỉ khách đã nhận hàng (đơn "Đã giao hàng") mới đánh giá được,
// mỗi tài khoản đánh giá một sản phẩm một lần.

const REVIEW_MAX_LENGTH = 500;

// Đánh giá mẫu của các tài khoản mẫu: mỗi đánh giá ứng với một sản phẩm nằm trong
// đơn "Đã giao hàng" của đúng tài khoản đó (giống src/data/seed-reviews.ts).
// Mã đánh giá mẫu bắt đầu bằng "DG-"; đánh giá khách tự viết không có dấu gạch.
const seedReviews = [
  {
    id: "DG-0001",
    productId: "tap-diem-10-96-trang-tp-nb-072",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 5,
    comment: "Giấy trắng, dày, viết bút mực không bị lem. Con mình rất thích.",
    createdAt: "2026-06-16T12:20:00.000Z",
  },
  {
    id: "DG-0002",
    productId: "but-bi-tl-027",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 5,
    comment: "Bút viết trơn, mực ra đều, giá rẻ. Mua nhiều dùng dần rất tiện.",
    createdAt: "2026-06-16T12:24:00.000Z",
  },
  {
    id: "DG-0003",
    productId: "giay-in-double-a-a4-70gsm",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Giấy in đẹp, trắng, không bị kẹt máy.",
    createdAt: "2026-07-02T02:10:00.000Z",
  },
  {
    id: "DG-0004",
    productId: "bam-kim-mini-so-10-thien-long",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 4,
    comment: "Nhỏ gọn, bấm chắc. Lúc đầu hơi cứng tay.",
    createdAt: "2026-07-02T02:14:00.000Z",
  },
  {
    id: "DG-0005",
    productId: "balo-thien-long-lite-bp-038",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 4,
    comment: "Balo nhẹ, nhiều ngăn, màu đẹp giống hình.",
    createdAt: "2026-07-19T13:05:00.000Z",
  },
  {
    id: "DG-0006",
    productId: "hop-but-diem-10-tp-pca016",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 5,
    comment: "Hộp bút nhiều ngăn, bé để vừa cả thước và gôm.",
    createdAt: "2026-07-19T13:08:00.000Z",
  },
  {
    id: "DG-0007",
    productId: "mau-nuoc-pentel-12-mau",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 5,
    comment: "Màu tươi, dễ pha. Shop đóng gói cẩn thận.",
    createdAt: "2026-08-07T09:30:00.000Z",
  },
  {
    id: "DG-0008",
    productId: "sap-24-mau-colokit-cr-c09",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 4,
    comment: "Sáp mềm, màu lên rõ, bé tô rất thích.",
    createdAt: "2026-08-07T09:34:00.000Z",
  },
  {
    id: "DG-0009",
    productId: "so-lo-xo-thien-long-a5-120-trang",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Sổ đẹp, gáy lò xo chắc, lật trang dễ.",
    createdAt: "2026-08-25T14:00:00.000Z",
  },
  {
    id: "DG-0010",
    productId: "giay-in-double-a-a4-80gsm",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 5,
    comment: "Giấy dày, in hai mặt không bị thấu.",
    createdAt: "2026-09-13T03:40:00.000Z",
  },
  {
    id: "DG-0011",
    productId: "giay-in-double-a-a4-80gsm",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Văn phòng mình dùng loại này lâu rồi, in rất nét.",
    createdAt: "2026-10-04T01:30:00.000Z",
  },
  {
    id: "DG-0012",
    productId: "hop-but-diem-10-tp-pca016",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 4,
    comment: "Hộp bút dễ thương, khóa kéo chắc chắn.",
    createdAt: "2026-10-09T11:00:00.000Z",
  },
  {
    id: "DG-0013",
    productId: "balo-thien-long-charmie-bp-039",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 5,
    comment: "Balo xinh, đeo êm vai, đựng được nhiều sách.",
    createdAt: "2026-10-09T11:03:00.000Z",
  },
  {
    id: "DG-0014",
    productId: "tap-thien-long-kindays-96-trang-nb-130",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 4,
    comment: "Giấy ô ly rõ, bìa đẹp. Giao hơi lâu một chút.",
    createdAt: "2026-10-12T04:10:00.000Z",
  },
  {
    id: "DG-0015",
    productId: "but-bi-tl-027",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 4,
    comment: "Bút dùng tốt, chỉ là màu đỏ hơi nhạt so với mình nghĩ.",
    createdAt: "2026-10-12T04:12:00.000Z",
  },
  {
    id: "DG-0016",
    productId: "but-gel-thien-long-gel-070",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 5,
    comment: "Viết êm, mực đậm, cầm không mỏi tay.",
    createdAt: "2026-10-12T04:15:00.000Z",
  },
  {
    id: "DG-0017",
    productId: "but-bi-bizner-biz-01",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Bút cầm đầm tay, nhìn sang, hợp làm quà tặng.",
    createdAt: "2026-10-14T07:20:00.000Z",
  },
  {
    id: "DG-0018",
    productId: "so-lo-xo-klong-b5-120-trang",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 4,
    comment: "Giấy caro rõ nét. Bìa hơi mỏng nhưng ổn so với giá.",
    createdAt: "2026-10-14T07:25:00.000Z",
  },
  {
    id: "DG-0019",
    productId: "tap-thien-long-kindays-96-trang-nb-130",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 5,
    comment: "Mua cho hai con, giấy dày, viết không bị nhòe.",
    createdAt: "2026-10-18T13:45:00.000Z",
  },
  {
    id: "DG-0020",
    productId: "so-lo-xo-klong-b5-120-trang",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 5,
    comment: "Sổ to, giấy caro đẹp, rất hợp để ghi chép.",
    createdAt: "2026-10-18T13:48:00.000Z",
  },
  {
    id: "DG-0021",
    productId: "but-gel-thien-long-gel-070",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 4,
    comment: "Mực gel ra đều, khô nhanh, không lem tay.",
    createdAt: "2026-10-23T12:10:00.000Z",
  },
  {
    id: "DG-0022",
    productId: "may-tinh-van-phong-thien-long-flexio-cal-009",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 3,
    comment: "Dùng ổn, màn hình rõ nhưng phím hơi nhỏ với tay mình.",
    createdAt: "2026-10-23T12:14:00.000Z",
  },
  {
    id: "DG-0023",
    productId: "tap-diem-10-96-trang-tp-nb-072",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 4,
    comment: "Tập ổn, giá tốt. Mong shop có thêm mẫu bìa.",
    createdAt: "2026-10-26T02:00:00.000Z",
  },
  {
    id: "DG-0024",
    productId: "but-bi-tl-027",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 4,
    comment: "Bút quen thuộc, viết bền. Giao hàng nhanh.",
    createdAt: "2026-10-26T02:03:00.000Z",
  },
  {
    id: "DG-0025",
    productId: "but-xoa-cp-02",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 4,
    comment: "Xóa sạch, khô nhanh, đầu kim nhỏ dễ dùng.",
    createdAt: "2026-10-26T02:06:00.000Z",
  },
  {
    id: "DG-0026",
    productId: "but-long-mau-fiber-brush-colokit-classic",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Đầu cọ mềm, màu tươi, viết thư pháp rất đẹp.",
    createdAt: "2026-10-30T03:00:00.000Z",
  },
  {
    id: "DG-0027",
    productId: "balo-chong-gu-clever-hippo-fancy",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 5,
    comment: "Balo đẹp, đeo êm lưng, bé rất thích hình khủng long.",
    createdAt: "2026-11-06T11:45:00.000Z",
  },
  {
    id: "DG-0028",
    productId: "giay-a4-80gsm-ik-copy",
    userId: "u-nguyenvana",
    userName: "Nguyễn Văn A",
    rating: 4,
    comment: "Giấy ổn, giá hợp lý, giao hàng nhanh.",
    createdAt: "2026-11-13T09:00:00.000Z",
  },
  {
    id: "DG-0029",
    productId: "tap-diem-10-96-trang-tp-nb-072",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 5,
    comment: "Lần thứ hai mua, vẫn chất lượng như lần đầu.",
    createdAt: "2026-11-16T10:20:00.000Z",
  },
  {
    id: "DG-0030",
    productId: "so-lo-xo-klong-b5-120-trang",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 4,
    comment: "Sổ đẹp, gáy chắc. Màu bìa hơi khác ảnh một chút.",
    createdAt: "2026-11-16T10:23:00.000Z",
  },
  {
    id: "DG-0031",
    productId: "giay-in-double-a-a4-80gsm",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 4,
    comment: "Giấy tốt nhưng giá hơi cao so với loại khác.",
    createdAt: "2026-11-16T10:26:00.000Z",
  },
  {
    id: "DG-0032",
    productId: "tap-thien-long-kindays-96-trang-nb-130",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Mua 20 cuốn cho lớp học thêm, giấy tốt, giao nhanh.",
    createdAt: "2026-11-19T06:30:00.000Z",
  },
  {
    id: "DG-0033",
    productId: "so-cong-binder-campus-a5",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 4,
    comment: "Sổ còng tiện thay giấy, bìa đẹp và cứng cáp.",
    createdAt: "2026-11-24T08:00:00.000Z",
  },
  {
    id: "DG-0034",
    productId: "but-xoa-cp-02",
    userId: "u-lethic",
    userName: "Lê Thị C",
    rating: 5,
    comment: "Bút xóa tốt, không bị vón, xóa trên giấy mỏng vẫn đẹp.",
    createdAt: "2026-11-24T08:04:00.000Z",
  },
  {
    id: "DG-0035",
    productId: "but-gel-thien-long-gel-070",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Mua thêm lần nữa vì viết rất thích, mực xanh đẹp.",
    createdAt: "2026-11-29T02:30:00.000Z",
  },
  {
    id: "DG-0036",
    productId: "giay-a4-80gsm-ik-copy",
    userId: "u-tranthib",
    userName: "Trần Thị B",
    rating: 5,
    comment: "Giấy trắng, in đẹp, đóng gói kỹ.",
    createdAt: "2026-11-29T02:33:00.000Z",
  },
];

let reviews = loadList(STORAGE_KEYS.reviews, seedReviews);

// Tăng số này mỗi khi sửa bộ đánh giá mẫu.
const REVIEW_SEED_VERSION = "2";

// Trình duyệt còn bộ đánh giá mẫu cũ thì thay bằng bộ mới, giữ nguyên đánh giá khách
// tự viết. Chỉ làm một lần cho mỗi phiên bản, để đánh giá mẫu Admin đã xóa hoặc đã trả lời
// không bị nạp lại.
try {
  if (localStorage.getItem(STORAGE_KEYS.reviewSeedVersion) !== REVIEW_SEED_VERSION) {
    reviews = reviews
      .filter((review) => !review.id.startsWith("DG-"))
      .concat(clone(seedReviews));
    saveList(STORAGE_KEYS.reviews, reviews);
    localStorage.setItem(STORAGE_KEYS.reviewSeedVersion, REVIEW_SEED_VERSION);
  }
} catch {
  // LocalStorage bị chặn: vẫn dùng dữ liệu đang có trong trang.
}

// Số sản phẩm trong mục "Sản phẩm bán chạy" ở trang chủ (Top 1 – Top 8).
const BEST_SELLER_COUNT = 8;

// Số đã bán, thứ hạng bán chạy và điểm đánh giá của mọi sản phẩm,
// tính lại khi dữ liệu đổi (dataVersion).
let productStatsCache = {
  version: -1,
  sold: new Map(),
  bestSellerIds: [],
  ratings: new Map(),
};

function productStats() {
  if (productStatsCache.version === dataVersion) {
    return productStatsCache;
  }

  const ratings = new Map();

  // Đã bán và Top bán chạy dùng đúng cách tính của khu quản trị (getProductSales:
  // đơn đã giao, từ ngày REVENUE_START), nên luôn khớp với trang Tổng quan / Thống kê.
  const sales = getProductSales().filter((item) => item.sold > 0);
  const sold = new Map(sales.map((item) => [item.productId, item.sold]));
  const bestSellerIds = sales.slice(0, BEST_SELLER_COUNT).map((item) => item.productId);

  for (const review of reviews) {
    const summary = ratings.get(review.productId) || {
      average: 0,
      count: 0,
      counts: [0, 0, 0, 0, 0],
    };

    summary.counts[review.rating - 1] += 1;
    summary.count += 1;
    ratings.set(review.productId, summary);
  }

  for (const summary of ratings.values()) {
    const total = summary.counts.reduce((sum, count, i) => sum + count * (i + 1), 0);
    summary.average = Math.round((total / summary.count) * 10) / 10;
  }

  productStatsCache = { version: dataVersion, sold, bestSellerIds, ratings };

  return productStatsCache;
}

function soldCount(productId) {
  return productStats().sold.get(productId) || 0;
}

// Thứ hạng bán chạy (1 = Top 1), hoặc 0 nếu không nằm trong Top.
function rankOf(productId) {
  return productStats().bestSellerIds.indexOf(productId) + 1;
}

// Sản phẩm bán chạy theo thứ tự xếp hạng.
function bestSellers() {
  return productStats().bestSellerIds.map(getProduct).filter(Boolean);
}

function ratingOf(productId) {
  return (
    productStats().ratings.get(productId) || {
      average: 0,
      count: 0,
      counts: [0, 0, 0, 0, 0],
    }
  );
}

// Đánh giá của một sản phẩm, mới nhất ở đầu.
function getReviews(productId) {
  return reviews
    .filter((review) => review.productId === productId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Khách đã mua thành công sản phẩm: có đơn "Đã giao hàng" chứa sản phẩm.
function hasPurchased(user, productId) {
  return orders.some(
    (order) =>
      order.status === "delivered" &&
      (order.userId === user.id || order.customer.email === user.email) &&
      order.items.some((item) => item.productId === productId),
  );
}

// "login" | "reviewed" | "not-purchased" | "allowed"
function reviewPermission(productId) {
  const user = currentUser();

  if (!user) return "login";

  if (reviews.some((r) => r.productId === productId && r.userId === user.id)) {
    return "reviewed";
  }

  return hasPurchased(user, productId) ? "allowed" : "not-purchased";
}

// ---------- Admin: trả lời, xóa phản hồi, xóa đánh giá ----------

function replyReview(reviewId, text) {
  const reply = String(text || "").trim();

  if (!reply) {
    return { ok: false, message: "Vui lòng nhập nội dung phản hồi." };
  }

  if (reply.length > REVIEW_MAX_LENGTH) {
    return { ok: false, message: "Phản hồi tối đa " + REVIEW_MAX_LENGTH + " ký tự." };
  }

  reviews = reviews.map((review) =>
    review.id === reviewId
      ? { ...review, reply: { text: reply, createdAt: new Date().toISOString() } }
      : review,
  );
  commit(STORAGE_KEYS.reviews, reviews);

  return { ok: true };
}

function removeReply(reviewId) {
  reviews = reviews.map((review) => {
    if (review.id !== reviewId) return review;

    const copy = { ...review };
    delete copy.reply;

    return copy;
  });
  commit(STORAGE_KEYS.reviews, reviews);
}

function deleteReview(reviewId) {
  reviews = reviews.filter((review) => review.id !== reviewId);
  commit(STORAGE_KEYS.reviews, reviews);
}

function addReview(productId, rating, comment) {
  const permission = reviewPermission(productId);
  const user = currentUser();

  if (permission === "login" || !user) {
    return { ok: false, message: "Vui lòng đăng nhập để đánh giá." };
  }

  if (permission === "reviewed") {
    return { ok: false, message: "Bạn đã đánh giá sản phẩm này rồi." };
  }

  if (permission === "not-purchased") {
    return {
      ok: false,
      message: "Chỉ khách đã mua và nhận được sản phẩm này mới đánh giá được.",
    };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, message: "Vui lòng chọn số sao (từ 1 đến 5)." };
  }

  const text = String(comment || "").trim();

  if (text.length > REVIEW_MAX_LENGTH) {
    return { ok: false, message: "Nhận xét tối đa " + REVIEW_MAX_LENGTH + " ký tự." };
  }

  reviews = [
    {
      id: "DG" + Date.now().toString(36).toUpperCase(),
      productId,
      userId: user.id,
      userName: user.fullName,
      rating,
      comment: text,
      createdAt: new Date().toISOString(),
    },
    ...reviews,
  ];
  commit(STORAGE_KEYS.reviews, reviews);

  return { ok: true };
}

// ---------- Khôi phục dữ liệu mẫu (nút trên trang Tổng quan của Admin) ----------

function resetAllData() {
  products = clone(seedProducts);
  categories = clone(seedCategories);
  users = clone(seedUsers);
  orders = clone(seedOrders);
  vouchers = clone(seedVouchers);
  reviews = clone(seedReviews);
  commit(STORAGE_KEYS.reviews, reviews);
  commit(STORAGE_KEYS.products, products);
  commit(STORAGE_KEYS.categories, categories);
  commit(STORAGE_KEYS.users, users);
  commit(STORAGE_KEYS.orders, orders);
  commit(STORAGE_KEYS.vouchers, vouchers);
  logoutUser();
}
