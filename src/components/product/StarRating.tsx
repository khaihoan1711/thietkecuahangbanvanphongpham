// Hàng 5 ngôi sao, tô vàng theo điểm (có thể lẻ, ví dụ 4,5 sao).
export default function StarRating({
  value,
  className = "text-sm",
}: {
  value: number;
  className?: string;
}) {
  const percent = Math.max(0, Math.min(100, (value / 5) * 100));

  return (
    <span
      role="img"
      aria-label={
        value ? `${value.toLocaleString("vi-VN")} trên 5 sao` : "Chưa có đánh giá"
      }
      className={`relative inline-block whitespace-nowrap leading-none tracking-[1px] text-gray-300 ${className}`}
    >
      <span aria-hidden="true">★★★★★</span>
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 overflow-hidden text-yellow"
        style={{ width: `${percent}%` }}
      >
        ★★★★★
      </span>
    </span>
  );
}
