"use client";

import Link from "next/link";
import AddToCartButton from "@/components/product/AddToCartButton";
import CategoryBadge from "@/components/product/CategoryBadge";
import FavoriteButton from "@/components/product/FavoriteButton";
import StarRating from "@/components/product/StarRating";
import { useReviews } from "@/context/ReviewContext";
import { formatVND } from "@/lib/format";
import type { Product } from "@/types/product";

export default function ProductCard({ product }: { product: Product }) {
  const { getRating, getSold, getRank } = useReviews();
  const rank = getRank(product.id);
  const rating = getRating(product.id);
  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  const detailUrl = `/san-pham/${product.id}`;

  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white transition duration-200 hover:-translate-y-1 hover:shadow-card">
      <div className="relative overflow-hidden bg-surface">
        <Link
          href={detailUrl}
          className="block"
        >
          <img
            src={product.image}
            alt={product.alt}
            loading="lazy"
            className="aspect-square w-full object-contain bg-white transition-transform duration-300 group-hover:scale-[1.035]"
          />
        </Link>
        <CategoryBadge
          category={product.category}
          className="absolute left-3 top-3 bg-white/95 shadow-soft"
        />
        <FavoriteButton
          productId={product.id}
          productName={product.name}
          className="absolute right-3 top-3"
        />
        {product.isNew && (
          <span className="absolute right-3 top-14 rounded-full bg-navy px-2.5 py-1 text-xs font-bold text-white">
            MỚI
          </span>
        )}
        {discount > 0 && (
          <span className="absolute bottom-3 left-3 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-white">
            -{discount}%
          </span>
        )}
        {rank > 0 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-yellow px-2.5 py-1 text-xs font-bold text-ink">
            Top {rank}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
          {product.brand} · {product.sku}
        </p>
        <h3 className="mt-2 min-h-[52px] text-base font-semibold leading-snug text-ink">
          <Link
            href={detailUrl}
            className="hover:text-primary"
          >
            {product.name}
          </Link>
        </h3>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-sm text-ink-muted">
          <span className="min-w-0 truncate">{product.pack}</span>
          <span className="shrink-0 text-xs">
            Đã bán {getSold(product.id).toLocaleString("vi-VN")}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="whitespace-nowrap text-xl font-bold text-primary">
            {formatVND(product.price)}
          </span>
          {product.oldPrice && (
            <span className="whitespace-nowrap text-sm text-ink-muted line-through">
              {formatVND(product.oldPrice)}
            </span>
          )}
        </div>

        <div
          className="mb-4 mt-2 flex items-center justify-center gap-1.5 text-xs text-ink-muted"
          title={
            rating.count
              ? `${rating.average.toLocaleString("vi-VN")}/5 từ ${rating.count} đánh giá`
              : "Chưa có đánh giá"
          }
        >
          {rating.count > 0 && (
            <span className="font-semibold text-ink">
              {rating.average.toLocaleString("vi-VN")}
            </span>
          )}
          <StarRating value={rating.average} />
          <span>({rating.count})</span>
        </div>

        <AddToCartButton
          productId={product.id}
          soldOut={product.stock === 0}
        />
      </div>
    </article>
  );
}
