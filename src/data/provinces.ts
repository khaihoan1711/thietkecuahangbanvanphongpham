// 34 tỉnh, thành phố của Việt Nam từ ngày 1/7/2025 (Nghị quyết 202/2025/QH15):
// 6 thành phố trực thuộc trung ương và 28 tỉnh. Từ ngày này không còn cấp quận/huyện,
// địa chỉ chỉ gồm tỉnh/thành phố → phường/xã → số nhà, tên đường.
// Bản HTML có bản chép giống hệt trong scripts/store.js.
export const PROVINCES = [
  "An Giang",
  "Bắc Ninh",
  "Cà Mau",
  "Cao Bằng",
  "Cần Thơ",
  "Đà Nẵng",
  "Đắk Lắk",
  "Điện Biên",
  "Đồng Nai",
  "Đồng Tháp",
  "Gia Lai",
  "Hà Nội",
  "Hà Tĩnh",
  "Hải Phòng",
  "Huế",
  "Hưng Yên",
  "Khánh Hòa",
  "Lai Châu",
  "Lạng Sơn",
  "Lào Cai",
  "Lâm Đồng",
  "Nghệ An",
  "Ninh Bình",
  "Phú Thọ",
  "Quảng Ngãi",
  "Quảng Ninh",
  "Quảng Trị",
  "Sơn La",
  "Tây Ninh",
  "Thái Nguyên",
  "Thanh Hóa",
  "TP. Hồ Chí Minh",
  "Tuyên Quang",
  "Vĩnh Long",
];

// Tên cũ hay gặp trong dữ liệu đã lưu → tên hiện nay.
const RENAMED: Record<string, string> = {
  "Thừa Thiên Huế": "Huế",
  "Hồ Chí Minh": "TP. Hồ Chí Minh",
  "Thành phố Hồ Chí Minh": "TP. Hồ Chí Minh",
  "TP Hồ Chí Minh": "TP. Hồ Chí Minh",
  "TP.HCM": "TP. Hồ Chí Minh",
};

// Đổi tên tỉnh đã lưu sang tên trong danh sách 34 tỉnh (nếu nhận ra), còn lại giữ nguyên.
export function normalizeProvince(name: string) {
  const trimmed = name.trim();

  return RENAMED[trimmed] ?? trimmed;
}

export function isProvince(name: string) {
  return PROVINCES.includes(name);
}
