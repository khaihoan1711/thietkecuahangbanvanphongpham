"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StarRating from "@/components/product/StarRating";
import Icon from "@/components/ui/Icon";
import { useCart } from "@/context/CartContext";
import { useReviews } from "@/context/ReviewContext";
import { formatVND } from "@/lib/format";
import { cartKey, maxCartQuantity, selectedProduct } from "@/lib/product-options";
import type { Product } from "@/types/product";

// Phần trên của trang chi tiết sản phẩm, dùng chung cho mọi sản phẩm:
// ảnh, giá, chọn quy cách (nếu có), chọn màu (nếu có), số lượng, Mua ngay / Thêm vào giỏ.
export default function ProductDetailMain({
  product,
  categoryLabel,
}: {
  product: Product;
  categoryLabel: string;
}) {
  const router = useRouter();
  const { items, addToCart, isReady } = useCart();
  const { getRating, getSold } = useReviews();
  const rating = getRating(product.id);
  const [unitId, setUnitId] = useState(product.units?.[0]?.id);
  const [colorId, setColorId] = useState(product.colors?.[0]?.id);
  const selected = selectedProduct(product, { unitId, colorId });
  const images = Array.from(
    new Set([
      product.image,
      ...(product.images ?? []),
      ...(product.colors ?? []).map((color) => color.image),
    ]),
  );
  const [image, setImage] = useState(selected.image);
  const [quantity, setQuantity] = useState("1");
  const [message, setMessage] = useState("");

  // Số lượng còn chọn được của đúng quy cách và màu này (trừ phần đã có trong giỏ).
  const key = cartKey({ productId: product.id, unitId, colorId });
  const inCart = items.find((item) => cartKey(item) === key)?.quantity ?? 0;
  const available = maxCartQuantity(product, items, { unitId, colorId }) - inCart;
  const soldOut = product.stock === 0;
  const limit = Math.max(1, available);
  const clean = (value: string | number) =>
    Math.max(1, Math.min(limit, Math.floor(Number(value)) || 1));
  const discount = selected.oldPrice
    ? Math.round((1 - selected.price / selected.oldPrice) * 100)
    : 0;
  const colorName = product.colors?.find((color) => color.id === colorId)?.label;

  function resetQuantity() {
    setQuantity("1");
    setMessage("");
  }

  // Bấm ảnh riêng của một màu thì chọn luôn màu đó
  // (nhiều màu dùng chung ảnh chính thì giữ nguyên màu đang chọn).
  function chooseImage(next: string) {
    setImage(next);
    const colors = (product.colors ?? []).filter((value) => value.image === next);
    if (colors.length === 1) setColorId(colors[0].id);
    resetQuantity();
  }

  function purchase(buyNow: boolean) {
    if (!isReady || available < 1) return;
    const amount = clean(quantity);
    if (!addToCart(product.id, amount, { unitId, colorId })) return;
    resetQuantity();
    setMessage(`Đã thêm ${amount} ${selected.pack.toLowerCase()} vào giỏ hàng.`);
    if (buyNow) router.push("/thanh-toan");
  }

  const optionButton = (active: boolean) =>
    `rounded-lg border px-4 py-2 text-sm font-semibold ${
      active
        ? "border-primary bg-primary-soft text-primary"
        : "border-line bg-white text-ink hover:border-primary"
    }`;

  return (
    <div className="mx-auto grid max-w-container items-start gap-8 px-4 md:grid-cols-2 md:px-6 lg:gap-14 lg:px-8">
      <div>
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-line bg-white p-5 md:p-8">
          <img
            src={image}
            alt={product.alt}
            className="h-full w-full object-contain"
          />
          {images.length > 1 &&
            [-1, 1].map((direction) => (
              <button
                key={direction}
                type="button"
                aria-label={direction < 0 ? "Ảnh trước" : "Ảnh tiếp theo"}
                onClick={() =>
                  chooseImage(
                    images[
                      (images.indexOf(image) + direction + images.length) %
                        images.length
                    ],
                  )
                }
                className={`absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-2xl text-ink shadow-soft hover:bg-primary-soft ${direction < 0 ? "left-3" : "right-3"}`}
              >
                {direction < 0 ? "‹" : "›"}
              </button>
            ))}
        </div>
        <div
          className="mt-4 flex gap-3 overflow-x-auto pb-2"
          aria-label="Ảnh sản phẩm"
        >
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={image === src}
              onClick={() => chooseImage(src)}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-white p-1 ${image === src ? "border-primary" : "border-line"}`}
            >
              <img
                src={src}
                alt={`${product.name} — ảnh ${index + 1}`}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      </div>

      <div className="min-w-0 py-2 lg:py-5">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          KhaiHoan Stationery · {product.sku}
        </p>
        <h1 className="mt-3 text-3xl font-bold leading-tight text-navy md:text-4xl">
          {product.name}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
          <a
            href="#danh-gia"
            className="flex items-center gap-2 hover:text-primary"
          >
            {rating.count > 0 && (
              <span className="font-semibold text-navy">
                {rating.average.toLocaleString("vi-VN")}
              </span>
            )}
            <StarRating value={rating.average} />
            <span className="underline-offset-2 hover:underline">
              {rating.count ? `${rating.count} đánh giá` : "Chưa có đánh giá"}
            </span>
          </a>
          <span
            aria-hidden="true"
            className="text-line"
          >
            |
          </span>
          <span>Đã bán {getSold(product.id).toLocaleString("vi-VN")}</span>
        </div>
        <div
          className="mt-6 flex flex-wrap items-baseline gap-3"
          aria-live="polite"
        >
          <span className="text-4xl font-bold text-primary">
            {formatVND(selected.price)}
          </span>
          {selected.oldPrice && (
            <del className="text-lg text-ink-muted">{formatVND(selected.oldPrice)}</del>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-bold text-primary">
              Giảm {discount}%
            </span>
          )}
        </div>
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 border-y border-line py-4 text-sm">
          <p>
            <span className="text-ink-muted">Thương hiệu: </span>
            {product.brand}
          </p>
          <p>
            <span className="text-ink-muted">Quy cách: </span>
            {product.units ? selected.pack.split(" · ")[0] : product.pack}
          </p>
          <p>
            <span className="text-ink-muted">Tình trạng: </span>
            <span
              className={
                soldOut ? "font-semibold text-danger" : "font-semibold text-primary"
              }
            >
              {soldOut ? "Hết hàng" : "Còn hàng"}
            </span>
          </p>
        </div>
        <p className="mt-6 leading-8 text-ink-muted">{product.shortDescription}</p>

        {!!product.units?.length && (
          <fieldset className="mt-6 flex flex-wrap items-center gap-3">
            <legend className="mb-3 text-sm font-semibold text-navy">Quy cách</legend>
            {product.units.map((unit) => (
              <button
                key={unit.id}
                type="button"
                aria-pressed={unitId === unit.id}
                onClick={() => {
                  setUnitId(unit.id);
                  resetQuantity();
                }}
                className={optionButton(unitId === unit.id)}
              >
                {unit.label}
              </button>
            ))}
          </fieldset>
        )}

        {!!product.colors?.length && (
          <fieldset className="mt-6">
            <legend className="mb-3 text-sm font-semibold text-navy">
              Màu sắc: <span className="font-normal text-ink">{colorName}</span>
            </legend>
            <div className="flex flex-wrap gap-3">
              {product.colors.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  title={color.label}
                  aria-label={`Màu ${color.label}`}
                  aria-pressed={colorId === color.id}
                  onClick={() => {
                    setColorId(color.id);
                    setImage(color.image);
                    resetQuantity();
                  }}
                  style={{ backgroundColor: color.hex }}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                    colorId === color.id
                      ? "border-white ring-2 ring-primary"
                      : "border-line hover:ring-2 hover:ring-primary-soft"
                  }`}
                >
                  {colorId === color.id && (
                    <span
                      aria-hidden="true"
                      className="rounded-full bg-black/45 px-1 text-xs text-white"
                    >
                      ✓
                    </span>
                  )}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-7">
          <label
            htmlFor="quantity"
            className="mb-3 block text-sm font-semibold text-navy"
          >
            Số lượng
          </label>
          <div className="inline-flex overflow-hidden rounded-lg border border-line bg-white">
            <button
              type="button"
              aria-label="Giảm số lượng"
              disabled={clean(quantity) <= 1}
              onClick={() => setQuantity(String(clean(Number(quantity) - 1)))}
              className="h-12 w-12 text-xl disabled:opacity-30"
            >
              −
            </button>
            <input
              id="quantity"
              type="number"
              min={1}
              max={limit}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              onBlur={() => setQuantity(String(clean(quantity)))}
              className="h-12 w-20 border-x border-line text-center text-navy"
            />
            <button
              type="button"
              aria-label="Tăng số lượng"
              disabled={clean(quantity) >= limit}
              onClick={() => setQuantity(String(clean(Number(quantity) + 1)))}
              className="h-12 w-12 text-xl disabled:opacity-30"
            >
              +
            </button>
          </div>
          {product.stock !== undefined && (
            <p className="mt-2 text-sm text-ink-muted">
              {available <= 0 && !soldOut
                ? "Bạn đã chọn hết số lượng có sẵn."
                : `Còn ${product.stock} sản phẩm trong kho`}
            </p>
          )}
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={!isReady || available <= 0}
            onClick={() => purchase(true)}
            className="flex min-h-12 items-center justify-center rounded-full bg-primary px-5 font-bold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {soldOut ? "HẾT HÀNG" : "MUA NGAY"}
          </button>
          <button
            type="button"
            disabled={!isReady || available <= 0}
            onClick={() => purchase(false)}
            className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary bg-white px-5 font-bold text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon
              name="bag"
              size={19}
            />{" "}
            Thêm vào giỏ
          </button>
        </div>
        <p
          role="status"
          className="mt-3 min-h-6 text-sm text-primary"
        >
          {message}
        </p>
        <Link
          href={`/danh-muc/${product.category}`}
          className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
        >
          ← Xem thêm {categoryLabel.toLowerCase()}
        </Link>
      </div>
    </div>
  );
}
