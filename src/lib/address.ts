import { isProvince, normalizeProvince } from "@/data/provinces";
import { isValidPhone } from "@/lib/validation";
import type { Address, SavedAddress, User } from "@/types/store";

// Mỗi tài khoản lưu tối đa 3 địa chỉ giao hàng.
export const MAX_ADDRESSES = 3;

// "12 Lê Lợi, Phường Vĩnh Ninh, Huế" (quận/huyện chỉ có ở dữ liệu cũ).
export function formatAddress(address: Address) {
  return [address.address, address.ward, address.district, address.province]
    .filter(Boolean)
    .join(", ");
}

// Phần địa chỉ lưu vào đơn hàng (không gồm mã, người nhận).
export function toShipping(address: SavedAddress): Address {
  return {
    province: address.province,
    ward: address.ward,
    address: address.address,
  };
}

// Các ô của một địa chỉ có người nhận (dùng ở sổ địa chỉ và trang thanh toán).
export type AddressForm = {
  fullName: string;
  phone: string;
  province: string;
  ward: string;
  address: string;
};

export type AddressErrors = Partial<Record<keyof AddressForm, string>>;

// Thứ tự kiểm tra cũng là thứ tự ô trên trang, để lỗi đầu tiên là ô đầu tiên.
export const ADDRESS_FIELDS: (keyof AddressForm)[] = [
  "fullName",
  "phone",
  "province",
  "ward",
  "address",
];

export function validateAddress(values: AddressForm): AddressErrors {
  const errors: AddressErrors = {};

  if (!values.fullName.trim()) errors.fullName = "Vui lòng nhập họ tên người nhận";
  if (!values.phone.trim()) errors.phone = "Vui lòng nhập số điện thoại";
  else if (!isValidPhone(values.phone))
    errors.phone = "Số điện thoại không hợp lệ (ví dụ: 0901234567)";
  if (!isProvince(values.province)) errors.province = "Vui lòng chọn tỉnh / thành phố";
  if (!values.ward.trim()) errors.ward = "Vui lòng nhập phường / xã";
  if (!values.address.trim()) errors.address = "Vui lòng nhập số nhà, tên đường";

  return errors;
}

// Dữ liệu đã lưu từ trước chỉ có một địa chỉ (\`address\`): chuyển sang sổ địa chỉ.
export function upgradeUsers(users: User[]): User[] {
  return users.map((user) => {
    if (user.addresses || !user.address) {
      return user;
    }

    const { address: legacy, ...rest } = user;

    return {
      ...rest,
      addresses: [
        {
          id: "dc-1",
          fullName: user.fullName,
          phone: user.phone,
          province: normalizeProvince(legacy.province),
          district: legacy.district,
          ward: legacy.ward,
          address: legacy.address,
        },
      ],
    };
  });
}
