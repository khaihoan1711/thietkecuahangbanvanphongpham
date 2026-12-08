"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { useOrders } from "@/context/OrderContext";
import { seedReviews } from "@/data/seed-reviews";
import { usePersistentState } from "@/hooks/usePersistentState";
import {
  EMPTY_RATING,
  getRatingSummaries,
  getReviewPermission,
  getSalesRanking,
  REVIEW_MAX_LENGTH,
  type RatingSummary,
  type ReviewPermission,
} from "@/lib/reviews";
import { readText, STORAGE_KEYS, writeText } from "@/lib/storage";
import type { ActionResult, Review } from "@/types/store";

type ReviewContextValue = {
  reviews: Review[];
  isReady: boolean;
  // Đánh giá của một sản phẩm, mới nhất ở đầu.
  getReviews: (productId: string) => Review[];
  getRating: (productId: string) => RatingSummary;
  // Số sản phẩm đã bán (đơn đã giao, cách tính giống khu quản trị).
  getSold: (productId: string) => number;
  // Mã các sản phẩm bán chạy nhất, Top 1 đứng đầu.
  bestSellerIds: string[];
  // Thứ hạng bán chạy (1 = Top 1), hoặc 0 nếu không nằm trong Top.
  getRank: (productId: string) => number;
  // Người đang đăng nhập có được đánh giá sản phẩm này không.
  getPermission: (productId: string) => ReviewPermission;
  addReview: (productId: string, rating: number, comment: string) => ActionResult;
  // Admin: trả lời (hoặc sửa phản hồi), xóa phản hồi, xóa đánh giá.
  replyReview: (reviewId: string, text: string) => ActionResult;
  removeReply: (reviewId: string) => void;
  deleteReview: (reviewId: string) => void;
  resetReviews: () => void;
};

const ReviewContext = createContext<ReviewContextValue | null>(null);

// Tăng số này mỗi khi sửa bộ đánh giá mẫu (src/data/seed-reviews.ts).
const REVIEW_SEED_VERSION = "2";

// Trình duyệt còn bộ đánh giá mẫu cũ (mã bắt đầu bằng "DG-") thì thay bằng bộ mới,
// giữ nguyên đánh giá khách tự viết. Chỉ làm một lần cho mỗi phiên bản, để đánh giá
// mẫu Admin đã xóa hoặc đã trả lời không bị nạp lại.
function refreshSeedReviews(saved: Review[]) {
  if (readText(STORAGE_KEYS.reviewSeedVersion) === REVIEW_SEED_VERSION) {
    return saved;
  }

  writeText(STORAGE_KEYS.reviewSeedVersion, REVIEW_SEED_VERSION, "local");

  return [...saved.filter((review) => !review.id.startsWith("DG-")), ...seedReviews];
}

// Đánh giá sản phẩm, lưu trong LocalStorage. Chỉ khách đã nhận hàng mới đánh giá được.
export function ReviewProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const { orders } = useOrders();
  const [reviews, setReviews, isReady] = usePersistentState<Review[]>(
    STORAGE_KEYS.reviews,
    seedReviews,
    Array.isArray,
    refreshSeedReviews,
  );

  // Tính một lần cho cả trang, mỗi thẻ sản phẩm chỉ việc tra.
  const { sold, bestSellerIds } = useMemo(() => getSalesRanking(orders), [orders]);
  const ratings = useMemo(() => getRatingSummaries(reviews), [reviews]);

  function getReviews(productId: string) {
    return reviews
      .filter((review) => review.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  function getPermission(productId: string) {
    return getReviewPermission(currentUser, orders, reviews, productId);
  }

  function addReview(productId: string, rating: number, comment: string): ActionResult {
    const permission = getPermission(productId);

    if (permission === "login" || !currentUser) {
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

    const text = comment.trim();

    if (text.length > REVIEW_MAX_LENGTH) {
      return {
        ok: false,
        message: `Nhận xét tối đa ${REVIEW_MAX_LENGTH} ký tự.`,
      };
    }

    setReviews((current) => [
      {
        id: "DG" + Date.now().toString(36).toUpperCase(),
        productId,
        userId: currentUser.id,
        userName: currentUser.fullName,
        rating,
        comment: text,
        createdAt: new Date().toISOString(),
      },
      ...current,
    ]);

    return { ok: true };
  }

  function replyReview(reviewId: string, text: string): ActionResult {
    const reply = text.trim();

    if (!reply) {
      return { ok: false, message: "Vui lòng nhập nội dung phản hồi." };
    }

    if (reply.length > REVIEW_MAX_LENGTH) {
      return { ok: false, message: `Phản hồi tối đa ${REVIEW_MAX_LENGTH} ký tự.` };
    }

    setReviews((current) =>
      current.map((review) =>
        review.id === reviewId
          ? { ...review, reply: { text: reply, createdAt: new Date().toISOString() } }
          : review,
      ),
    );

    return { ok: true };
  }

  function removeReply(reviewId: string) {
    setReviews((current) =>
      current.map((review) => {
        if (review.id !== reviewId) {
          return review;
        }

        const { reply: _removed, ...rest } = review;

        return rest;
      }),
    );
  }

  function deleteReview(reviewId: string) {
    setReviews((current) => current.filter((review) => review.id !== reviewId));
  }

  return (
    <ReviewContext.Provider
      value={{
        reviews,
        isReady,
        getReviews,
        getRating: (productId) => ratings.get(productId) ?? EMPTY_RATING,
        getSold: (productId) => sold.get(productId) ?? 0,
        bestSellerIds,
        getRank: (productId) => bestSellerIds.indexOf(productId) + 1,
        getPermission,
        addReview,
        replyReview,
        removeReply,
        deleteReview,
        resetReviews: () => setReviews(seedReviews),
      }}
    >
      {children}
    </ReviewContext.Provider>
  );
}

export function useReviews() {
  const context = useContext(ReviewContext);

  if (!context) {
    throw new Error("useReviews phải nằm trong ReviewProvider.");
  }

  return context;
}
