"use client";

import { useState } from "react";
import Link from "next/link";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import StarRating from "@/components/product/StarRating";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { btnBase, btnPrimary } from "@/components/ui/buttons";
import { useCatalog } from "@/context/CatalogContext";
import { useReviews } from "@/context/ReviewContext";
import { useToast } from "@/context/ToastContext";
import { formatDateTime } from "@/lib/format";
import { REVIEW_MAX_LENGTH } from "@/lib/reviews";
import { simplify } from "@/lib/slug";

const filterStyle =
  "h-11 rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary-soft";

type ReplyFilter = "all" | "unreplied" | "replied";

// Hộp thoại xác nhận đang mở: xóa cả đánh giá hoặc chỉ xóa phản hồi.
type Confirming = { kind: "review" | "reply"; id: string } | null;

// Trang "Đánh giá": Admin xem đánh giá của khách, trả lời, sửa / xóa phản hồi, xóa đánh giá.
export default function ReviewsAdminView() {
  const { reviews, replyReview, removeReply, deleteReview } = useReviews();
  const { getProduct } = useCatalog();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [stars, setStars] = useState("all");
  const [replyFilter, setReplyFilter] = useState<ReplyFilter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<Confirming>(null);

  const productName = (id: string) => getProduct(id)?.name ?? "Sản phẩm đã xóa";
  const needle = simplify(search.trim());
  const visible = reviews
    .filter(
      (review) =>
        (!needle ||
          simplify(
            `${productName(review.productId)} ${review.userName} ${review.comment}`,
          ).includes(needle)) &&
        (stars === "all" || review.rating === Number(stars)) &&
        (replyFilter === "all" ||
          (replyFilter === "replied") === Boolean(review.reply)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unreplied = reviews.filter((review) => !review.reply).length;
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  function startReply(id: string, current = "") {
    setEditingId(id);
    setDraft(current);
    setError("");
  }

  function saveReply(event: React.FormEvent) {
    event.preventDefault();

    if (!editingId) {
      return;
    }

    const result = replyReview(editingId, draft);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setEditingId(null);
    showToast("Đã lưu phản hồi.");
  }

  return (
    <div>
      <AdminPageHeader
        title="Đánh giá sản phẩm"
        description="Đánh giá của khách đã nhận hàng. Admin có thể trả lời, sửa phản hồi hoặc xóa đánh giá."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Tổng số đánh giá", reviews.length.toLocaleString("vi-VN")],
          [
            "Điểm trung bình",
            reviews.length
              ? `${(Math.round(average * 10) / 10).toLocaleString("vi-VN")} / 5`
              : "—",
          ],
          ["Chưa trả lời", unreplied.toLocaleString("vi-VN")],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-line bg-white p-4"
          >
            <p className="text-sm text-ink-muted">{label}</p>
            <p className="mt-1 text-2xl font-bold text-navy">{value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Tìm đánh giá"
          placeholder="Tìm theo sản phẩm, tên khách, nội dung..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={`${filterStyle} min-w-[220px] flex-1`}
        />
        <select
          aria-label="Lọc theo số sao"
          value={stars}
          onChange={(event) => setStars(event.target.value)}
          className={filterStyle}
        >
          <option value="all">Tất cả số sao</option>
          {[5, 4, 3, 2, 1].map((star) => (
            <option
              key={star}
              value={star}
            >
              {star} sao
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc theo phản hồi"
          value={replyFilter}
          onChange={(event) => setReplyFilter(event.target.value as ReplyFilter)}
          className={filterStyle}
        >
          <option value="all">Tất cả phản hồi</option>
          <option value="unreplied">Chưa trả lời</option>
          <option value="replied">Đã trả lời</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-ink-muted">
        Hiển thị <strong className="text-ink">{visible.length}</strong> /{" "}
        {reviews.length} đánh giá
      </p>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-line bg-white p-8 text-center text-ink-muted">
          Không có đánh giá nào.
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((review) => {
            const product = getProduct(review.productId);
            const editing = editingId === review.id;

            return (
              <li
                key={review.id}
                className="rounded-xl border border-line bg-white p-4 md:p-5"
              >
                <div className="flex flex-wrap items-start gap-3">
                  {product && (
                    <img
                      src={product.image}
                      alt=""
                      className="h-14 w-14 shrink-0 rounded-lg border border-line bg-white object-contain"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    {product ? (
                      <Link
                        href={`/san-pham/${product.id}#danh-gia`}
                        className="font-semibold text-navy hover:text-primary"
                      >
                        {product.name}
                      </Link>
                    ) : (
                      <p className="font-semibold text-ink-muted">Sản phẩm đã xóa</p>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-semibold text-ink">{review.userName}</span>
                      <StarRating value={review.rating} />
                      <span className="text-xs text-ink-muted">
                        {formatDateTime(review.createdAt)}
                      </span>
                      {!review.reply && (
                        <span className="rounded-full bg-yellow-soft px-2 py-0.5 text-xs font-bold text-ink">
                          Chưa trả lời
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-line leading-7 text-ink">
                  {review.comment || (
                    <span className="italic text-ink-muted">(Khách chỉ chấm sao)</span>
                  )}
                </p>

                {review.reply && !editing && (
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

                {editing ? (
                  <form
                    noValidate
                    onSubmit={saveReply}
                    className="mt-3"
                  >
                    <label
                      htmlFor={`reply-${review.id}`}
                      className="text-sm font-semibold text-navy"
                    >
                      Phản hồi của cửa hàng
                    </label>
                    <textarea
                      id={`reply-${review.id}`}
                      rows={3}
                      maxLength={REVIEW_MAX_LENGTH}
                      value={draft}
                      autoFocus
                      onChange={(event) => {
                        setDraft(event.target.value);
                        setError("");
                      }}
                      placeholder="Cảm ơn bạn đã tin tưởng KhaiHoanShop…"
                      className="mt-2 w-full rounded-lg border border-line px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                    />
                    {error && (
                      <p
                        role="alert"
                        className="mt-1 text-sm text-danger"
                      >
                        {error}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="submit"
                        className={`${btnBase} ${btnPrimary}`}
                      >
                        Lưu phản hồi
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-11 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-surface"
                      >
                        Hủy
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startReply(review.id, review.reply?.text)}
                      className="min-h-10 rounded-lg border border-primary bg-white px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
                    >
                      {review.reply ? "Sửa phản hồi" : "Trả lời"}
                    </button>
                    {review.reply && (
                      <button
                        type="button"
                        onClick={() => setConfirming({ kind: "reply", id: review.id })}
                        className="min-h-10 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-surface"
                      >
                        Xóa phản hồi
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirming({ kind: "review", id: review.id })}
                      className="min-h-10 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-danger hover:bg-surface"
                    >
                      Xóa đánh giá
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {confirming && (
        <ConfirmDialog
          title={confirming.kind === "review" ? "Xóa đánh giá" : "Xóa phản hồi"}
          message={
            confirming.kind === "review"
              ? "Xóa đánh giá này? Đánh giá sẽ biến mất khỏi trang sản phẩm và điểm trung bình được tính lại."
              : "Xóa phản hồi của cửa hàng cho đánh giá này?"
          }
          confirmLabel="Xóa"
          danger
          onConfirm={() => {
            if (confirming.kind === "review") {
              deleteReview(confirming.id);
              showToast("Đã xóa đánh giá.");
            } else {
              removeReply(confirming.id);
              showToast("Đã xóa phản hồi.");
            }

            if (editingId === confirming.id) {
              setEditingId(null);
            }

            setConfirming(null);
          }}
          onCancel={() => setConfirming(null)}
        />
      )}
    </div>
  );
}
