"use client";

import { useState } from "react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminTable from "@/components/admin/AdminTable";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Field from "@/components/ui/Field";
import { btnBase, btnPrimary } from "@/components/ui/buttons";
import { useOrders } from "@/context/OrderContext";
import { useToast } from "@/context/ToastContext";
import { useVouchers } from "@/context/VoucherContext";
import { formatDate, formatVND } from "@/lib/format";
import {
  FIRST_ORDER_CODE,
  FIRST_ORDER_PERCENT,
  VOUCHER_MAX,
  VOUCHER_MIN,
} from "@/lib/vouchers";

// Trang "Mã giảm giá": Admin thêm hoặc xóa mã giảm 20.000đ – 30.000đ.
// Mã giảm 30% cho đơn đầu tiên là mã hệ thống, luôn có và không xóa được.
export default function VouchersAdminView() {
  const { vouchers, addVoucher, deleteVoucher } = useVouchers();
  const { orders } = useOrders();
  const { showToast } = useToast();
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState(String(VOUCHER_MIN));
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  // Số đơn (không tính đơn đã hủy) đã dùng mỗi mã
  function usedCount(voucherCode: string) {
    return orders.filter(
      (order) => order.voucher === voucherCode && order.status !== "cancelled",
    ).length;
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const result = addVoucher(code, Number(amount));

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setError("");
    setCode("");
    setAmount(String(VOUCHER_MIN));
    showToast("Đã thêm mã giảm giá.");
  }

  return (
    <div>
      <AdminPageHeader
        title="Mã giảm giá"
        description={`Khách nhập mã ở trang thanh toán. Mã do Admin tạo giảm từ ${formatVND(VOUCHER_MIN)} đến ${formatVND(VOUCHER_MAX)} cho mỗi đơn.`}
      />

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mb-6 grid items-end gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-[1fr_220px_auto]"
      >
        <Field
          id="voucher-code"
          label="Mã giảm giá"
          value={code}
          placeholder="Ví dụ: GIAM25K"
          onChange={(value) => {
            setCode(value.toUpperCase());
            setError("");
          }}
        />
        <Field
          id="voucher-amount"
          label="Số tiền giảm (đ)"
          type="number"
          min={VOUCHER_MIN}
          value={amount}
          onChange={(value) => {
            setAmount(value);
            setError("");
          }}
        />
        <button
          type="submit"
          className={`${btnBase} ${btnPrimary}`}
        >
          + Thêm mã
        </button>
        {error && (
          <p
            role="alert"
            className="text-sm text-danger sm:col-span-3"
          >
            {error}
          </p>
        )}
      </form>

      <AdminTable
        columns={["Mã", "Ưu đãi", "Ngày tạo", "Đã dùng", ""]}
        rowCount={vouchers.length + 1}
      >
        <tr className="bg-primary-soft/40">
          <td className="whitespace-nowrap px-4 py-3 font-bold text-navy">
            {FIRST_ORDER_CODE}
          </td>
          <td className="px-4 py-3">
            Giảm {FIRST_ORDER_PERCENT}% cho đơn đầu tiên của tài khoản
          </td>
          <td className="px-4 py-3 text-ink-muted">Mã hệ thống</td>
          <td className="px-4 py-3">{usedCount(FIRST_ORDER_CODE)} đơn</td>
          <td className="px-4 py-3 text-xs text-ink-muted">Không xóa được</td>
        </tr>
        {vouchers.map((voucher) => (
          <tr key={voucher.code}>
            <td className="whitespace-nowrap px-4 py-3 font-bold text-navy">
              {voucher.code}
            </td>
            <td className="px-4 py-3">Giảm {formatVND(voucher.amount)}</td>
            <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
              {formatDate(voucher.createdAt)}
            </td>
            <td className="px-4 py-3">{usedCount(voucher.code)} đơn</td>
            <td className="px-4 py-3 text-right">
              <button
                type="button"
                onClick={() => setDeleting(voucher.code)}
                className="min-h-10 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-danger hover:bg-surface"
              >
                Xóa
              </button>
            </td>
          </tr>
        ))}
      </AdminTable>

      {deleting && (
        <ConfirmDialog
          title="Xóa mã giảm giá"
          message={`Xóa mã ${deleting}? Khách sẽ không dùng được mã này nữa. Đơn hàng đã đặt không bị ảnh hưởng.`}
          confirmLabel="Xóa"
          danger
          onConfirm={() => {
            deleteVoucher(deleting);
            setDeleting(null);
            showToast("Đã xóa mã giảm giá.");
          }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
