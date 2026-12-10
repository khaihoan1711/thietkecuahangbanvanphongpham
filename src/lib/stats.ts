import type { Order } from "@/types/store";

// ============================================================
// Mọi số liệu bán hàng trong khu quản trị dùng CHUNG một cách tính:
// - Doanh thu = tổng tiền các đơn ĐÃ GIAO (tiền hàng + phí giao − giảm giá),
//   tức là tiền cửa hàng đã thu được.
// - Đơn chờ xác nhận / đã xác nhận / đang giao: tiền "đang chờ thu", chưa là doanh thu.
// - Đơn đã hủy: không tính (hàng đã được hoàn lại kho).
// - Mặc định chỉ tính đơn đặt từ ngày REVENUE_START (giống biểu đồ doanh thu).
// ============================================================

// Ngày bắt đầu tính doanh thu (giờ Việt Nam). `null` nghĩa là toàn bộ thời gian.
export const REVENUE_START = new Date("2026-09-28T00:00:00+07:00");

// Đơn có ngày đặt nằm trong [start, end). `null` nghĩa là không giới hạn đầu đó.
function inPeriod(order: Order, start: Date | null, end: Date | null) {
  const date = new Date(order.createdAt);

  return (!start || date >= start) && (!end || date < end);
}

// Đơn chưa giao xong (chờ xác nhận, đã xác nhận, đang giao): tiền còn chờ thu.
function isPending(order: Order) {
  return order.status !== "delivered" && order.status !== "cancelled";
}

// Các đơn đã giao trong giai đoạn.
export function getRevenueOrders(
  orders: Order[],
  start: Date | null = REVENUE_START,
  end: Date | null = null,
) {
  return orders.filter(
    (order) => order.status === "delivered" && inPeriod(order, start, end),
  );
}

// Các đơn đang chờ thu tiền trong giai đoạn, đơn chờ lâu nhất đứng đầu.
export function getPendingOrders(
  orders: Order[],
  start: Date | null = REVENUE_START,
  end: Date | null = null,
) {
  return orders
    .filter((order) => isPending(order) && inPeriod(order, start, end))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getTotalRevenue(orders: Order[], start: Date | null = REVENUE_START) {
  return getRevenueOrders(orders, start).reduce((sum, order) => sum + order.total, 0);
}

export interface SalesSummary {
  deliveredCount: number;
  // Doanh thu = tiền hàng + phí giao − giảm giá (của các đơn đã giao)
  itemsTotal: number;
  shippingTotal: number;
  discountTotal: number;
  revenue: number;
  // Đơn chưa giao xong (chờ xác nhận, đã xác nhận, đang giao)
  pendingCount: number;
  pendingRevenue: number;
}

export function getSalesSummary(
  orders: Order[],
  start: Date | null = REVENUE_START,
  end: Date | null = null,
): SalesSummary {
  const delivered = getRevenueOrders(orders, start, end);
  const pending = getPendingOrders(orders, start, end);
  const sum = (list: Order[], pick: (order: Order) => number) =>
    list.reduce((total, order) => total + pick(order), 0);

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

// ---------- Doanh thu theo tháng (biểu đồ) ----------

export interface MonthlyRevenue {
  // Nhãn hiển thị dưới biểu đồ, ví dụ "T11/26"
  label: string;
  // Khóa tháng dạng "2026-11"
  key: string;
  revenue: number;
}

function monthKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${date.getFullYear()}-${month}`;
}

// Doanh thu từng tháng, từ tháng của `start` đến tháng hiện tại (tháng cũ nhất đứng đầu).
export function getMonthlyRevenue(
  orders: Order[],
  start = REVENUE_START,
  now = new Date(),
): MonthlyRevenue[] {
  const result: MonthlyRevenue[] = [];
  const date = new Date(start.getFullYear(), start.getMonth(), 1);

  while (date <= now) {
    result.push({
      label: `T${date.getMonth() + 1}/${String(date.getFullYear()).slice(-2)}`,
      key: monthKey(date),
      revenue: 0,
    });
    date.setMonth(date.getMonth() + 1);
  }

  for (const order of getRevenueOrders(orders, start)) {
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

// Ngày dạng "2026-09-28", đúng định dạng của ô <input type="date">. Để trống = không giới hạn.
export interface Period {
  from: string;
  to: string;
}

// Ngày (theo giờ máy) dạng "2026-09-28".
export function dayKey(date: Date) {
  return `${monthKey(date)}-${String(date.getDate()).padStart(2, "0")}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// Câu báo lỗi nếu giai đoạn chọn sai, hoặc "" nếu hợp lệ.
export function getPeriodError({ from, to }: Period) {
  return from && to && from > to
    ? "Ngày bắt đầu phải trước hoặc trùng ngày kết thúc."
    : "";
}

// Đổi giai đoạn thành hai mốc thời gian [start, end): tính trọn cả ngày kết thúc.
export function getPeriodBounds({ from, to }: Period) {
  return {
    start: from ? new Date(`${from}T00:00:00`) : null,
    end: to ? addDays(new Date(`${to}T00:00:00`), 1) : null,
  };
}

// "từ 28/09/2026 đến 10/12/2026" (ô chọn ngày của trình duyệt có thể hiện kiểu tháng/ngày).
export function getPeriodText({ from, to }: Period) {
  const text = (key: string) => key.split("-").reverse().join("/");

  return `${from ? `từ ${text(from)}` : "từ đơn đầu tiên"} đến ${to ? text(to) : "nay"}`;
}

// Các giai đoạn chọn nhanh.
export function getPeriodPresets(
  orders: Order[],
  now = new Date(),
): (Period & { label: string })[] {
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

export type RevenueUnit = "month" | "day";

export interface RevenueBucket {
  // "2026-11" (tháng) hoặc "2026-11-08" (ngày)
  key: string;
  // Nhãn ngắn dưới biểu đồ: "T11/26" hoặc "08/11"
  label: string;
  // Tên đầy đủ: "Tháng 11/2026" hoặc "08/11/2026"
  title: string;
  // Đơn đã giao
  paidCount: number;
  paid: number;
  // Đơn chưa giao xong
  pendingCount: number;
  pending: number;
}

function makeBucket(date: Date, unit: RevenueUnit): RevenueBucket {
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
export function getRevenueSeries(
  orders: Order[],
  unit: RevenueUnit,
  start: Date | null,
  end: Date | null,
  now = new Date(),
): RevenueBucket[] {
  if (orders.length === 0) {
    return [];
  }

  const times = orders.map((order) => new Date(order.createdAt).getTime());
  const firstDay = startOfDay(new Date(Math.min(...times)));
  const lastDay = startOfDay(new Date(Math.max(now.getTime(), ...times)));
  const from = start && start > firstDay ? start : firstDay;
  const until = end && addDays(end, -1) < lastDay ? addDays(end, -1) : lastDay;
  const buckets = new Map<string, RevenueBucket>();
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

    if (isPending(order)) {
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

export interface ProductSales {
  productId: string;
  name: string;
  image: string;
  // Số sản phẩm đã bán trong các đơn đã giao (hộp 10 cây được tính là 10)
  sold: number;
  // Số sản phẩm nằm trong các đơn chưa giao xong
  pending: number;
  // Số đơn đã giao có sản phẩm này
  orderCount: number;
  // Tiền hàng của sản phẩm trong các đơn đã giao
  revenue: number;
}

// Doanh số từng sản phẩm, bán nhiều nhất (theo đơn đã giao) đứng đầu.
export function getProductSales(
  orders: Order[],
  start: Date | null = REVENUE_START,
  end: Date | null = null,
): ProductSales[] {
  const byProduct = new Map<string, ProductSales>();

  for (const order of orders) {
    if (order.status === "cancelled" || !inPeriod(order, start, end)) {
      continue;
    }

    const delivered = order.status === "delivered";
    const counted = new Set<string>();

    for (const item of order.items) {
      const entry = byProduct.get(item.productId) ?? {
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
