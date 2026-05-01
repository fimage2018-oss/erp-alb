import { IconCheckCircle, IconPettyCash, IconReceivables, IconShipment } from "../../../components/Icons";
import type {
  DashboardFleetType,
  DashboardPayable,
  DashboardPettyCash,
  DashboardShipment,
} from "../types";

const formatIDR = (num: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(num);

export function buildDashboardAnalytics(
  shipments: DashboardShipment[],
  payables: DashboardPayable[],
  pettyCash: DashboardPettyCash[],
  fleetTypes: DashboardFleetType[]
) {
  const totalOrders = shipments.length;
  const activeOrders = shipments.filter((s) => s.status !== "DONE" && s.status !== "PAID").length;
  const paidOrders = shipments.filter((s) => s.status === "PAID").length;
  const arOutstanding = shipments.reduce((acc, s) => acc + (s.status !== "PAID" ? s.total_invoice || 0 : 0), 0);
  const apOutstanding = payables.reduce((acc, p) => acc + (p.status !== "PAID" ? p.total_payable || 0 : 0), 0);
  const pettyIn = pettyCash
    .filter((p) => p.type_field === "IN" && p.status === "APPROVED")
    .reduce((acc, p) => acc + (p.amount || 0), 0);
  const pettyOut = pettyCash
    .filter((p) => p.type_field === "OUT" && p.status === "APPROVED")
    .reduce((acc, p) => acc + (p.amount || 0), 0);
  const pettyBalance = pettyIn - pettyOut;

  const totalRevenue = shipments.reduce((acc, s) => acc + (s.total_invoice || 0), 0);
  const totalCost = shipments.reduce((acc, s) => acc + (s.rent_price || 0) + (s.op_cost || 0), 0);
  const grossProfit = totalRevenue - totalCost;
  const marginPercent = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : "0.0";

  const dailyVolume = (() => {
    const today = new Date();
    const days: { label: string; count: number; revenue: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const dayShipments = shipments.filter((s) => s.date === dateStr);
      days.push({
        label: d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }).toUpperCase(),
        count: dayShipments.length,
        revenue: dayShipments.reduce((acc: number, s) => acc + (s.total_invoice || 0), 0),
      });
    }
    return days;
  })();

  const maxVolume = Math.max(...dailyVolume.map((d) => d.count), 1);
  const avgDaily = totalOrders > 0 ? (totalOrders / 14).toFixed(1) : "0";

  const routeMap: Record<string, { count: number; revenue: number }> = {};
  shipments.forEach((s) => {
    const r = s.route || "UNKNOWN";
    if (!routeMap[r]) routeMap[r] = { count: 0, revenue: 0 };
    routeMap[r].count++;
    routeMap[r].revenue += s.total_invoice || 0;
  });
  const topRoutes = Object.entries(routeMap)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5);

  const custRevMap: Record<string, number> = {};
  shipments.forEach((s) => {
    const name = s.customer_name || "UNKNOWN";
    custRevMap[name] = (custRevMap[name] || 0) + (s.total_invoice || 0);
  });
  const topCustomers = Object.entries(custRevMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxCustRev = topCustomers.length > 0 ? topCustomers[0][1] : 1;

  const recentShipments = shipments.slice(0, 5);

  const alerts: { color: string; title: string; sub: string; icon: any }[] = [];
  const unpaidCount = shipments.filter((s) => s.status === "UNPAID" || s.status === "INVOICE").length;
  if (unpaidCount > 0) {
    alerts.push({
      color: "var(--rust)",
      title: `${unpaidCount} TAGIHAN PIUTANG (AR) JATUH TEMPO`,
      sub: `TOTAL PIUTANG: ${formatIDR(arOutstanding)}`,
      icon: <IconReceivables size={14} />,
    });
  }

  const unassignedCount = shipments.filter(
    (s) => (s.assignment_count || 0) === 0 && s.status !== "DONE" && s.status !== "PAID"
  ).length;
  if (unassignedCount > 0) {
    alerts.push({
      color: "var(--gold)",
      title: `${unassignedCount} MANIFEST BELUM TER-ALOKASI`,
      sub: "PENGIRIMAN MENUNGGU PENUGASAN ARMADA",
      icon: <IconShipment size={14} />,
    });
  }

  if (pettyBalance < 500000 && pettyBalance >= 0) {
    alerts.push({
      color: "var(--rust)",
      title: "SALDO KAS KECIL MENIPIS",
      sub: `SISA SALDO: ${formatIDR(pettyBalance)}`,
      icon: <IconPettyCash size={14} />,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      color: "var(--teal)",
      title: "SISTEM OPERASIONAL: NORMAL",
      sub: "TIDAK ADA TINDAKAN SEGERA YANG DIPERLUKAN",
      icon: <IconCheckCircle size={14} />,
    });
  }

  const fleetUtil =
    totalOrders > 0
      ? Math.min(
          Math.round(
            (shipments.filter((s) => (s.assignment_count || 0) > 0 && s.status !== "DONE" && s.status !== "PAID").length /
              Math.max(fleetTypes.length, 1)) *
              100
          ),
          100
        )
      : 0;

  return {
    totalOrders,
    activeOrders,
    paidOrders,
    arOutstanding,
    apOutstanding,
    pettyBalance,
    totalRevenue,
    marginPercent,
    dailyVolume,
    maxVolume,
    avgDaily,
    topRoutes,
    topCustomers,
    maxCustRev,
    recentShipments,
    alerts,
    unpaidCount,
    fleetUtil,
  };
}

