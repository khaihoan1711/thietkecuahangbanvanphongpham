"use client";

import { useState } from "react";
import AdminTable from "@/components/admin/AdminTable";
import OrderDetailModal from "@/components/admin/orders/OrderDetailModal";
import OrderStatusBadge from "@/components/ui/OrderStatusBadge";
import { useOrders } from "@/context/OrderContext";
import { formatDate, formatVND } from "@/lib/format";
import { ORDER_STATUSES, isFinalStatus } from "@/lib/order-status";
import type { Order } from "@/types/store";

// Từng đơn đang chờ thu tiền (chờ xác nhận, đã xác nhận, đang giao) để Admin đối chiếu.
export default function PendingOrders({ orders }: { orders: Order[] }) {
  const { orders: allOrders } = useOrders();
  // Lưu mã đơn để hộp thoại luôn hiển thị dữ liệu mới nhất, kể cả khi đơn vừa giao xong.
  const [openId, setOpenId] = useState<string | null>(null);

  const openOrder = allOrders.find((order) => order.id === openId);
  const total = (list: Order[]) => list.reduce((sum, order) => sum + order.total, 0);

  return (
    <section className="mt-6">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-navy">
            Đơn đang chờ thu ({orders.length})
          </h3>
          <p className="text-sm text-ink-muted">
            Chuyển đơn sang “Đã giao hàng” thì tiền được tính vào doanh thu đã thu.
          </p>
        </div>
        <p className="text-sm text-ink-muted">
          Tổng chờ thu{" "}
          <strong className="text-lg text-primary">{formatVND(total(orders))}</strong>
        </p>
      </div>

      <ul className="mb-3 grid gap-3 sm:grid-cols-3">
        {ORDER_STATUSES.filter((status) => !isFinalStatus(status.value)).map(
          (status) => {
            const list = orders.filter((order) => order.status === status.value);

            return (
              <li
                key={status.value}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm"
              >
                <span className="flex items-center gap-2">
                  <OrderStatusBadge status={status.value} />
                  <span className="text-ink-muted">{list.length} đơn</span>
                </span>
                <strong className="text-navy">{formatVND(total(list))}</strong>
              </li>
            );
          },
        )}
      </ul>

      <AdminTable
        columns={[
          "Mã đơn",
          "Khách hàng",
          "Ngày đặt",
          "Thanh toán",
          "Trạng thái",
          "Chờ thu",
          "Thao tác",
        ]}
        rowCount={orders.length}
        emptyMessage="Không có đơn nào đang chờ thu trong giai đoạn này."
        scroll
      >
        {orders.map((order) => (
          <tr key={order.id}>
            <td className="whitespace-nowrap px-4 py-3 font-semibold text-navy">
              {order.id}
            </td>
            <td className="px-4 py-3">{order.customer.fullName}</td>
            <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
              {formatDate(order.createdAt)}
            </td>
            <td className="whitespace-nowrap px-4 py-3">
              {order.payment === "bank" ? "Chuyển khoản" : "Khi nhận hàng"}
            </td>
            <td className="px-4 py-3">
              <OrderStatusBadge status={order.status} />
            </td>
            <td className="whitespace-nowrap px-4 py-3 font-semibold">
              {formatVND(order.total)}
            </td>
            <td className="whitespace-nowrap px-4 py-3">
              <button
                type="button"
                onClick={() => setOpenId(order.id)}
                className="min-h-10 px-2 font-semibold text-primary hover:underline"
              >
                Chi tiết
              </button>
            </td>
          </tr>
        ))}
      </AdminTable>

      {openOrder && (
        <OrderDetailModal
          order={openOrder}
          onClose={() => setOpenId(null)}
        />
      )}
    </section>
  );
}
