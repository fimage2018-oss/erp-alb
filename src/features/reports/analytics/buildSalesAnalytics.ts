import { buildMonthlyRevenueArea } from '../../../utils/graph';
import { indexPayablesByShipment } from '../../../utils/shipment';

export const buildSalesAnalytics = (
  shipments: any[],
  payables: any[],
  pettyCash: any[],
  selectedMonth: string
) => {
  const filteredShipments = shipments.filter((s) => s.date && s.date.startsWith(selectedMonth));
  const shipmentIds = new Set(filteredShipments.map((s) => s.id));
  const filteredPayables = payables.filter((p) => shipmentIds.has(p.shipment_id));
  const payableIndex = indexPayablesByShipment(filteredPayables);

  const filteredPettyCash = pettyCash.filter((pc) =>
    pc.date &&
    pc.date.startsWith(selectedMonth) &&
    pc.type_field === 'OUT' &&
    pc.category !== 'AP PAYMENT' &&
    pc.status === 'APPROVED'
  );

  const totalRevenue = filteredShipments.reduce((sum: number, s: any) => sum + (s.total_invoice || 0), 0);
  const vendorCosts = filteredPayables.reduce((sum: number, p: any) => sum + (p.total_payable || 0), 0);
  const pettyCashCosts = filteredPettyCash.reduce((sum: number, pc: any) => sum + (pc.amount || 0), 0);
  const netProfit = totalRevenue - vendorCosts - pettyCashCosts;

  const customerMap = new Map<string, { trips: number; rev: number }>();
  filteredShipments.forEach((s) => {
    const name = s.customer_name || 'Unknown';
    const current = customerMap.get(name) || { trips: 0, rev: 0 };
    customerMap.set(name, { trips: current.trips + 1, rev: current.rev + (s.total_invoice || 0) });
  });

  const topCustomers = Array.from(customerMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.rev - a.rev)
    .slice(0, 5);

  const maxRev = topCustomers.length > 0 ? topCustomers[0].rev : 1;
  const { points, areaPoints } = buildMonthlyRevenueArea(filteredShipments, selectedMonth);

  const transactions = filteredShipments
    .map((s) => {
      const sPayables = payableIndex.get(s.id) ?? [];
      const sVendorCosts = sPayables.reduce((sum: number, p: any) => sum + (p.total_payable || 0), 0);
      const profit = (s.total_invoice || 0) - sVendorCosts;
      const margin = s.total_invoice > 0 ? (profit / s.total_invoice) * 100 : 0;
      return {
        ...s,
        profit,
        margin,
      };
    })
    .sort((a, b) => {
      if (a.inv_no > b.inv_no) return -1;
      if (a.inv_no < b.inv_no) return 1;
      return 0;
    });

  const [year, month] = selectedMonth.split('-').map((value) => parseInt(value, 10));
  const monthName = new Date(year, month - 1).toLocaleString('id-ID', { month: 'short', year: 'numeric' }).toUpperCase();

  return {
    totalRevenue,
    vendorCosts,
    pettyCashCosts,
    netProfit,
    topCustomers,
    maxRev,
    areaPoints,
    points,
    transactions,
    monthName,
  };
};
