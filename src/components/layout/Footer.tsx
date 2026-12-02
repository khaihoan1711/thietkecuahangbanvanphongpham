import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { seedCategories } from "@/data/products";

// Thông tin liên hệ cửa hàng. Bản HTML có chân trang riêng trong templates/storefront.html.
const contact = {
  phone: "0365392002",
  email: "khaihoanhuetran@gmail.com",
  hours: "08:00 - 21:00, Thứ 2 - Chủ nhật",
};

// Các nút "Kết nối với chúng tôi": mở Facebook, Zalo (theo số điện thoại) và Gmail.
const socials = [
  {
    label: "Facebook KhaiHoanShop",
    href: "https://www.facebook.com/khai.hoan.05",
    icon: "facebook",
  },
  {
    label: `Nhắn Zalo ${contact.phone}`,
    href: `https://zalo.me/${contact.phone}`,
    icon: "zalo",
  },
  {
    label: `Gửi email tới ${contact.email}`,
    // Mở trang soạn thư của Gmail (trên web) gửi tới cửa hàng.
    href: "https://mail.google.com/mail/?view=cm&fs=1&to=" + contact.email,
    icon: "mail",
  },
] as const;

// Liên kết tới các trang có thật của website.
const shopLinks = [
  { label: "Tất cả sản phẩm", href: "/san-pham" },
  { label: "Sản phẩm yêu thích", href: "/yeu-thich" },
  { label: "Giỏ hàng", href: "/gio-hang" },
  { label: "Đơn hàng của tôi", href: "/tai-khoan?tab=orders" },
  { label: "Tài khoản của tôi", href: "/tai-khoan" },
];

export default function Footer() {
  return (
    <footer
      id="lien-he"
      className="mt-16 bg-footer text-footer-text"
    >
      <div className="border-b border-white/10 bg-[#101B29]">
        <div className="mx-auto grid w-full max-w-container gap-5 px-4 py-8 md:grid-cols-3 md:px-6 lg:px-8">
          <div>
            <p className="font-bold text-white">Đăng ký nhận tin</p>
            <p className="mt-1 text-sm text-footer-muted">
              Nhận thông tin sản phẩm mới và ưu đãi.
            </p>
          </div>
          <form
            className="flex md:col-span-2"
            action="#"
          >
            <input
              type="email"
              placeholder="Nhập email của bạn"
              className="h-12 min-w-0 flex-1 rounded-l-lg border-0 px-4 text-ink outline-none"
            />
            <button className="h-12 rounded-r-lg bg-primary px-5 font-bold text-white hover:bg-primary-dark">
              Đăng ký
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-container gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 md:px-6 lg:px-8">
        <div>
          <Link
            href="/"
            className="text-2xl font-bold text-white"
          >
            KhaiHoanShop{" "}
            <span className="mt-1 block text-xs uppercase tracking-widest text-white/70">
              KhaiHoan Stationery
            </span>
          </Link>
          <p className="mt-4 text-sm leading-6 text-footer-muted">
            Đồ dùng học tập, văn phòng phẩm và họa phẩm cho những ý tưởng mỗi ngày. Tìm
            nhanh, chọn dễ cùng KhaiHoanShop.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-footer-muted">
            <li className="flex gap-2">
              <Icon
                name="phone"
                size={17}
              />{" "}
              {contact.phone}
            </li>
            <li className="flex gap-2">
              <Icon
                name="clock"
                size={17}
              />{" "}
              {contact.hours}
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white">Danh mục sản phẩm</h3>
          <ul className="mt-4 space-y-2 text-sm text-footer-muted">
            {seedCategories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/danh-muc/${category.id}`}
                  className="hover:text-white"
                >
                  {category.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-bold text-white">Mua sắm & tài khoản</h3>
          <ul className="mt-4 space-y-2 text-sm text-footer-muted">
            {shopLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="hover:text-white"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-bold text-white">Kết nối với chúng tôi</h3>
          <div className="mt-4 flex gap-2">
            {socials.map((social) => (
              <a
                key={social.icon}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                title={social.label}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 hover:bg-white/10"
              >
                {social.icon === "zalo" ? (
                  <span className="text-[11px] font-bold tracking-tight">Zalo</span>
                ) : (
                  <Icon name={social.icon} />
                )}
              </a>
            ))}
          </div>
          <div className="mt-6 rounded-lg bg-white/5 p-4 text-sm text-footer-muted">
            <strong className="block text-white">Thanh toán</strong>
            <span className="mt-2 block">
              COD · Chuyển khoản ngân hàng (quét mã VietQR)
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-footer-muted">
        © 2026 KhaiHoanShop. Website mẫu phục vụ đồ án Front-end.
      </div>
    </footer>
  );
}
