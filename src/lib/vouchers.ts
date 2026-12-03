import type { Order, User, Voucher } from "@/types/store";

// Mã giảm giá đặc biệt: giảm 30% cho đơn hàng đầu tiên của mỗi tài khoản.
// Mã này có sẵn trong hệ thống, Admin không xóa được.
export const FIRST_ORDER_CODE = "CHUSHOPDEPTRAI";
export const FIRST_ORDER_PERCENT = 30;

// Mã do Admin tạo giảm một số tiền trong khoảng này.
export const VOUCHER_MIN = 20000;
export const VOUCHER_MAX = 30000;

// Mã mẫu có sẵn (Admin có thể xóa hoặc thêm mã khác).
export const seedVouchers: Voucher[] = [
  { code: "KHAIHOAN20", amount: 20000, createdAt: "2026-11-01T08:00:00.000Z" },
  { code: "KHAIHOAN30", amount: 30000, createdAt: "2026-11-01T08:00:00.000Z" },
];

// Khách gõ chữ thường hoặc có dấu cách vẫn nhận: "  khaihoan20 " -> "KHAIHOAN20".
export function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

// Mã hợp lệ: 4–20 ký tự, chỉ gồm chữ in hoa không dấu và số.
export function isValidCodeFormat(code: string) {
  return /^[A-Z0-9]{4,20}$/.test(code);
}

// Tài khoản chưa có đơn nào (không tính đơn đã hủy) thì đơn sắp đặt là đơn đầu tiên.
export function isFirstOrder(user: User, orders: Order[]) {
  return !orders.some(
    (order) =>
      order.status !== "cancelled" &&
      (order.userId === user.id || order.customer.email === user.email),
  );
}

export type VoucherResult =
  | { ok: true; code: string; discount: number; description: string }
  | { ok: false; message: string };

// Kiểm tra mã khách nhập và tính số tiền được giảm (không vượt quá tiền hàng).
export function applyVoucher(
  rawCode: string,
  subtotal: number,
  vouchers: Voucher[],
  user: User | null,
  orders: Order[],
): VoucherResult {
  const code = normalizeCode(rawCode);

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

    if (!isFirstOrder(user, orders)) {
      return {
        ok: false,
        message: "Mã này chỉ dùng cho đơn hàng đầu tiên của tài khoản.",
      };
    }

    return {
      ok: true,
      code,
      discount: Math.round((subtotal * FIRST_ORDER_PERCENT) / 100),
      description: `Giảm ${FIRST_ORDER_PERCENT}% cho đơn đầu tiên`,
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
    description: `Giảm ${voucher.amount.toLocaleString("vi-VN")}đ`,
  };
}
