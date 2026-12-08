import { calculateTotals } from "@/data/cart";
import { seedProducts } from "@/data/products";
import { seedUsers } from "@/data/seed-users";
import { toShipping } from "@/lib/address";
import type { Order, OrderItem, OrderStatus } from "@/types/store";

// Một dòng đơn hàng mẫu: [mã sản phẩm, số lượng]
type SeedLine = [productId: string, quantity: number];

// Tạo dòng đơn hàng từ sản phẩm mẫu (lưu lại tên, giá, ảnh tại thời điểm mua).
function toItem([productId, quantity]: SeedLine): OrderItem {
  const product = seedProducts.find((item) => item.id === productId);

  if (!product) {
    throw new Error(`Sản phẩm mẫu không tồn tại: ${productId}`);
  }

  return {
    productId: product.id,
    name: product.name,
    image: product.image,
    pack: product.pack,
    price: product.price,
    quantity,
    stockUnits: 1,
  };
}

// Tạo một đơn hàng mẫu cho một tài khoản mẫu.
function makeOrder(
  id: string,
  userId: string,
  createdAt: string,
  status: OrderStatus,
  lines: SeedLine[],
): Order {
  const user = seedUsers.find((item) => item.id === userId);

  const address = user?.addresses?.[0];

  if (!user || !address) {
    throw new Error(`Tài khoản mẫu không có địa chỉ: ${userId}`);
  }

  const items = lines.map(toItem);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  // Đơn mẫu được tạo khi mọi đơn còn tự trừ 20.000đ: giữ nguyên để số liệu cũ không đổi.
  const totals = calculateTotals(subtotal, 20000);

  return {
    id,
    userId,
    customer: {
      fullName: user.fullName,
      phone: user.phone,
      email: user.email,
    },
    shipping: toShipping(address),
    note: "",
    payment: "cod",
    items,
    subtotal: totals.subtotal,
    shippingFee: totals.shipping,
    discount: totals.discount,
    total: totals.total,
    status,
    createdAt,
  };
}

// Đơn hàng mẫu từ tháng 6 đến tháng 11/2026 để Dashboard có dữ liệu.
export const seedOrders: Order[] = [
  makeOrder("DH-1001", "u-nguyenvana", "2026-06-12T09:00:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 10],
    ["but-bi-tl-027", 20],
  ]),
  makeOrder("DH-1002", "u-tranthib", "2026-06-28T13:20:00.000Z", "delivered", [
    ["giay-in-double-a-a4-70gsm", 3],
    ["bam-kim-mini-so-10-thien-long", 2],
  ]),
  makeOrder("DH-1003", "u-nguyenvana", "2026-07-15T10:10:00.000Z", "delivered", [
    ["balo-thien-long-lite-bp-038", 1],
    ["hop-but-diem-10-tp-pca016", 1],
  ]),
  makeOrder("DH-1004", "u-lethic", "2026-08-03T15:40:00.000Z", "delivered", [
    ["mau-nuoc-pentel-12-mau", 2],
    ["sap-24-mau-colokit-cr-c09", 2],
    ["tui-2-co-ve-colokit-brw-c01", 1],
  ]),
  makeOrder("DH-1005", "u-tranthib", "2026-08-21T08:30:00.000Z", "delivered", [
    ["so-lo-xo-thien-long-a5-120-trang", 3],
    ["giay-ghi-chu-neon-thien-long", 5],
  ]),
  makeOrder("DH-1006", "u-nguyenvana", "2026-09-09T11:00:00.000Z", "delivered", [
    ["giay-in-double-a-a4-80gsm", 5],
    ["keo-van-phong-thien-long-sc-021", 2],
  ]),
  makeOrder("DH-1007", "u-lethic", "2026-09-26T17:25:00.000Z", "cancelled", [
    ["dao-roc-giay-flexoffice-fo-kn03b", 1],
  ]),
  makeOrder("DH-1008", "u-tranthib", "2026-10-11T09:45:00.000Z", "delivered", [
    ["but-bi-bizner-biz-01", 1],
    ["so-lo-xo-klong-b5-120-trang", 4],
  ]),
  makeOrder("DH-1009", "u-nguyenvana", "2026-10-30T14:15:00.000Z", "shipping", [
    ["tap-thien-long-buddies-travel-200-trang-nb-153", 12],
    ["thuoc-ke-nhua-thien-long-sr-02-20cm", 6],
  ]),
  makeOrder("DH-1010", "u-lethic", "2026-11-04T10:00:00.000Z", "confirmed", [
    ["giay-phan-trang-thien-long-sn-011", 4],
    ["bang-keo-duc-opp-flexoffice-fo-bkd06", 3],
  ]),
  makeOrder("DH-1011", "u-nguyenvana", "2026-11-07T08:20:00.000Z", "pending", [
    ["but-gel-gel-012", 10],
    ["bo-compa-chi-kim-deli", 1],
  ]),
  makeOrder("DH-1012", "u-tranthib", "2026-11-07T16:05:00.000Z", "pending", [
    ["hop-but-diem-10-tp-pca016", 2],
  ]),
  // Thêm sau: đơn đã giao từ 28/09/2026 đến nay (biểu đồ doanh thu tính từ ngày này).
  makeOrder("DH-2001", "u-nguyenvana", "2026-09-28T02:30:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 10],
    ["but-bi-tl-027", 10],
  ]),
  makeOrder("DH-2002", "u-tranthib", "2026-09-30T08:10:00.000Z", "delivered", [
    ["giay-in-double-a-a4-80gsm", 2],
    ["bam-kim-mini-so-10-thien-long", 1],
  ]),
  makeOrder("DH-2003", "u-lethic", "2026-10-05T03:20:00.000Z", "delivered", [
    ["balo-thien-long-charmie-bp-039", 1],
    ["hop-but-diem-10-tp-pca016", 1],
  ]),
  makeOrder("DH-2004", "u-nguyenvana", "2026-10-19T12:45:00.000Z", "delivered", [
    ["may-tinh-van-phong-thien-long-flexio-cal-009", 1],
    ["but-gel-thien-long-gel-070", 5],
  ]),
  makeOrder("DH-2005", "u-tranthib", "2026-10-26T01:15:00.000Z", "delivered", [
    ["mau-gouache-tuyp-12ml-colokit", 1],
    ["but-long-mau-fiber-brush-colokit-classic", 2],
  ]),
  makeOrder("DH-2006", "u-lethic", "2026-11-03T07:00:00.000Z", "delivered", [
    ["balo-chong-gu-clever-hippo-fancy", 1],
  ]),
  makeOrder("DH-2007", "u-nguyenvana", "2026-11-10T04:30:00.000Z", "delivered", [
    ["giay-a4-80gsm-ik-copy", 3],
    ["kep-buom-flexoffice-25mm-fo-dc03", 2],
  ]),
  makeOrder("DH-2008", "u-tranthib", "2026-11-16T09:40:00.000Z", "delivered", [
    ["tap-thien-long-kindays-96-trang-nb-130", 20],
  ]),
  makeOrder("DH-2009", "u-lethic", "2026-11-21T02:05:00.000Z", "delivered", [
    ["so-cong-binder-campus-a5", 2],
    ["but-xoa-cp-02", 3],
  ]),
  // Thêm sau: khách mua lại các sản phẩm bán chạy (để có nhiều đánh giá hơn).
  makeOrder("DH-2010", "u-lethic", "2026-10-08T02:15:00.000Z", "delivered", [
    ["tap-thien-long-kindays-96-trang-nb-130", 5],
    ["but-bi-tl-027", 10],
    ["but-gel-thien-long-gel-070", 3],
  ]),
  makeOrder("DH-2011", "u-nguyenvana", "2026-10-14T06:40:00.000Z", "delivered", [
    ["tap-thien-long-kindays-96-trang-nb-130", 10],
    ["so-lo-xo-klong-b5-120-trang", 2],
  ]),
  makeOrder("DH-2012", "u-tranthib", "2026-10-22T03:30:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 10],
    ["but-bi-tl-027", 5],
    ["but-xoa-cp-02", 2],
  ]),
  makeOrder("DH-2013", "u-lethic", "2026-11-12T08:05:00.000Z", "delivered", [
    ["tap-diem-10-96-trang-tp-nb-072", 5],
    ["so-lo-xo-klong-b5-120-trang", 1],
    ["giay-in-double-a-a4-80gsm", 1],
  ]),
  makeOrder("DH-2014", "u-tranthib", "2026-11-25T01:50:00.000Z", "delivered", [
    ["but-gel-thien-long-gel-070", 4],
    ["giay-a4-80gsm-ik-copy", 2],
  ]),
];
