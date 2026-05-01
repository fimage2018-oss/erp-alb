export type DashboardUser = {
  name?: string;
};

export type DashboardShipment = {
  id?: number;
  inv_no?: string;
  status?: string;
  total_invoice?: number;
  rent_price?: number;
  op_cost?: number;
  date?: string;
  route?: string;
  customer_name?: string;
  assignment_count?: number;
};

export type DashboardPayable = {
  status?: string;
  total_payable?: number;
};

export type DashboardPettyCash = {
  type_field?: string;
  status?: string;
  amount?: number;
};

export type DashboardFleetType = {
  id?: number;
  name?: string;
};

