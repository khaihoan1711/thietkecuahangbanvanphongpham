"use client";

import { useState } from "react";
import Link from "next/link";
import StarRating from "@/components/product/StarRating";
import { useReviews } from "@/context/ReviewContext";
import { useToast } from "@/context/ToastContext";
import { formatDateTime } from "@/lib/format";
import { REVIEW_MAX_LENGTH } from "@/lib/reviews";
import type { Product } from "@/types/product";

const STAR_LABELS = ["Rất tệ", "Tệ", "Bình thường", "Tốt", "Rất tốt"];

// Phần "Đánh giá sản phẩm" ở trang chi tiết: điểm trung bình, số đánh giá theo mức sao,
// ô viết đánh giá (chỉ cho khách đã nhận hàng) và danh sách đánh giá.
export default function ProductReviews({ product }: { product: Product }) {
  const { getReviews, getRating, getPermission, addReview, isReady } = useReviews();
  const { showToast } = useToast();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const reviews = getReviews(product.id);
  const summary = getRating(product.id);
  const permission = getPermission(product.id);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const result = addReview(product.id, rating, comment);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setError("");
    setRating(0);
    setComment("");
    showToast("Cảm ơn bạn đã đánh giá sản phẩm!");
  }

  const shown = hover || rating;

  return (
    <section
      id="danh-gia"
      className="scroll-mt-24 pb-10 md:pb-14"
    >
      <div className="mx-auto max-w-container px-4 md:px-6 lg:px-8">
        <div className="rounded-2xl border border-line bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-navy">Đánh giá sản phẩm</h2>

          <div className="mt-6 grid gap-6 border-b border-line pb-6 md:grid-cols-[220px_1fr] md:items-center">
            <div className="text-center">
              <p className="text-5xl font-bold text-navy">
                {summary.count ? summary.average.toLocaleString("vi-VN") : "0"}
                <span className="text-xl font-semibold text-ink-muted">/5</span>
              </p>
              <StarRating
                value={summary.average}
                className="mt-2 text-2xl"
              />
              <p className="mt-2 text-sm text-ink-muted">
                {summary.count ? `${summary.count} đánh giá` : "Chưa có đánh giá"}
              </p>
            </div>
            <ul className="space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.counts[star - 1];
                const width = summary.count ? (count / summary.count) * 100 : 0;

                return (
                  <li
                    key={star}
                    className="flex items-center gap-3 text-sm"
                  >
                    <span className="w-10 shrink-0 text-ink-muted">{star} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                      <span
                        className="block h-full rounded-full bg-yellow"
                        style={{ width: `${width}%` }}
                      />
                    </span>
                    <span className="w-8 shrink-0 text-right text-ink-muted">
                      {count}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {isReady && permission === "allowed" && (
            <form
              noValidate
              onSubmit={handleSubmit}
              className="mt-6 rounded-xl bg-primary-soft/50 p-5"
            >
              <p className="font-semibold text-navy">Viết đánh giá của bạn</p>
              <div
                role="radiogroup"
                aria-label="Số sao"
                className="mt-3 flex items-center gap-1"
                onMouseLeave={() => setHover(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} sao — ${STAR_LABELS[star - 1]}`}
                    onMouseEnter={() => setHover(star)}
                    onClick={() => {
                      setRating(star);
                      setError("");
                    }}
                    className={`text-3xl leading-none transition ${
                      star <= shown ? "text-yellow" : "text-gray-300"
                    }`}
                  >
                    ★
                  </button>
                ))}
                <span className="ml-2 text-sm text-ink-muted">
                  {shown ? STAR_LABELS[shown - 1] : "Chọn số sao"}
                </span>
              </div>
              <label
                htmlFor="review-comment"
                className="mt-4 block text-sm font-semibold text-navy"
              >
                Nhận xét (không bắt buộc)
              </label>
              <textarea
                id="review-comment"
                rows={3}
                maxLength={REVIEW_MAX_LENGTH}
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  setError("");
                }}
                placeholder="Chất lượng sản phẩm, mực viết, giấy, đóng gói…"
                className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink focus:border-primary focus:outline-none"
              />
              {error && (
                <p
                  role="alert"
                  className="mt-2 text-sm text-danger"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="mt-3 min-h-11 rounded-full bg-primary px-6 font-bold text-white hover:bg-primary-dark"
              >
                Gửi đánh giá
              </button>
            </form>
          )}

          {isReady && permission !== "allowed" && (
            <p className="mt-6 rounded-xl bg-surface px-5 py-4 text-sm text-ink-muted">
              {permission === "login" && (
                <>
                  <Link
                    href={`/dang-nhap?next=/san-pham/${product.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    Đăng nhập
                  </Link>{" "}
                  để đánh giá. Chỉ khách đã mua và nhận được sản phẩm mới đánh giá được.
                </>
              )}
              {permission === "not-purchased" &&
                "Chỉ khách đã mua và nhận được sản phẩm này (đơn ở trạng thái “Đã giao hàng”) mới đánh giá được."}
              {permission === "reviewed" && "Bạn đã đánh giá sản phẩm này. Cảm ơn bạn!"}
            </p>
          )}

          {reviews.length > 0 && (
            <ul className="mt-6 divide-y divide-line">
              {reviews.map((review) => (
                <li
                  key={review.id}
                  className="py-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold text-navy">{review.userName}</span>
                    <StarRating value={review.rating} />
                    <span className="text-xs text-ink-muted">
                      {formatDateTime(review.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-primary">✓ Đã mua hàng</p>
                  {review.comment && (
                    <p className="mt-2 whitespace-pre-line leading-7 text-ink">
                      {review.comment}
                    </p>
                  )}
                  {review.reply && (
                    <div className="mt-3 rounded-lg border-l-4 border-primary bg-primary-soft/50 px-4 py-3">
                      <p className="text-xs font-bold text-primary">
                        Phản hồi của KhaiHoanShop ·{" "}
                        {formatDateTime(review.reply.createdAt)}
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-ink">
                        {review.reply.text}
                      </p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
