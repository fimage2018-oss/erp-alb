interface AreaPointResult {
  points: string;
  areaPoints: string;
}

export const buildMonthlyRevenueArea = (shipments: any[], selectedMonth: string): AreaPointResult => {
  const [year, month] = selectedMonth.split('-').map((value) => parseInt(value, 10));
  const daysInMonth = new Date(year, month, 0).getDate();
  const dailyRev = new Array(daysInMonth).fill(0);

  shipments.forEach((s) => {
    if (!s.date || !s.date.startsWith(selectedMonth)) return;
    const day = parseInt(s.date.split('-')[2], 10);
    if (day >= 1 && day <= daysInMonth) {
      dailyRev[day - 1] += (s.total_invoice || 0);
    }
  });

  const maxDaily = Math.max(...dailyRev, 1);
  const points = dailyRev
    .map((rev, index) => {
      const x = (index / (daysInMonth - 1 || 1)) * 400;
      const y = 100 - ((rev / maxDaily) * 80);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return {
    points,
    areaPoints: `0,100 ${points} 400,100`,
  };
};
