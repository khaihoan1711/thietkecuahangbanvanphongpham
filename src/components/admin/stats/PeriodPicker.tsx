import { useOrders } from "@/context/OrderContext";
import { getPeriodPresets, getPeriodText, type Period } from "@/lib/stats";

const inputStyle =
  "h-11 rounded-lg border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary-soft";

// Chọn giai đoạn thống kê: tự nhập "Từ ngày – Đến ngày" hoặc bấm một giai đoạn có sẵn.
export default function PeriodPicker({
  value,
  error,
  onChange,
}: {
  value: Period;
  error: string;
  onChange: (next: Period) => void;
}) {
  const { orders } = useOrders();
  const border = error ? "border-danger" : "border-line";

  return (
    <section
      aria-label="Giai đoạn thống kê"
      className="mb-4 rounded-xl border border-line bg-white p-4"
    >
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <label className="text-sm font-semibold text-ink-muted">
          <span className="mb-1 block">Từ ngày</span>
          <input
            type="date"
            value={value.from}
            aria-invalid={Boolean(error)}
            onChange={(event) => onChange({ ...value, from: event.target.value })}
            className={`${inputStyle} ${border}`}
          />
        </label>
        <label className="text-sm font-semibold text-ink-muted">
          <span className="mb-1 block">Đến ngày</span>
          <input
            type="date"
            value={value.to}
            aria-invalid={Boolean(error)}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
            className={`${inputStyle} ${border}`}
          />
        </label>

        <div className="flex flex-wrap gap-2">
          {getPeriodPresets(orders).map(({ label, from, to }) => {
            const active = value.from === from && value.to === to;

            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ from, to })}
                className={`min-h-11 rounded-lg border px-3 text-sm font-semibold ${
                  active
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-white text-ink hover:bg-surface"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-2 text-sm font-semibold text-danger"
        >
          {error} Số liệu bên dưới vẫn theo giai đoạn chọn trước đó.
        </p>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">
          Đang xem số liệu <strong className="text-ink">{getPeriodText(value)}</strong>
        </p>
      )}
    </section>
  );
}
