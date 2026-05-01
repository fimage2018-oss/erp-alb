import { EXCLUDED_CATEGORIES, HPP_CATEGORIES } from '../../../constants/pettyCash';

export const buildProfitLossAnalytics = (
  shipments: any[],
  payables: any[],
  pettyCash: any[],
  selectedMonth: string,
  viewMode: 'monthly' | 'yearly',
  taxMode: 'final' | 'badan'
) => {
  const [year, month] = selectedMonth.split('-').map(Number);

  const isInPeriod = (dateStr: string) => {
    if (!dateStr) return false;
    if (viewMode === 'monthly') {
      return dateStr.startsWith(selectedMonth);
    }
    const d = new Date(dateStr);
    return d.getFullYear() === year && d.getMonth() + 1 <= month;
  };

  const filteredShipments = shipments.filter((s) => isInPeriod(s.date));
  const totalRevenue = filteredShipments.reduce((sum: number, s: any) => sum + (s.total_invoice || 0), 0);

  const shipmentIds = new Set(filteredShipments.map((s: any) => s.id));
  const filteredPayables = payables.filter((p: any) => shipmentIds.has(p.shipment_id));
  const vendorCosts = filteredPayables.reduce((sum: number, p: any) => sum + (p.total_payable || 0), 0);

  const allPettyCashOut = pettyCash.filter((pc: any) =>
    isInPeriod(pc.date) &&
    pc.type_field === 'OUT' &&
    pc.status === 'APPROVED' &&
    !EXCLUDED_CATEGORIES.includes(pc.category)
  );

  const hppPettyCash = allPettyCashOut.filter((pc: any) => HPP_CATEGORIES.includes(pc.category));
  const opexPettyCash = allPettyCashOut.filter((pc: any) => !HPP_CATEGORIES.includes(pc.category));

  const hppBreakdown: Record<string, number> = {};
  hppPettyCash.forEach((pc: any) => {
    const cat = pc.category || 'LAIN';
    hppBreakdown[cat] = (hppBreakdown[cat] || 0) + (pc.amount || 0);
  });
  const totalHppPettyCash = hppPettyCash.reduce((sum: number, pc: any) => sum + (pc.amount || 0), 0);

  const opexBreakdown: Record<string, number> = {};
  opexPettyCash.forEach((pc: any) => {
    const cat = pc.category || 'LAIN';
    opexBreakdown[cat] = (opexBreakdown[cat] || 0) + (pc.amount || 0);
  });
  const totalOpex = opexPettyCash.reduce((sum: number, pc: any) => sum + (pc.amount || 0), 0);

  const totalHPP = vendorCosts + totalHppPettyCash;
  const grossProfit = totalRevenue - totalHPP;
  const grossMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  const netProfitBeforeTax = grossProfit - totalOpex;
  const netMargin = totalRevenue > 0 ? (netProfitBeforeTax / totalRevenue) * 100 : 0;

  let taxAmount = 0;
  let taxLabel = '';
  let taxRate = 0;
  if (taxMode === 'final') {
    taxRate = 0.5;
    taxAmount = totalRevenue * 0.005;
    taxLabel = 'PPH FINAL UMKM (0.5%)';
  } else {
    taxRate = 22;
    taxAmount = Math.max(0, netProfitBeforeTax * 0.22);
    taxLabel = 'PPH BADAN ESTIMATED (22%)';
  }

  const netProfitAfterTax = netProfitBeforeTax - taxAmount;
  const monthlyInstallment = taxAmount;

  const trendData: { label: string; revenue: number; profit: number }[] = [];
  for (let i = 2; i >= 0; i--) {
    const tDate = new Date(year, month - 1 - i, 1);
    const tMonth = `${tDate.getFullYear()}-${String(tDate.getMonth() + 1).padStart(2, '0')}`;
    const tShipments = shipments.filter((s: any) => s.date && s.date.startsWith(tMonth));
    const tRevenue = tShipments.reduce((sum: number, s: any) => sum + (s.total_invoice || 0), 0);
    const tIds = new Set(tShipments.map((s: any) => s.id));
    const tVendor = payables.filter((p: any) => tIds.has(p.shipment_id)).reduce((sum: number, p: any) => sum + (p.total_payable || 0), 0);
    const tPC = pettyCash.filter((pc: any) =>
      pc.date && pc.date.startsWith(tMonth) &&
      pc.type_field === 'OUT' &&
      pc.status === 'APPROVED' &&
      !EXCLUDED_CATEGORIES.includes(pc.category)
    ).reduce((sum: number, pc: any) => sum + (pc.amount || 0), 0);
    const tProfit = tRevenue - tVendor - tPC;

    trendData.push({
      label: tDate.toLocaleString('id-ID', { month: 'short' }).toUpperCase(),
      revenue: tRevenue,
      profit: tProfit
    });
  }

  const periodLabel = viewMode === 'monthly'
    ? new Date(year, month - 1).toLocaleString('id-ID', { month: 'long', year: 'numeric' })
    : `JANUARI - ${new Date(year, month - 1).toLocaleString('id-ID', { month: 'long' })} ${year}`;

  return {
    totalRevenue,
    vendorCosts,
    totalHppPettyCash,
    hppBreakdown,
    totalHPP,
    grossProfit,
    grossMargin,
    opexBreakdown,
    totalOpex,
    netProfitBeforeTax,
    netMargin,
    taxAmount,
    taxLabel,
    taxRate,
    netProfitAfterTax,
    monthlyInstallment,
    trendData,
    periodLabel,
    tripCount: filteredShipments.length,
  };
};
