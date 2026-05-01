import { apiCall } from "./client";

export type Customer = any;
export type Vendor = any;
export type FleetType = any;
export type Location = any;

export const masterApi = {
  getCustomers() {
    return apiCall<Customer[]>("get_customers");
  },
  addCustomer(payload: Record<string, unknown>) {
    return apiCall<number>("add_customer", payload);
  },
  updateCustomer(id: number, payload: Record<string, unknown>) {
    return apiCall<void>("update_customer", { id, ...payload });
  },

  getVendors() {
    return apiCall<Vendor[]>("get_vendors");
  },
  addVendor(payload: Record<string, unknown>) {
    return apiCall<number>("add_vendor", payload);
  },
  updateVendor(id: number, payload: Record<string, unknown>) {
    return apiCall<void>("update_vendor", { id, ...payload });
  },

  getFleetTypes() {
    return apiCall<FleetType[]>("get_fleet_types");
  },
  addFleetType(payload: Record<string, unknown>) {
    return apiCall<number>("add_fleet_type", payload);
  },
  updateFleetType(id: number, payload: Record<string, unknown>) {
    return apiCall<void>("update_fleet_type", { id, ...payload });
  },

  getLocations() {
    return apiCall<Location[]>("get_locations");
  },
  addLocation(island: string, province: string, city: string) {
    return apiCall<number>("add_location", { island, province, city });
  },

  bulkAddFleets(data: string) {
    return apiCall<string>("bulk_add_fleets", { data });
  },
  bulkAddCustomers(data: string) {
    return apiCall<string>("bulk_add_customers", { data });
  },
  bulkAddVendors(data: string) {
    return apiCall<string>("bulk_add_vendors", { data });
  },

  deleteMaster(table: "customers" | "vendors" | "fleet_types", id: number) {
    return apiCall<void>("delete_master", { table, id });
  },
};

