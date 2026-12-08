import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { CatalogProvider } from "@/context/CatalogContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { OrderProvider } from "@/context/OrderContext";
import { ReviewProvider } from "@/context/ReviewContext";
import { ToastProvider } from "@/context/ToastContext";
import { VoucherProvider } from "@/context/VoucherContext";

export const metadata: Metadata = {
  title: "KhaiHoanShop — Văn phòng phẩm & dụng cụ học tập",
  description:
    "Website bán văn phòng phẩm, đồ dùng học sinh, giấy, sổ và họa phẩm với giao diện hiện đại.",
};

// Thứ tự lồng nhau quan trọng: Đơn hàng và Giỏ hàng cần dùng dữ liệu sản phẩm (Catalog).
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <ToastProvider>
          <CatalogProvider>
            <AuthProvider>
              <OrderProvider>
                <CartProvider>
                  <FavoritesProvider>
                    <VoucherProvider>
                      <ReviewProvider>{children}</ReviewProvider>
                    </VoucherProvider>
                  </FavoritesProvider>
                </CartProvider>
              </OrderProvider>
            </AuthProvider>
          </CatalogProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
