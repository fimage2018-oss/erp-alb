import { useState, useEffect, useMemo } from 'react';
import { masterApi } from '../services/api/master';
import { pettyCashApi } from '../services/api/pettyCash';
import { shipmentApi } from '../services/api/shipment';
import { formatIDRShort } from '../utils/format';
import { buildJobReportAnalytics } from '../features/reports/analytics';

const JobReport = () => {
  const [period, setPeriod] = useState('Month');
  const [selectedFleet, setSelectedFleet] = useState('All');
  const [shipments, setShipments] = useState<any[]>([]);
  const [payables, setPayables] = useState<any[]>([]);
  const [pettyCash, setPettyCash] = useState<any[]>([]);
  const [fleetTypes, setFleetTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [sData, pData, pcData, fData] = await Promise.all([
          shipmentApi.getDetailed(),
          shipmentApi.getPayablesDetailed(),
          pettyCashApi.getAll(),
          masterApi.getFleetTypes().catch(() => []), // Fallback if not available
        ]);
        if (!mounted) return;
        setShipments(sData || []);
        setPayables(pData || []);
        setPettyCash(pcData || []);
        setFleetTypes(fData || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchData();
    return () => { mounted = false; };
  }, []);

  const processData = useMemo(() => {
    return buildJobReportAnalytics(shipments, payables, pettyCash, fleetTypes, period, selectedFleet);
  }, [shipments, payables, pettyCash, fleetTypes, period, selectedFleet]);

  const { trips, vendorBills, pettyCashTotal, apPending, totalOps, topVendors, maxVendorTotal, fleetUtilization, topRoutes, availableFleets } = processData;

  return (
    <div className="job-report animate-fade-in" style={{ paddingBottom: '40px' }}>

      <div style={{ marginBottom: '40px' }}>
        <div className="topbar-crumb">OPERATIONAL REPORTS</div>
        <h1 className="section-title" style={{ marginBottom: 0 }}>Job Performance</h1>
      </div>

      {/* FILTER BAR - MACOS SEGMENTED STYLE */}
      <div className="panel" style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '16px 24px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', background: 'rgba(0,0,0,0.05)', padding: '3px', borderRadius: '8px' }}>
            {['Week', 'Month', 'Quarter', 'Year'].map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{
                padding: '6px 16px', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: 600,
                background: p === period ? '#fff' : 'transparent',
                boxShadow: p === period ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
                color: p === period ? '#000' : 'var(--text2)',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}>{p}</button>
            ))}
          </div>
          <select
            style={{ ...inputStyle, width: '180px' }}
            value={selectedFleet}
            onChange={(e) => setSelectedFleet(e.target.value)}
          >
            <option value="All">All Vehicle Types</option>
            {availableFleets.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
            <option value="Unknown">Unknown / None</option>
          </select>
          <button className="btn btn-accent" style={{ marginLeft: 'auto' }}>Export PDF</button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', fontWeight: 700, color: 'var(--text3)' }}>Memuat laporan performa...</div>
      ) : (
        <>
          {/* KPI ROW */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '20px', marginBottom: '32px' }}>
            <KpiCell label="Trips" value={trips} color="gold" />
            <KpiCell label="Vendor Bills" value={formatIDRShort(vendorBills)} color="rust" />
            <KpiCell label="Petty Cash" value={formatIDRShort(pettyCashTotal)} color="purple" />
            <KpiCell label="AP Pending" value={formatIDRShort(apPending)} color="rust" />
            <KpiCell label="Total Ops" value={formatIDRShort(totalOps)} color="accent" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px' }}>

            <div className="panel">
              <div className="panel-header"><div className="panel-title">Vendor Cost Breakdown</div></div>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>#</th>
                      <th>VENDOR</th>
                      <th>VEHICLE</th>
                      <th>TRIPS</th>
                      <th>TOTAL COST</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topVendors.length === 0 && (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--text3)' }}>Belum ada data vendor.</td></tr>
                    )}
                    {topVendors.map((v, i) => (
                      <VendorRow
                        key={v.name}
                        rank={i + 1}
                        name={v.name}
                        fleet={v.fleet}
                        trips={v.trips}
                        total={formatIDRShort(v.total)}
                        pct={`${(v.total / maxVendorTotal) * 100}%`}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="panel">
                <div className="panel-header"><div className="panel-title">Fleet Utilization</div></div>
                <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', padding: '24px' }}>
                  {fleetUtilization.length === 0 && (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text3)', fontSize: '12px' }}>Belum ada data armada.</div>
                  )}
                  {fleetUtilization.map(f => (
                    <FleetChip key={f.name} name={f.name} val={f.count} sub={`${f.pct}%`} color={f.color} />
                  ))}
                </div>
              </div>

              <div className="panel">
                <div className="panel-header"><div className="panel-title">Top Routes</div></div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ fontSize: '13px' }}>
                    <thead><tr><th>ROUTE</th><th>TRIPS</th><th>MARGIN</th></tr></thead>
                    <tbody>
                      {topRoutes.length === 0 && (
                        <tr><td colSpan={3} style={{ textAlign: 'center', padding: '16px', color: 'var(--text3)' }}>Belum ada data rute.</td></tr>
                      )}
                      {topRoutes.map(r => (
                        <tr key={r.route}>
                          <td style={{ fontWeight: 600 }}>{r.route}</td>
                          <td style={{ textAlign: 'center', fontWeight: 600 }}>{r.trips}</td>
                          <td style={{ color: r.margin >= 0 ? 'var(--teal)' : 'var(--rust)', fontWeight: 700 }}>{r.margin.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        </>
      )}

    </div>
  );
};

const KpiCell = ({ label, value, color }: any) => (
  <div className="panel" style={{ marginBottom: 0, textAlign: 'center' }}>
    <div style={{ padding: '20px' }}>
      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '20px', fontWeight: 700, color: `var(--${color})` }}>{value}</div>
    </div>
  </div>
);

const VendorRow = ({ rank, name, fleet, trips, total, pct }: any) => (
  <tr>
    <td style={{ textAlign: 'center' }}><span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text3)' }}>{rank}</span></td>
    <td style={{ fontWeight: 600 }}>{name}</td>
    <td><span className="badge" style={{ background: 'var(--bg)', color: 'var(--text2)' }}>{fleet}</span></td>
    <td style={{ textAlign: 'center', fontWeight: 600 }}>{trips}</td>
    <td>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ flex: 1, height: '4px', background: 'rgba(0,0,0,0.03)', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ width: pct, height: '100%', background: 'var(--accent)' }}></div>
        </div>
        <span style={{ fontSize: '11px', fontWeight: 700, width: '60px', textAlign: 'right' }}>{total}</span>
      </div>
    </td>
  </tr>
);

const FleetChip = ({ name, val, sub, color }: any) => (
  <div style={{ padding: '20px', background: 'var(--bg)', borderRadius: '12px', textAlign: 'center' }}>
    <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text3)' }}>{name}</div>
    <div style={{ fontSize: '20px', fontWeight: 700, margin: '4px 0', color: `var(--${color})` }}>{val}</div>
    <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text2)' }}>{sub}</div>
  </div>
);

const inputStyle = { background: '#fff', border: '1.5px solid var(--border)', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, outline: 'none' };

export default JobReport;
