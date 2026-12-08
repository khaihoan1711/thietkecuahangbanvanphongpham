// Các kiểu dữ liệu dùng chung cho danh mục, người dùng và đơn hàng.
// Toàn bộ dữ liệu này được lưu trong LocalStorage (không có backend).

// ---------- Danh mục ----------

export interface Category {
  // Mã danh mục, dùng trong đường dẫn /danh-muc/[id]
  id: string;
  label: string;
  // Mô tả ngắn hiển thị ở trang chủ
  short: string;
  // Ký tự biểu tượng hiển thị cạnh tên danh mục
  icon: string;
}

// ---------- Người dùng ----------

export type UserRole = "admin" | "user";

// Địa chỉ giao hàng. Từ 1/7/2025 không còn cấp quận/huyện, nên `district` chỉ còn
// ở dữ liệu cũ (đơn hàng, địa chỉ đã lưu trước đó).
export interface Address {
  province: string;
  district?: string;
  ward: string;
  address: string;
}

// Một địa chỉ trong sổ địa chỉ của tài khoản (tối đa 3), kèm người nhận.
export interface SavedAddress extends Address {
  id: string;
  fullName: string;
  phone: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  // Chỉ để mô phỏng đăng nhập. Một hệ thống thật không bao giờ lưu mật khẩu ở trình duyệt.
  password: string;
  role: UserRole;
  isLocked: boolean;
  // Thời điểm tạo tài khoản, định dạng ISO
  createdAt: string;
  // Sổ địa chỉ (tối đa 3). Địa chỉ đầu tiên là địa chỉ mặc định.
  addresses?: SavedAddress[];
  // Địa chỉ cũ (một địa chỉ) của dữ liệu đã lưu trước đây, được chuyển sang `addresses`.
  address?: Address;
}

// Kết quả trả về của các thao tác đăng ký, đăng nhập, đổi mật khẩu...
export type ActionResult = { ok: true } | { ok: false; message: string };

// ---------- Đơn hàng ----------

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipping"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod" | "bank";

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  // Quy cách đã chọn, ví dụ "Cây · Xanh"
  pack: string;
  price: number;
  quantity: number;
  // Số đơn vị tồn kho trừ cho mỗi 1 sản phẩm (hộp 10 cây = 10)
  stockUnits: number;
}

export interface Order {
  id: string;
  // null nếu khách đặt hàng khi chưa đăng nhập
  userId: string | null;
  customer: {
    fullName: string;
    phone: string;
    email: string;
  };
  shipping: Address;
  note: string;
  payment: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  // Mã giảm giá khách đã nhập (nếu có)
  voucher?: string;
  total: number;
  status: OrderStatus;
  // Thời điểm đặt hàng, định dạng ISO
  createdAt: string;
}

// ---------- Mã giảm giá ----------

// Mã giảm giá do Admin tạo: giảm một số tiền cố định (20.000đ – 30.000đ) cho đơn hàng.
export interface Voucher {
  // Mã khách nhập, chữ in hoa và số, ví dụ "KHAIHOAN20"
  code: string;
  amount: number;
  createdAt: string;
}

// ---------- Đánh giá sản phẩm ----------

// Một đánh giá của khách. Chỉ khách đã nhận hàng (đơn "Đã giao hàng") mới đánh giá được,
// mỗi tài khoản đánh giá một sản phẩm một lần.
export interface Review {
  id: string;
  productId: string;
  userId: string;
  // Tên khách lúc đánh giá
  userName: string;
  // Số sao, từ 1 đến 5
  rating: number;
  comment: string;
  createdAt: string;
  // Phản hồi của cửa hàng (Admin trả lời ở trang Quản trị → Đánh giá)
  reply?: { text: string; createdAt: string };
}

// Dữ liệu cần có để tạo một đơn hàng mới (mã, trạng thái và ngày do hệ thống tự tạo).
export type NewOrderInput = Omit<Order, "id" | "status" | "createdAt">;
