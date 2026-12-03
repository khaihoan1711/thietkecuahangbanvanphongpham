// Phí giao hàng cố định cho mọi đơn. Dùng ở trang giỏ hàng và trang thanh toán.
export const SHIPPING_FEE = 30000;

// Tạm tính, phí giao và Tổng cộng = tạm tính + phí giao − giảm giá.
// Giảm giá chỉ có khi khách nhập mã giảm giá hợp lệ ở trang thanh toán.
export function calculateTotals(subtotal: number, discount = 0) {
  return {
    subtotal,
    shipping: SHIPPING_FEE,
    discount,
    total: subtotal + SHIPPING_FEE - discount,
  };
}
