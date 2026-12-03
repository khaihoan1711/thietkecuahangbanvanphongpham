"use client";

import { createContext, useContext, type ReactNode } from "react";
import { usePersistentState } from "@/hooks/usePersistentState";
import { STORAGE_KEYS } from "@/lib/storage";
import {
  FIRST_ORDER_CODE,
  isValidCodeFormat,
  normalizeCode,
  seedVouchers,
  VOUCHER_MAX,
  VOUCHER_MIN,
} from "@/lib/vouchers";
import type { ActionResult, Voucher } from "@/types/store";

type VoucherContextValue = {
  vouchers: Voucher[];
  isReady: boolean;
  addVoucher: (code: string, amount: number) => ActionResult;
  deleteVoucher: (code: string) => void;
};

const VoucherContext = createContext<VoucherContextValue | null>(null);

// Danh sách mã giảm giá do Admin quản lý, lưu trong LocalStorage.
export function VoucherProvider({ children }: { children: ReactNode }) {
  const [vouchers, setVouchers, isReady] = usePersistentState<Voucher[]>(
    STORAGE_KEYS.vouchers,
    seedVouchers,
    Array.isArray,
  );

  function addVoucher(rawCode: string, amount: number): ActionResult {
    const code = normalizeCode(rawCode);

    if (!isValidCodeFormat(code)) {
      return {
        ok: false,
        message: "Mã gồm 4–20 ký tự, chỉ dùng chữ không dấu và số (ví dụ: GIAM25K).",
      };
    }

    if (code === FIRST_ORDER_CODE || vouchers.some((item) => item.code === code)) {
      return { ok: false, message: "Mã này đã tồn tại." };
    }

    if (!Number.isInteger(amount) || amount < VOUCHER_MIN || amount > VOUCHER_MAX) {
      return {
        ok: false,
        message: `Số tiền giảm phải từ ${VOUCHER_MIN.toLocaleString("vi-VN")}đ đến ${VOUCHER_MAX.toLocaleString("vi-VN")}đ.`,
      };
    }

    setVouchers((current) => [
      { code, amount, createdAt: new Date().toISOString() },
      ...current,
    ]);

    return { ok: true };
  }

  function deleteVoucher(code: string) {
    setVouchers((current) => current.filter((item) => item.code !== code));
  }

  return (
    <VoucherContext.Provider value={{ vouchers, isReady, addVoucher, deleteVoucher }}>
      {children}
    </VoucherContext.Provider>
  );
}

export function useVouchers() {
  const context = useContext(VoucherContext);

  if (!context) {
    throw new Error("useVouchers phải được dùng bên trong VoucherProvider.");
  }

  return context;
}
