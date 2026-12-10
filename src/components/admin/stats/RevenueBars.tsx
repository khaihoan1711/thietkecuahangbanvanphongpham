import { formatShort, niceMax } from "@/components/admin/dashboard/RevenueChart";
import { formatVND } from "@/lib/format";
import type { RevenueBucket, RevenueUnit } from "@/lib/stats";

// Loại doanh thu đang xem trên biểu đồ
export type RevenueKind = "both" | "paid" | "pending";

// Đã thu: xanh. Đang chờ thu: cam đậm (phân biệt được cả với người mù màu).
export const PAID_COLOR = "bg-primary";
export const PENDING_COLOR = "bg-[#d98a00]";

const PLOT_HEIGHT = 220;

// Biểu đồ cột: mỗi cột là một tháng hoặc một ngày, chồng "đã thu" và "đang chờ thu".
// Rê chuột (hoặc Tab) vào một cột để xem số tiền; nhiều ngày thì cuộn ngang.
export default function RevenueBars({
  data,
  unit,
  kind,
}: {
  data: RevenueBucket[];
  unit: RevenueUnit;
  kind: RevenueKind;
}) {
  const bars = data.map((item) => ({
    ...item,
    paidShown: kind === "pending" ? 0 : item.paid,
    pendingShown: kind === "paid" ? 0 : item.pending,
  }));
  const top = niceMax(
    Math.max(0, ...bars.map((item) => item.paidShown + item.pendingShown)) * 1.1,
  );
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const isDense = data.length > 14;
  const minWidth = unit === "month" ? 56 : isDense ? 11 : 48;
  const height = (value: number) => `${(value / top) * PLOT_HEIGHT}px`;

  return (
    <div className="flex">
      <div
        aria-hidden="true"
        className="relative mt-7 w-14 shrink-0 text-xs text-ink-muted"
        style={{ height: PLOT_HEIGHT }}
      >
        {ticks.map((ratio) => (
          <span
            key={ratio}
            className="absolute right-2 -translate-y-1/2 whitespace-nowrap"
            style={{ top: `${(1 - ratio) * 100}%` }}
          >
            {ratio === 0 ? "0" : formatShort(ratio * top)}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1 overflow-x-auto">
        <div
          className="relative px-5 pb-7 pt-7"
          style={{ minWidth: data.length * minWidth }}
        >
          {ticks.map((ratio) => (
            <span
              key={ratio}
              aria-hidden="true"
              className="absolute inset-x-0 h-px bg-line"
              style={{ top: 28 + (1 - ratio) * PLOT_HEIGHT }}
            />
          ))}

          <div
            className="relative flex"
            style={{ height: PLOT_HEIGHT }}
          >
            {bars.map((item, index) => {
              const total = item.paidShown + item.pendingShown;
              const position = index / Math.max(1, bars.length - 1);
              const tooltipSide =
                position < 0.3
                  ? "left-0"
                  : position > 0.7
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2";

              return (
                <div
                  key={item.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${item.title}: đã thu ${formatVND(item.paid)}, đang chờ thu ${formatVND(item.pending)}`}
                  className="group relative flex min-w-0 flex-1 flex-col items-center justify-end hover:bg-primary/5 focus:bg-primary/5 focus:outline-none"
                >
                  {unit === "month" && total > 0 && (
                    <span className="mb-1 whitespace-nowrap text-xs font-bold text-navy">
                      {formatShort(total)}
                    </span>
                  )}
                  {item.pendingShown > 0 && (
                    <span
                      className={`w-[64%] max-w-6 shrink-0 rounded-t ${PENDING_COLOR}`}
                      style={{ height: height(item.pendingShown) }}
                    />
                  )}
                  {item.paidShown > 0 && (
                    <span
                      className={`w-[64%] max-w-6 shrink-0 ${PAID_COLOR} ${
                        item.pendingShown > 0 ? "border-t-2 border-white" : "rounded-t"
                      }`}
                      style={{ height: height(item.paidShown) }}
                    />
                  )}
                  {(!isDense || index % 4 === 0) && (
                    <span className="absolute top-full mt-2 whitespace-nowrap text-xs text-ink-muted">
                      {item.label}
                    </span>
                  )}

                  <span
                    aria-hidden="true"
                    className={`pointer-events-none invisible absolute top-0 z-10 whitespace-nowrap rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink shadow-card group-hover:visible group-focus:visible ${tooltipSide}`}
                  >
                    <strong className="block text-navy">{item.title}</strong>
                    {kind !== "pending" && (
                      <span className="mt-1 flex items-center gap-2">
                        <i className={`h-2.5 w-2.5 rounded-sm ${PAID_COLOR}`} />
                        Đã thu <b>{formatVND(item.paid)}</b> · {item.paidCount} đơn
                      </span>
                    )}
                    {kind !== "paid" && (
                      <span className="mt-1 flex items-center gap-2">
                        <i className={`h-2.5 w-2.5 rounded-sm ${PENDING_COLOR}`} />
                        Chờ thu <b>{formatVND(item.pending)}</b> · {item.pendingCount}{" "}
                        đơn
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
