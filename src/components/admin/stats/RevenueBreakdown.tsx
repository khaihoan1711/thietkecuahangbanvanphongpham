"use client";

import { useState } from "react";
import AdminTable from "@/components/admin/AdminTable";
import RevenueBars, {
  PAID_COLOR,
  PENDING_COLOR,
  type RevenueKind,
} from "@/components/admin/stats/RevenueBars";
import { formatVND } from "@/lib/format";
import { getRevenueSeries, type RevenueUnit } from "@/lib/stats";
import type { Order } from "@/types/store";

const UNITS: { value: RevenueUnit; label: string }[] = [
  { value: "month", label: "Theo tháng" },
  { value: "day", label: "Theo ngày" },
];

const KINDS: { value: RevenueKind; label: string }[] = [
  { value: "both", label: "Cả hai" },
  { value: "paid", label: "Đã thu" },
  { value: "pending", label: "Đang chờ thu" },
];

// Nhóm nút chọn một trong nhiều giá trị.
function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-lg border border-line bg-surface p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-9 rounded-md px-3 text-sm font-semibold ${
            option.value === value
              ? "bg-primary text-white"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

// Doanh thu hai loại (đã thu, đang chờ thu) theo tháng hoặc theo ngày: biểu đồ và bảng số liệu.
export default function RevenueBreakdown({
  orders,
  start,
  end,
}: {
  orders: Order[];
  start: Date | null;
  end: Date | null;
}) {
  const [unit, setUnit] = useState<RevenueUnit>("month");
  const [kind, setKind] = useState<RevenueKind>("both");

  const data = getRevenueSeries(orders, unit, start, end);
  // Bảng: chỉ các tháng / ngày có đơn, mới nhất đứng đầu.
  const rows = data.filter((item) => item.paidCount + item.pendingCount > 0).reverse();
  const total = (pick: (item: (typeof data)[number]) => number) =>
    data.reduce((sum, item) => sum + pick(item), 0);

  return (
    <section className="mt-6 rounded-xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-navy">
            Doanh thu {unit === "month" ? "theo tháng" : "theo ngày"}
          </h3>
          <p className="text-sm text-ink-muted">Tính theo ngày khách đặt hàng</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Segmented
            label="Loại doanh thu"
            options={KINDS}
            value={kind}
            onChange={setKind}
          />
          <Segmented
            label="Xem theo"
            options={UNITS}
            value={unit}
            onChange={setUnit}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-muted">
          Không có đơn hàng nào trong giai đoạn này.
        </p>
      ) : (
        <>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink">
            {kind !== "pending" && (
              <li className="flex items-center gap-2">
                <i className={`h-3 w-3 rounded-sm ${PAID_COLOR}`} />
                Đã thu (đơn đã giao)
              </li>
            )}
            {kind !== "paid" && (
              <li className="flex items-center gap-2">
                <i className={`h-3 w-3 rounded-sm ${PENDING_COLOR}`} />
                Đang chờ thu (đơn chưa giao xong)
              </li>
            )}
          </ul>

          <RevenueBars
            data={data}
            unit={unit}
            kind={kind}
          />

          <div className="mt-4">
            <AdminTable
              columns={[
                unit === "month" ? "Tháng" : "Ngày",
                "Đơn đã giao",
                "Đã thu",
                "Đơn chờ thu",
                "Đang chờ thu",
                "Tổng cộng",
              ]}
              rowCount={rows.length}
              scroll
            >
              <tr className="bg-primary-soft font-bold text-navy">
                <td className="px-4 py-3">Cả giai đoạn</td>
                <td className="px-4 py-3">{total((item) => item.paidCount)}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  {formatVND(total((item) => item.paid))}
                </td>
                <td className="px-4 py-3">{total((item) => item.pendingCount)}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  {formatVND(total((item) => item.pending))}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  {formatVND(total((item) => item.paid + item.pending))}
                </td>
              </tr>
              {rows.map((item) => (
                <tr key={item.key}>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {item.title}
                  </td>
                  <td className="px-4 py-3">{item.paidCount || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {item.paid ? formatVND(item.paid) : "—"}
                  </td>
                  <td className="px-4 py-3">{item.pendingCount || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {item.pending ? formatVND(item.pending) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    {formatVND(item.paid + item.pending)}
                  </td>
                </tr>
              ))}
            </AdminTable>
          </div>
        </>
      )}
    </section>
  );
}
