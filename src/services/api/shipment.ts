import { apiCall } from "./client";

export const shipmentApi = {
  getDetailed() {
    return apiCall<any[]>("get_shipments_detailed");
  },
  getAssignments(shipmentId: number) {
    return apiCall<any[]>("get_shipment_assignments", { shipment_id: shipmentId });
  },
  create(shipment: unknown) {
    return apiCall<number>("create_shipment", { shipment });
  },
  update(shipment: unknown) {
    return apiCall<void>("update_shipment", { shipment });
  },
  delete(id: number) {
    return apiCall<void>("delete_shipment", { id });
  },
  addAssignment(payload: {
    shipmentId: number;
    vendorId: number;
    rentPrice: number;
    opCost: number;
    licensePlate: string;
    usePph23: boolean;
  }) {
    return apiCall<number>("add_shipment_assignment", {
      shipment_id: payload.shipmentId,
      vendor_id: payload.vendorId,
      rent_price: payload.rentPrice,
      op_cost: payload.opCost,
      license_plate: payload.licensePlate,
      use_pph23: payload.usePph23,
    });
  },
  deleteAssignment(assignmentId: number) {
    return apiCall<void>("delete_shipment_assignment", { assignment_id: assignmentId });
  },
  getPayablesDetailed() {
    return apiCall<any[]>("get_payables_detailed");
  },
  recordShipmentPayment(id: number, amount: number, isCash: boolean) {
    return apiCall<void>("record_shipment_payment", { id, amount, is_cash: isCash });
  },
  recordAssignmentPayment(id: number, amount: number, isCash: boolean) {
    return apiCall<void>("record_assignment_payment", { id, amount, is_cash: isCash });
  },
};

