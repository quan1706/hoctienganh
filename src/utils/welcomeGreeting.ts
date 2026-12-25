export interface WelcomeGreeting {
  periodLabel: string;
  subtitle: string;
  bubbleText: string;
}

export function getWelcomeGreeting(
  petName: string,
  dueCount: number,
  streak: number
): WelcomeGreeting {
  const hour = new Date().getHours();

  let periodLabel = 'Phiên học khuya';
  if (hour >= 5 && hour <= 11) {
    periodLabel = 'Buổi sáng';
  } else if (hour >= 12 && hour <= 17) {
    periodLabel = 'Buổi chiều';
  } else if (hour >= 18 && hour <= 21) {
    periodLabel = 'Buổi tối';
  }

  const subtitle =
    dueCount > 0
      ? `${petName} và ${dueCount} mục đến hạn đang chờ ôn`
      : `${petName} đã sẵn sàng cho phiên học mới`;

  const bubbleText =
    dueCount > 0
      ? `${periodLabel} · Có ${dueCount} mục cần ôn để giữ chuỗi ${streak} ngày`
      : `${periodLabel} · Đã xong mục đến hạn, cùng học thêm từ mới nhé`;

  return { periodLabel, subtitle, bubbleText };
}
