import { getProductSales } from "@/lib/stats";
import type { Order, Review, User } from "@/types/store";

// Nhận xét (và phản hồi của cửa hàng) dài tối đa bao nhiêu ký tự.
export const REVIEW_MAX_LENGTH = 500;

export interface RatingSummary {
  // Điểm trung bình (0 nếu chưa có đánh giá)
  average: number;
  count: number;
  // Số đánh giá theo từng mức sao: counts[0] là 1 sao, counts[4] là 5 sao
  counts: number[];
}

// Số sản phẩm trong mục "Sản phẩm bán chạy" ở trang chủ (Top 1 – Top 8).
export const BEST_SELLER_COUNT = 8;

// Số đã bán và thứ hạng bán chạy của từng sản phẩm. Dùng đúng cách tính của khu quản trị
// (getProductSales: đơn đã giao, từ ngày REVENUE_START), nên "Đã bán" và "Top" ngoài cửa hàng
// luôn khớp với trang Tổng quan / Thống kê của Admin.
export function getSalesRanking(orders: Order[]) {
  const sales = getProductSales(orders).filter((item) => item.sold > 0);

  return {
    sold: new Map(sales.map((item) => [item.productId, item.sold])),
    bestSellerIds: sales.slice(0, BEST_SELLER_COUNT).map((item) => item.productId),
  };
}

// Điểm trung bình và số đánh giá của từng sản phẩm.
export function getRatingSummaries(reviews: Review[]) {
  const summaries = new Map<string, RatingSummary>();

  for (const review of reviews) {
    const summary = summaries.get(review.productId) ?? {
      average: 0,
      count: 0,
      counts: [0, 0, 0, 0, 0],
    };

    summary.counts[review.rating - 1] += 1;
    summary.count += 1;
    summaries.set(review.productId, summary);
  }

  for (const summary of summaries.values()) {
    const total = summary.counts.reduce(
      (sum, count, index) => sum + count * (index + 1),
      0,
    );
    summary.average = Math.round((total / summary.count) * 10) / 10;
  }

  return summaries;
}

export const EMPTY_RATING: RatingSummary = {
  average: 0,
  count: 0,
  counts: [0, 0, 0, 0, 0],
};

// Khách đã mua thành công sản phẩm này chưa: có đơn "Đã giao hàng" chứa sản phẩm.
// Tính cả đơn đặt bằng cùng email lúc chưa đăng nhập.
export function hasPurchased(user: User, orders: Order[], productId: string) {
  return orders.some(
    (order) =>
      order.status === "delivered" &&
      (order.userId === user.id || order.customer.email === user.email) &&
      order.items.some((item) => item.productId === productId),
  );
}

// Khách có được đánh giá sản phẩm không, và nếu không thì vì sao.
export type ReviewPermission = "login" | "not-purchased" | "reviewed" | "allowed";

export function getReviewPermission(
  user: User | null,
  orders: Order[],
  reviews: Review[],
  productId: string,
): ReviewPermission {
  if (!user) {
    return "login";
  }

  if (
    reviews.some(
      (review) => review.productId === productId && review.userId === user.id,
    )
  ) {
    return "reviewed";
  }

  return hasPurchased(user, orders, productId) ? "allowed" : "not-purchased";
}
