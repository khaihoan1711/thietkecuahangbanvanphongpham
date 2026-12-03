"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AddressFields from "@/components/account/AddressForm";
import BankTransferQR from "@/components/checkout/BankTransferQR";
import Field from "@/components/ui/Field";
import { btnBase, btnPrimary } from "@/components/ui/buttons";
import { useAuth } from "@/context/AuthContext";
import { ADMIN_CANNOT_BUY, useCart } from "@/context/CartContext";
import { useCatalog } from "@/context/CatalogContext";
import { useOrders } from "@/context/OrderContext";
import { useToast } from "@/context/ToastContext";
import { useVouchers } from "@/context/VoucherContext";
import { calculateTotals } from "@/data/cart";
import { isProvince } from "@/data/provinces";
import {
  ADDRESS_FIELDS,
  formatAddress,
  toShipping,
  validateAddress,
  type AddressErrors,
  type AddressForm,
} from "@/lib/address";
import { formatVND } from "@/lib/format";
import { cartKey } from "@/lib/product-options";
import { getCartLines, toOrderItems } from "@/lib/cart-lines";
import { isValidEmail } from "@/lib/validation";
import {
  applyVoucher,
  FIRST_ORDER_CODE,
  FIRST_ORDER_PERCENT,
  isFirstOrder,
} from "@/lib/vouchers";
import type { Order } from "@/types/store";

type Errors = AddressErrors & { email?: string };

const emptyAddress: AddressForm = {
  fullName: "",
  phone: "",
  province: "",
  ward: "",
  address: "",
};

// The cart only stores ids and quantities; the products come from the shared catalog.
export default function CheckoutView() {
  const { items, isReady, clearCart } = useCart();
  const { products } = useCatalog();
  const { currentUser, isAdmin, saveAddress } = useAuth();
  const { orders, placeOrder } = useOrders();
  const { vouchers } = useVouchers();
  const { showToast } = useToast();
  // Địa chỉ nhập tay: khách chưa đăng nhập, hoặc đã đăng nhập nhưng sổ địa chỉ còn trống
  const [form, setForm] = useState<AddressForm>(emptyAddress);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  // Địa chỉ được chọn trong sổ địa chỉ (null: địa chỉ mặc định)
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Mã giảm giá: chữ khách đang gõ, mã đã áp dụng và lỗi khi áp dụng
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [voucherError, setVoucherError] = useState("");
  const [payment, setPayment] = useState<"cod" | "bank">("cod");
  // Đơn hàng vừa đặt (sau khi đặt, giỏ hàng được làm trống)
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Người dùng đã đăng nhập: điền sẵn họ tên, số điện thoại và email của tài khoản.
  useEffect(() => {
    if (!currentUser) {
      return;
    }

    setForm((current) => ({
      ...current,
      fullName: current.fullName || currentUser.fullName,
      phone: current.phone || currentUser.phone,
    }));
    setEmail((current) => current || currentUser.email);
  }, [currentUser?.id]);

  // Wait for localStorage, otherwise the empty message would flash on every page load
  if (!isReady) {
    return <p className="py-16 text-ink-muted">Đang tải giỏ hàng…</p>;
  }

  // Tài khoản quản trị viên không được đặt hàng.
  if (isAdmin) {
    return (
      <div className="rounded-xl border border-line bg-white px-6 py-16 text-center">
        <p
          role="status"
          className="font-display text-2xl font-semibold text-navy"
        >
          {ADMIN_CANNOT_BUY}
        </p>
        <Link
          href="/quan-tri"
          className={`${btnBase} ${btnPrimary} mt-6`}
        >
          Về trang quản trị
        </Link>
      </div>
    );
  }

  // Join each cart line with its product. Ids that no longer exist are skipped.
  const lines = getCartLines(items, products);

  if (placedOrder && lines.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-white px-6 py-16 text-center">
        <p
          role="status"
          className="font-display text-2xl font-semibold text-primary"
        >
          Đặt hàng thành công! Cảm ơn bạn đã mua sắm tại KhaiHoanShop.
        </p>
        <p className="mt-2 text-ink-muted">
          Mã đơn hàng của bạn là <strong className="text-ink">{placedOrder.id}</strong>.
        </p>
        {placedOrder.payment === "bank" && (
          <div className="mx-auto mt-6 max-w-xl text-left">
            <BankTransferQR
              amount={placedOrder.total}
              orderId={placedOrder.id}
            />
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {currentUser && (
            <Link
              href="/tai-khoan?tab=orders"
              className={`${btnBase} ${btnPrimary}`}
            >
              Xem đơn hàng của tôi
            </Link>
          )}
          <Link
            href="/san-pham"
            className={`${btnBase} border-primary bg-white text-primary hover:bg-primary-soft`}
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface px-6 py-16 text-center">
        <p className="font-display text-2xl font-semibold text-ink">
          Giỏ hàng của bạn đang trống
        </p>
        <Link
          href="/san-pham"
          className={`${btnBase} ${btnPrimary} mt-6`}
        >
          Tiếp tục mua sắm
        </Link>
      </div>
    );
  }

  const itemsTotal = lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  );
  // Tính lại mã đã áp dụng mỗi lần vẽ, vì giỏ hàng hoặc tài khoản có thể đã thay đổi.
  const voucher = appliedCode
    ? applyVoucher(appliedCode, itemsTotal, vouchers, currentUser, orders)
    : null;
  const { subtotal, shipping, discount, total } = calculateTotals(
    itemsTotal,
    voucher?.ok ? voucher.discount : 0,
  );
  // Gợi ý mã đơn đầu tiên: khách chưa đăng nhập, hoặc tài khoản chưa có đơn nào.
  const showFirstOrderHint = !currentUser || isFirstOrder(currentUser, orders);

  // Áp dụng một mã (khách gõ, hoặc bấm "Dùng mã này").
  function applyCode(code: string) {
    const result = applyVoucher(code, itemsTotal, vouchers, currentUser, orders);

    if (!result.ok) {
      setVoucherError(result.message);
      return;
    }

    setAppliedCode(result.code);
    setVoucherInput(result.code);
    setVoucherError("");
    showToast(`Đã áp dụng mã ${result.code}: ${result.description}.`);
  }

  // Sổ địa chỉ của tài khoản. Địa chỉ có tỉnh cũ (trước sáp nhập) phải sửa lại mới chọn được.
  const savedAddresses = currentUser?.addresses ?? [];
  const usableAddresses = savedAddresses.filter((item) => isProvince(item.province));
  const useSavedAddress = Boolean(currentUser) && savedAddresses.length > 0;
  const chosenAddress =
    usableAddresses.find((item) => item.id === selectedId) ?? usableAddresses[0];

  function handleAddressChange(field: keyof AddressForm, value: string) {
    setForm({ ...form, [field]: value });
    // Bỏ lỗi của ô ngay khi khách sửa ô đó
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    // Mã đã áp dụng nhưng không còn hợp lệ (ví dụ vừa đăng xuất): không cho đặt hàng.
    if (voucher && !voucher.ok) {
      setVoucherError(voucher.message);
      document.getElementById("voucher-code")?.focus();
      return;
    }

    let customer: Order["customer"];
    let shippingAddress: Order["shipping"];

    if (useSavedAddress) {
      if (!chosenAddress) {
        showToast("Vui lòng cập nhật lại tỉnh / thành phố trong sổ địa chỉ.", "error");
        return;
      }

      customer = {
        fullName: chosenAddress.fullName,
        phone: chosenAddress.phone,
        email: currentUser!.email,
      };
      shippingAddress = toShipping(chosenAddress);
    } else {
      const newErrors: Errors = validateAddress(form);

      // Khách đã đăng nhập dùng email của tài khoản, khách vãng lai phải nhập email.
      if (!currentUser) {
        if (!email.trim()) newErrors.email = "Vui lòng nhập email";
        else if (!isValidEmail(email))
          newErrors.email = "Email phải là địa chỉ Gmail (ví dụ: ten@gmail.com)";
      }

      setErrors(newErrors);

      const firstInvalid = [...ADDRESS_FIELDS, "email" as const].find(
        (field) => newErrors[field],
      );

      if (firstInvalid) {
        document.getElementById(`checkout-${firstInvalid}`)?.focus();
        return;
      }

      customer = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: (currentUser?.email ?? email).trim().toLowerCase(),
      };
      shippingAddress = {
        province: form.province,
        ward: form.ward.trim(),
        address: form.address.trim(),
      };

      // Khách đã đăng nhập nhưng sổ địa chỉ trống: lưu địa chỉ này làm địa chỉ đầu tiên.
      if (currentUser) {
        saveAddress(form);
      }
    }

    // Tạo đơn hàng (lưu trong LocalStorage) rồi làm trống giỏ hàng.
    const order = placeOrder({
      userId: currentUser?.id ?? null,
      customer,
      shipping: shippingAddress,
      note: note.trim(),
      payment,
      items: toOrderItems(lines),
      subtotal,
      shippingFee: shipping,
      discount,
      voucher: voucher?.ok ? voucher.code : undefined,
      total,
    });

    clearCart();
    setPlacedOrder(order);
    showToast(`Đặt hàng thành công. Mã đơn: ${order.id}`);
  }

  const paymentOptions = [
    { value: "cod", label: "Thanh toán khi nhận hàng (COD)" },
    { value: "bank", label: "Chuyển khoản ngân hàng" },
  ] as const;

  const summaryRows = [
    { label: "Tạm tính", value: formatVND(subtotal) },
    { label: "Phí vận chuyển", value: formatVND(shipping) },
    // Chỉ hiện dòng giảm giá khi có mã hợp lệ
    ...(discount > 0
      ? [{ label: `Giảm giá (${appliedCode})`, value: `−${formatVND(discount)}` }]
      : []),
  ];

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="grid items-start gap-8 lg:grid-cols-[1fr_400px]"
    >
      <div className="space-y-8">
        <section
          aria-labelledby="shipping-title"
          className="rounded-xl border border-line bg-white p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="shipping-title"
              className="font-display text-2xl font-semibold text-ink"
            >
              Thông tin giao hàng
            </h2>
            {useSavedAddress && (
              <Link
                href="/tai-khoan?tab=address"
                className="text-sm font-semibold text-primary hover:underline"
              >
                Quản lý sổ địa chỉ
              </Link>
            )}
          </div>

          {useSavedAddress ? (
            <fieldset className="mt-5">
              <legend className="mb-3 text-ink-muted">
                Chọn địa chỉ nhận hàng. Muốn đổi thông tin, hãy sửa trong sổ địa chỉ.
              </legend>
              <div className="space-y-3">
                {savedAddresses.map((item) => {
                  const usable = isProvince(item.province);
                  const checked = usable && item.id === chosenAddress?.id;

                  return (
                    <label
                      key={item.id}
                      className={`flex gap-3 rounded-xl border p-4 ${
                        checked ? "border-primary bg-primary-soft/40" : "border-line"
                      } ${usable ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
                    >
                      <input
                        type="radio"
                        name="shipping-address"
                        value={item.id}
                        checked={checked}
                        disabled={!usable}
                        onChange={() => setSelectedId(item.id)}
                        className="mt-1 h-5 w-5 shrink-0 accent-primary"
                      />
                      <span className="min-w-0">
                        <span className="font-semibold text-ink">{item.fullName}</span>
                        <span className="text-ink-muted"> · {item.phone}</span>
                        <span className="mt-1 block text-sm text-ink">
                          {formatAddress(item)}
                        </span>
                        {!usable && (
                          <span className="mt-1 block text-sm font-semibold text-danger">
                            Tỉnh / thành phố cũ: cần sửa trong sổ địa chỉ trước khi
                            dùng.
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-ink-muted">
                Email nhận thông báo: <strong>{currentUser?.email}</strong>
              </p>
            </fieldset>
          ) : (
            <div className="mt-6 space-y-5">
              {currentUser && (
                <p className="rounded-lg bg-primary-soft px-4 py-3 text-sm text-primary">
                  Bạn chưa có địa chỉ trong sổ địa chỉ. Địa chỉ nhập dưới đây sẽ được
                  lưu lại cho lần mua sau.
                </p>
              )}
              <AddressFields
                idPrefix="checkout"
                values={form}
                errors={errors}
                onChange={handleAddressChange}
              />
              {!currentUser && (
                <Field
                  id="checkout-email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  error={errors.email}
                  onChange={(value) => {
                    setEmail(value);
                    if (errors.email) setErrors({ ...errors, email: undefined });
                  }}
                />
              )}
            </div>
          )}

          <div className="mt-5">
            <label
              htmlFor="note"
              className="mb-2 block font-medium text-ink"
            >
              Ghi chú đơn hàng{" "}
              <span className="font-normal text-ink-muted">(không bắt buộc)</span>
            </label>
            <textarea
              id="note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="w-full rounded-lg border border-line bg-white px-4 py-3 text-ink transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary-soft"
            />
          </div>
        </section>

        <fieldset className="m-0 rounded-xl border border-line bg-white p-6">
          <legend className="float-left mb-4 w-full p-0 font-display text-2xl font-semibold text-ink">
            Phương thức thanh toán
          </legend>
          <div className="clear-both space-y-1">
            {paymentOptions.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-3 text-ink"
              >
                <input
                  type="radio"
                  name="payment"
                  value={option.value}
                  checked={payment === option.value}
                  onChange={() => setPayment(option.value)}
                  className="h-5 w-5 shrink-0 cursor-pointer accent-primary"
                />
                {option.label}
              </label>
            ))}
          </div>
          {payment === "bank" && <BankTransferQR amount={total} />}
        </fieldset>

        {showFirstOrderHint && appliedCode !== FIRST_ORDER_CODE && (
          <div className="flex flex-col gap-3 rounded-xl border border-dashed border-primary bg-primary-soft/50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-bold text-navy">
                🎁 Ưu đãi đơn đầu tiên: giảm {FIRST_ORDER_PERCENT}%
              </p>
              <p className="text-sm text-ink-muted">
                Nhập mã <strong className="text-primary">{FIRST_ORDER_CODE}</strong>{" "}
                {currentUser
                  ? "cho đơn hàng đầu tiên của tài khoản."
                  : "— cần đăng nhập, áp dụng cho đơn đầu tiên của tài khoản."}
              </p>
            </div>
            {currentUser ? (
              <button
                type="button"
                onClick={() => applyCode(FIRST_ORDER_CODE)}
                className={`${btnBase} ${btnPrimary} shrink-0`}
              >
                Dùng mã này
              </button>
            ) : (
              <Link
                href="/dang-nhap?next=/thanh-toan"
                className={`${btnBase} shrink-0 border-primary bg-white text-primary hover:bg-primary-soft`}
              >
                Đăng nhập
              </Link>
            )}
          </div>
        )}
      </div>

      <aside
        aria-label="Đơn hàng của bạn"
        className="rounded-xl border border-line bg-white p-6"
      >
        <h2 className="font-display text-2xl font-semibold text-ink">
          Đơn hàng của bạn
        </h2>

        <ul className="mt-4 divide-y divide-line">
          {lines.map((line) => (
            <li
              key={cartKey(line.item)}
              className="flex justify-between gap-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-ink">{line.product.name}</p>
                <p className="text-sm text-ink-muted">
                  {line.product.pack} · Số lượng: {line.quantity}
                </p>
              </div>
              <span className="whitespace-nowrap font-medium text-ink">
                {formatVND(line.product.price * line.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-2 border-t border-line pt-4">
          <label
            htmlFor="voucher-code"
            className="mb-2 block font-medium text-ink"
          >
            Mã giảm giá
          </label>
          <div className="flex gap-2">
            <input
              id="voucher-code"
              value={voucherInput}
              onChange={(event) => {
                setVoucherInput(event.target.value.toUpperCase());
                setVoucherError("");
              }}
              onKeyDown={(event) => {
                // Enter trong ô mã chỉ áp dụng mã, không gửi đơn hàng
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyCode(voucherInput);
                }
              }}
              placeholder="Nhập mã"
              aria-invalid={voucherError ? true : undefined}
              aria-describedby={voucherError ? "voucher-error" : undefined}
              className={`h-11 min-w-0 flex-1 rounded-lg border bg-white px-3 uppercase text-ink focus:outline-none focus:ring-[3px] ${
                voucherError
                  ? "border-danger focus:ring-danger/20"
                  : "border-line focus:border-primary focus:ring-primary-soft"
              }`}
            />
            {appliedCode ? (
              <button
                type="button"
                onClick={() => {
                  setAppliedCode(null);
                  setVoucherInput("");
                  setVoucherError("");
                }}
                className="h-11 shrink-0 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-surface"
              >
                Bỏ mã
              </button>
            ) : (
              <button
                type="button"
                onClick={() => applyCode(voucherInput)}
                className="h-11 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Áp dụng
              </button>
            )}
          </div>
          {voucherError && (
            <p
              id="voucher-error"
              role="alert"
              className="mt-1.5 text-sm text-danger"
            >
              {voucherError}
            </p>
          )}
          {voucher?.ok && (
            <p className="mt-1.5 text-sm font-medium text-primary">
              Đã áp dụng {voucher.code}: {voucher.description}
            </p>
          )}
        </div>

        <dl className="mt-4 space-y-3 border-t border-line pt-4">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="flex justify-between gap-4"
            >
              <dt className="text-ink-muted">{row.label}</dt>
              <dd className="font-medium text-ink">{row.value}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t border-line pt-4">
            <dt className="text-lg font-semibold text-ink">Tổng cộng</dt>
            <dd className="text-2xl font-bold text-primary">{formatVND(total)}</dd>
          </div>
        </dl>

        <button
          type="submit"
          className={`${btnBase} ${btnPrimary} mt-6 w-full`}
        >
          Đặt hàng
        </button>

        {Object.values(errors).some(Boolean) && (
          <p
            role="alert"
            className="mt-4 text-sm text-danger"
          >
            Vui lòng kiểm tra lại các thông tin được đánh dấu.
          </p>
        )}
        <Link
          href="/gio-hang"
          className="mt-4 block text-center text-sm font-medium text-primary underline underline-offset-4"
        >
          Quay lại giỏ hàng
        </Link>
      </aside>
    </form>
  );
}
