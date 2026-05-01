export const indexPayablesByShipment = (payables: any[]) => {
  const map = new Map<number, any[]>();
  payables.forEach((p) => {
    const shipmentId = p.shipment_id;
    if (shipmentId == null) return;
    const list = map.get(shipmentId) || [];
    list.push(p);
    map.set(shipmentId, list);
  });
  return map;
};
