import { useEffect, useState } from "react";
import { masterApi } from "../../../services/api/master";
import { pettyCashApi } from "../../../services/api/pettyCash";
import { shipmentApi } from "../../../services/api/shipment";
import type {
  DashboardFleetType,
  DashboardPayable,
  DashboardPettyCash,
  DashboardShipment,
} from "../types";

export function useDashboardData() {
  const [shipments, setShipments] = useState<DashboardShipment[]>([]);
  const [payables, setPayables] = useState<DashboardPayable[]>([]);
  const [pettyCash, setPettyCash] = useState<DashboardPettyCash[]>([]);
  const [fleetTypes, setFleetTypes] = useState<DashboardFleetType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchAll = async () => {
      try {
        const [s, p, pc, f] = await Promise.all([
          shipmentApi.getDetailed(),
          shipmentApi.getPayablesDetailed(),
          pettyCashApi.getAll(),
          masterApi.getFleetTypes(),
        ]);

        if (!mounted) return;
        setShipments(s || []);
        setPayables(p || []);
        setPettyCash(pc || []);
        setFleetTypes(f || []);
      } catch (e) {
        console.error("Dashboard data error:", e);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchAll();

    return () => {
      mounted = false;
    };
  }, []);

  return { shipments, payables, pettyCash, fleetTypes, loading };
}

