import { indexPayablesByShipment } from '../../../utils/shipment';

export const buildJobReportAnalytics = (
  shipments: any[],
  payables: any[],
  pettyCash: any[],
  fleetTypes: any[],
  period: string,
  selectedFleet: string
) => {
  const now = new Date();
  let startDate = new Date();
  let endDate = new Date();

  if (period === 'Week') {
    const day = now.getDay() || 7;
    startDate.setDate(now.getDate() - day + 1);
  } else if (period === 'Month') {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else if (period === 'Quarter') {
    const quarter = Math.floor(now.getMonth() / 3);
    startDate = new Date(now.getFullYear(), quarter * 3, 1);
    endDate = new Date(now.getFullYear(), (quarter + 1) * 3, 0);
  } else if (period === 'Year') {
    startDate = new Date(now.getFullYear(), 0, 1);
    endDate = new Date(now.getFullYear(), 11, 31);
  }

  const startStr = startDate.toISOString().split('T')[0];
  const endStr = endDate.toISOString().split('T')[0];

  const filteredShipments = shipments.filter((s) => {
    const d = s.date;
    const dateValid = d >= startStr && d <= endStr;
    const fleetValid =
      selectedFleet === 'All' ||
      s.fleet_type_name === selectedFleet ||
      (selectedFleet === 'Unknown' && !s.fleet_type_name);
    return dateValid && fleetValid;
  });

  const shipmentIds = new Set(filteredShipments.map((s) => s.id));
  const filteredPayables = payables.filter((p) => shipmentIds.has(p.shipment_id));
  const payableIndex = indexPayablesByShipment(filteredPayables);

  const filteredPettyCash = pettyCash.filter((pc) => {
    return (
      pc.date >= startStr &&
      pc.date <= endStr &&
      pc.type_field === 'OUT' &&
      pc.category !== 'AP PAYMENT' &&
      pc.status === 'APPROVED'
    );
  });

  const trips = filteredShipments.length;
  const vendorBills = filteredPayables.reduce((sum, p) => sum + (p.total_payable || 0), 0);
  const pettyCashTotal = filteredPettyCash.reduce((sum, pc) => sum + (pc.amount || 0), 0);
  const apPending = filteredPayables.reduce((sum, p) => sum + ((p.total_payable || 0) - (p.paid_amount || 0)), 0);
  const totalOps = vendorBills + pettyCashTotal;

  const vendorMap = new Map<string, { trips: number; total: number; fleet: string }>();
  filteredPayables.forEach((p) => {
    const name = p.vendor_name || 'Unknown';
    const current = vendorMap.get(name) || { trips: 0, total: 0, fleet: '' };
    const shipment = filteredShipments.find((s) => s.id === p.shipment_id);
    const fleet = shipment?.fleet_type_name || 'Unknown';

    vendorMap.set(name, {
      trips: current.trips + 1,
      total: current.total + (p.total_payable || 0),
      fleet: current.fleet || fleet,
    });
  });

  const topVendors = Array.from(vendorMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const maxVendorTotal = topVendors.length > 0 ? topVendors[0].total : 1;

  const fleetMap = new Map<string, number>();
  filteredShipments.forEach((s) => {
    const name = s.fleet_type_name || 'Unknown';
    fleetMap.set(name, (fleetMap.get(name) || 0) + 1);
  });

  const fleetColors = ['accent', 'teal', 'gold', 'purple', 'rust'];
  const fleetUtilization = Array.from(fleetMap.entries())
    .map(([name, count], index) => ({
      name,
      count,
      pct: trips > 0 ? (count / trips) * 100 : 0,
      color: fleetColors[index % fleetColors.length],
    }))
    .sort((a, b) => b.count - a.count);

  const routeMap = new Map<string, { trips: number; rev: number; cost: number }>();
  filteredShipments.forEach((s) => {
    const r = s.route || 'Unknown';
    const current = routeMap.get(r) || { trips: 0, rev: 0, cost: 0 };
    const sPayables = payableIndex.get(s.id) ?? [];
    const sVendorCosts = sPayables.reduce((sum, p) => sum + (p.total_payable || 0), 0);

    routeMap.set(r, {
      trips: current.trips + 1,
      rev: current.rev + (s.total_invoice || 0),
      cost: current.cost + sVendorCosts,
    });
  });

  const topRoutes = Array.from(routeMap.entries())
    .map(([route, data]) => ({
      route,
      trips: data.trips,
      margin: data.rev > 0 ? ((data.rev - data.cost) / data.rev) * 100 : 0,
    }))
    .sort((a, b) => b.trips - a.trips)
    .slice(0, 5);

  const availableFleets =
    fleetTypes.length > 0
      ? fleetTypes.map((f) => f.name)
      : Array.from(new Set(shipments.map((s) => s.fleet_type_name).filter(Boolean)));

  return {
    trips,
    vendorBills,
    pettyCashTotal,
    apPending,
    totalOps,
    topVendors,
    maxVendorTotal,
    fleetUtilization,
    topRoutes,
    availableFleets,
  };
};
