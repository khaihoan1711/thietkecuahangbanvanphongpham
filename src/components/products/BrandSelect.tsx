"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";

// Ô chọn thương hiệu dạng thả xuống: gọn như một ô chọn, bấm vào mới hiện danh sách
// (có thanh cuộn) để tick một hoặc nhiều thương hiệu.
export default function BrandSelect({
  options,
  selected,
  onToggle,
  onClear,
}: {
  options: string[];
  selected: string[];
  onToggle: (brand: string) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Bấm ra ngoài hoặc nhấn Esc thì đóng danh sách.
  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const summary =
    selected.length === 0
      ? "Tất cả thương hiệu"
      : selected.length <= 2
        ? selected.join(", ")
        : `Đã chọn ${selected.length} thương hiệu`;

  return (
    <div
      ref={rootRef}
      className="relative"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((value) => !value)}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-sm ${
          open ? "border-primary ring-[3px] ring-primary-soft" : "border-line"
        } ${selected.length ? "font-semibold text-primary" : "text-ink"}`}
      >
        <span className="min-w-0 truncate">{summary}</span>
        <Icon
          name="chevron"
          size={16}
          className={`shrink-0 text-ink-muted transition-transform ${open ? "-rotate-90" : "rotate-90"}`}
        />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg border border-line bg-white shadow-card">
          <div
            role="listbox"
            aria-multiselectable="true"
            aria-label="Thương hiệu"
            className="max-h-60 overflow-y-auto px-3 py-2"
          >
            {options.map((brand) => (
              <label
                key={brand}
                className="flex min-h-9 cursor-pointer items-center gap-3 rounded px-1 text-sm text-ink hover:bg-surface"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(brand)}
                  onChange={() => onToggle(brand)}
                  className="h-4 w-4 accent-primary"
                />
                {brand}
              </label>
            ))}
          </div>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="w-full border-t border-line px-4 py-2.5 text-left text-sm font-semibold text-primary hover:bg-primary-soft"
            >
              Bỏ chọn tất cả
            </button>
          )}
        </div>
      )}
    </div>
  );
}
