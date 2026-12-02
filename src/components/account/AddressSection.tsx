"use client";

import { useState } from "react";
import AddressFields from "@/components/account/AddressForm";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { btnBase, btnPrimary, btnSmall } from "@/components/ui/buttons";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { isProvince } from "@/data/provinces";
import {
  ADDRESS_FIELDS,
  formatAddress,
  MAX_ADDRESSES,
  validateAddress,
  type AddressErrors,
  type AddressForm,
} from "@/lib/address";
import type { SavedAddress, User } from "@/types/store";

// Ô nhập đang mở: thêm mới ("new"), sửa một địa chỉ (mã địa chỉ) hoặc đóng (null).
type Editing = "new" | string | null;

const lightButton =
  "min-h-10 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-surface";

// Sổ địa chỉ của khách: tối đa 3 địa chỉ giao hàng, địa chỉ đầu tiên là mặc định.
// Ở trang thanh toán, khách chỉ chọn một địa chỉ trong sổ này (không sửa tại đó).
export default function AddressSection({ user }: { user: User }) {
  const { saveAddress, deleteAddress, setDefaultAddress } = useAuth();
  const { showToast } = useToast();
  const addresses = user.addresses ?? [];
  const [editing, setEditing] = useState<Editing>(null);
  const [values, setValues] = useState<AddressForm>(emptyForm(user));
  const [errors, setErrors] = useState<AddressErrors>({});
  const [deleting, setDeleting] = useState<SavedAddress | null>(null);
  const isFull = addresses.length >= MAX_ADDRESSES;

  function emptyForm(owner: User): AddressForm {
    return {
      fullName: owner.fullName,
      phone: owner.phone,
      province: "",
      ward: "",
      address: "",
    };
  }

  function openNew() {
    setValues(emptyForm(user));
    setErrors({});
    setEditing("new");
  }

  function openEdit(address: SavedAddress) {
    setValues({
      fullName: address.fullName,
      phone: address.phone,
      // Tỉnh cũ không còn trong 34 tỉnh thì để trống, khách chọn lại.
      province: isProvince(address.province) ? address.province : "",
      ward: address.ward,
      address: address.address,
    });
    setErrors({});
    setEditing(address.id);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const newErrors = validateAddress(values);
    setErrors(newErrors);

    const firstInvalid = ADDRESS_FIELDS.find((field) => newErrors[field]);

    if (firstInvalid) {
      document.getElementById(`address-${firstInvalid}`)?.focus();
      return;
    }

    const result = saveAddress(
      values,
      editing === "new" ? undefined : (editing ?? undefined),
    );

    if (!result.ok) {
      showToast(result.message, "error");
      return;
    }

    showToast(
      editing === "new" ? "Đã thêm địa chỉ giao hàng." : "Đã cập nhật địa chỉ.",
    );
    setEditing(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Sổ địa chỉ</h2>
          <p className="text-ink-muted">
            Lưu tối đa {MAX_ADDRESSES} địa chỉ ({addresses.length}/{MAX_ADDRESSES}). Khi
            thanh toán, bạn chọn một trong các địa chỉ này.
          </p>
        </div>
        {editing === null && (
          <button
            type="button"
            onClick={openNew}
            disabled={isFull}
            title={isFull ? `Đã đủ ${MAX_ADDRESSES} địa chỉ` : undefined}
            className={`${btnBase} ${btnPrimary} ${btnSmall} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            + Thêm địa chỉ
          </button>
        )}
      </div>

      {addresses.length === 0 && editing === null && (
        <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-ink-muted">
          Bạn chưa có địa chỉ giao hàng nào. Bấm “Thêm địa chỉ” để thêm.
        </p>
      )}

      <ul className="space-y-3">
        {addresses.map((address, index) => {
          const outdated = !isProvince(address.province);

          return (
            <li
              key={address.id}
              className={`rounded-xl border p-4 ${
                index === 0
                  ? "border-primary bg-primary-soft/40"
                  : "border-line bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-ink">{address.fullName}</strong>
                <span className="text-ink-muted">· {address.phone}</span>
                {index === 0 && (
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white">
                    Mặc định
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-ink">{formatAddress(address)}</p>
              {outdated && (
                <p className="mt-1 text-sm font-semibold text-danger">
                  Tỉnh / thành phố đã thay đổi sau sáp nhập: vui lòng bấm “Sửa” để chọn
                  lại.
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(address)}
                  className={lightButton}
                >
                  Sửa
                </button>
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDefaultAddress(address.id);
                      showToast("Đã đặt làm địa chỉ mặc định.");
                    }}
                    className={lightButton}
                  >
                    Đặt làm mặc định
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleting(address)}
                  className={`${lightButton} text-danger`}
                >
                  Xóa
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {editing !== null && (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-line bg-white p-5"
        >
          <h3 className="text-lg font-bold text-navy">
            {editing === "new" ? "Thêm địa chỉ mới" : "Sửa địa chỉ"}
          </h3>
          <AddressFields
            idPrefix="address"
            values={values}
            errors={errors}
            onChange={(field, value) => {
              setValues({ ...values, [field]: value });
              setErrors({ ...errors, [field]: undefined });
            }}
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className={`${btnBase} ${btnPrimary}`}
            >
              {editing === "new" ? "Lưu địa chỉ" : "Cập nhật địa chỉ"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className={`${btnBase} border-line bg-white text-ink hover:bg-surface`}
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {deleting && (
        <ConfirmDialog
          title="Xóa địa chỉ"
          message={`Xóa địa chỉ "${formatAddress(deleting)}"? Đơn hàng đã đặt không bị ảnh hưởng.`}
          confirmLabel="Xóa"
          danger
          onConfirm={() => {
            deleteAddress(deleting.id);
            setDeleting(null);
            showToast("Đã xóa địa chỉ.");
          }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
