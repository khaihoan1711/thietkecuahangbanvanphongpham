"use client";

import Field, { SelectField } from "@/components/ui/Field";
import { PROVINCES } from "@/data/provinces";
import type { AddressErrors, AddressForm } from "@/lib/address";

// Các ô của một địa chỉ giao hàng: người nhận, số điện thoại, tỉnh/thành (34 tỉnh),
// phường/xã và số nhà, tên đường. Dùng ở sổ địa chỉ và trang thanh toán.
export default function AddressFields({
  idPrefix,
  values,
  errors,
  onChange,
}: {
  idPrefix: string;
  values: AddressForm;
  errors: AddressErrors;
  onChange: (field: keyof AddressForm, value: string) => void;
}) {
  const id = (field: keyof AddressForm) => `${idPrefix}-${field}`;

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field
        id={id("fullName")}
        label="Họ tên người nhận"
        value={values.fullName}
        error={errors.fullName}
        autoComplete="name"
        onChange={(value) => onChange("fullName", value)}
      />
      <Field
        id={id("phone")}
        label="Số điện thoại"
        type="tel"
        value={values.phone}
        error={errors.phone}
        autoComplete="tel"
        onChange={(value) => onChange("phone", value)}
      />
      <SelectField
        id={id("province")}
        label="Tỉnh / Thành phố"
        value={values.province}
        error={errors.province}
        options={[
          { value: "", label: "— Chọn tỉnh / thành phố —" },
          ...PROVINCES.map((name) => ({ value: name, label: name })),
        ]}
        onChange={(value) => onChange("province", value)}
      />
      <Field
        id={id("ward")}
        label="Phường / Xã"
        value={values.ward}
        error={errors.ward}
        placeholder="Ví dụ: Phường Hải Châu"
        onChange={(value) => onChange("ward", value)}
      />
      <div className="sm:col-span-2">
        <Field
          id={id("address")}
          label="Số nhà, tên đường"
          value={values.address}
          error={errors.address}
          autoComplete="street-address"
          placeholder="Ví dụ: 45 Trần Phú"
          onChange={(value) => onChange("address", value)}
        />
      </div>
    </div>
  );
}
