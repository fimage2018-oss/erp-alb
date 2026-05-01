import { useMemo, useState, useEffect } from 'react';
import { buildDashboardAnalytics } from '../features/dashboard/analytics/buildDashboardAnalytics';
import { useDashboardData } from '../features/dashboard/hooks/useDashboardData';
import { activityLogApi, type ActivityLogItem } from '../services/api/activityLog';
import { formatIDR } from '../utils/format';

import { 
    IconShipment, 
    IconPayables, 
    IconSales
} from '../components/Icons';

const Dashboard = ({ user, onNavigate }: any) => {
  const { shipments, payables, pettyCash, fleetTypes, loading } = useDashboardData();
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const data = await activityLogApi.getRecent(12);
        setActivityLogs(data || []);
      } catch (e) {
        console.error("Dashboard activity log error:", e);
      }
    };
    fetchActivity();
  }, []);

  const hour = now.getHours();
  const greeting = hour < 12 ? 'GOOD MORNING' : hour < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';

  const {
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
    alerts,
    unpaidCount,
    fleetUtil,
  } = useMemo(
    () => buildDashboardAnalytics(shipments, payables, pettyCash, fleetTypes),
    [shipments, payables, pettyCash, fleetTypes]
  );

  if (loading) {
    return <div style={{ padding: '100px', textAlign: 'center', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.1em' }}>SYNCHRONIZING CORE SYSTEMS...</div>;
  }

  const unassignedCount = shipments.filter((s: any) => (s.assignment_count || 0) === 0 && s.status !== 'DONE' && s.status !== 'PAID').length;
  const lowCash = pettyBalance >= 0 && pettyBalance < 500000;
  const criticalCount = Number(unassignedCount > 0) + Number(unpaidCount > 0) + Number(lowCash);
  const systemState = criticalCount >= 2 ? 'CRITICAL' : criticalCount === 1 ? 'WARNING' : 'NORMAL';

  return (
    <div className="dashboard-premium animate-page-fade">
      <div style={{ marginBottom: '24px' }}>
        <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.15em' }}>OPERATIONS CONTROL</div>
        <h1 style={{ fontSize: '32px', fontWeight: 950, margin: '8px 0 6px 0' }}>
          Selamat {greeting === 'GOOD MORNING' ? 'Pagi' : greeting === 'GOOD AFTERNOON' ? 'Siang' : 'Malam'}, {user?.name?.toUpperCase() || 'COMMANDER'}
        </h1>
        <div style={{ fontSize: '12px', color: 'var(--text3)', fontWeight: 800 }}>
          {now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()} • {now.toLocaleTimeString('id-ID')}
        </div>
      </div>

      {/* 1) Critical first */}
      <div className="panel" style={{ padding: '24px', marginBottom: '24px', border: `2px solid ${systemState === 'CRITICAL' ? 'var(--rust)' : systemState === 'WARNING' ? 'var(--gold)' : 'var(--teal)'}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ fontSize: '12px', fontWeight: 950 }}>SYSTEM STATUS: {systemState}</div>
          <div style={{ fontSize: '11px', color: 'var(--text3)', fontWeight: 800 }}>{criticalCount} active issues</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <IssueTile
            title="Unassigned Shipments"
            value={unassignedCount}
            status={unassignedCount > 0 ? 'bad' : 'ok'}
            actionLabel={unassignedCount > 0 ? 'Open Monitoring Sales Order' : undefined}
            onAction={unassignedCount > 0 ? () => onNavigate?.('ops-monitoring') : undefined}
          />
          <IssueTile
            title="Unpaid AR Invoices"
            value={unpaidCount}
            status={unpaidCount > 0 ? 'bad' : 'ok'}
            actionLabel={unpaidCount > 0 ? 'Open Monitoring Sales Order' : undefined}
            onAction={unpaidCount > 0 ? () => onNavigate?.('ops-monitoring') : undefined}
          />
          <IssueTile
            title="Petty Cash Alert"
            value={lowCash ? 'LOW' : 'OK'}
            status={lowCash ? 'bad' : 'ok'}
            actionLabel={lowCash ? 'Open Monitoring Sales Order' : undefined}
            onAction={lowCash ? () => onNavigate?.('ops-monitoring') : undefined}
          />
        </div>
      </div>

      {/* 2) Alert triage then operations */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '24px', marginBottom: '24px' }}>
        <div className="panel" style={{ padding: '24px' }}>
          <div style={{ fontSize: '11px', fontWeight: 950, letterSpacing: '0.1em', color: 'var(--text3)', marginBottom: '12px' }}>ALERT TRIAGE</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {alerts.map((a, i) => (
              <div key={i} style={{ border: '1px solid var(--border)', borderLeft: `4px solid ${a.color}`, borderRadius: '10px', padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 900 }}>{a.title}</div>
                <div style={{ fontSize: '10px', color: 'var(--text3)', marginTop: '4px' }}>{a.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel" style={{ padding: '24px' }}>
          <div style={{ fontSize: '11px', fontWeight: 950, letterSpacing: '0.1em', color: 'var(--text3)', marginBottom: '18px' }}>OPERATIONS STATUS</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
            <KpiCard label="TOTAL SHIPMENTS" value={totalOrders.toString()} sub={`${activeOrders} active`} color="accent" icon={IconShipment} />
            <KpiCard label="COMPLETED" value={paidOrders.toString()} sub="paid/done" color="teal" icon={IconSales} />
            <KpiCard label="FLEET UTILIZATION" value={`${fleetUtil}%`} sub="assigned vs fleet" color={fleetUtil > 85 ? 'rust' : 'gold'} icon={IconPayables} />
          </div>
          <div style={{ height: '8px', background: 'var(--bg)', borderRadius: '100px', overflow: 'hidden' }}>
            <div style={{ width: `${fleetUtil}%`, height: '100%', background: fleetUtil > 85 ? 'var(--rust)' : 'var(--accent)' }} />
          </div>
        </div>
      </div>

      {/* 3) Financial overview then analytics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '24px', marginBottom: '24px' }}>
        <div className="panel" style={{ padding: '24px' }}>
          <div style={{ fontSize: '11px', fontWeight: 950, letterSpacing: '0.1em', color: 'var(--text3)', marginBottom: '16px' }}>FINANCIAL OVERVIEW</div>
          <SimpleMetric label="Petty Cash Balance" value={formatIDR(pettyBalance)} />
          <SimpleMetric label="AR Outstanding" value={formatIDR(arOutstanding)} />
          <SimpleMetric label="AP Outstanding" value={formatIDR(apOutstanding)} />
          <SimpleMetric label="Revenue" value={formatIDR(totalRevenue)} />
          <SimpleMetric label="Margin" value={`${marginPercent}%`} />
        </div>

        <div className="panel" style={{ padding: '24px' }}>
          <div style={{ fontSize: '11px', fontWeight: 950, letterSpacing: '0.1em', color: 'var(--text3)', marginBottom: '16px' }}>THROUGHPUT ANALYTICS (14 DAYS)</div>
          <div style={{ height: '180px', display: 'flex', alignItems: 'flex-end', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
            {dailyVolume.map((d, i) => {
              const pct = maxVolume > 0 ? (d.count / maxVolume) * 100 : 0;
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                  <div style={{ fontSize: '9px', color: 'var(--text2)' }}>{d.count || ''}</div>
                  <div style={{ width: '100%', height: `${Math.max(pct, 2)}%`, background: 'var(--accent)', borderRadius: '4px 4px 2px 2px' }} />
                  <div style={{ fontSize: '8px', color: 'var(--text3)' }}>{d.label}</div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: '12px', fontSize: '11px', color: 'var(--text3)' }}>Avg daily: {avgDaily} orders/day</div>
        </div>
      </div>

      {/* 4) Analytics + Activity visibility */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', gap: '24px' }}>
         <div className="panel" style={{ padding: '32px' }}>
            <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '24px' }}>RUTE TERAMAI (VOLUME)</div>
            {topRoutes.map(([route, data], i) => (
               <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 950, width: '20px', color: 'var(--text3)', fontFamily: 'var(--mono)' }}>{String(i + 1).padStart(2, '0')}</div>
                  <div style={{ flex: 1 }}>
                     <div style={{ fontSize: '13px', fontWeight: 950 }}>{route}</div>
                     <div style={{ height: '5px', background: 'var(--bg)', borderRadius: '100px', marginTop: '6px' }}>
                        <div style={{ height: '100%', width: `${(data.count / topRoutes[0][1].count) * 100}%`, background: 'var(--accent)', borderRadius: '100px' }} />
                     </div>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 950, fontFamily: 'var(--mono)' }}>{data.count}</div>
               </div>
            ))}
         </div>

         <div className="panel" style={{ padding: '32px' }}>
            <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '24px' }}>CUSTOMER TERBESAR (OMSET)</div>
            {topCustomers.map(([name, rev], i) => (
               <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                  <div style={{ flex: 1 }}>
                     <div style={{ fontSize: '13px', fontWeight: 950 }}>{name}</div>
                     <div style={{ height: '5px', background: 'var(--bg)', borderRadius: '100px', marginTop: '6px' }}>
                        <div style={{ height: '100%', width: `${(rev / maxCustRev) * 100}%`, background: 'var(--teal)', borderRadius: '100px' }} />
                     </div>
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 950, color: 'var(--teal)', fontFamily: 'var(--mono)' }}>{formatIDR(rev)}</div>
               </div>
            ))}
         </div>

         <div className="panel" style={{ padding: '32px' }}>
            <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '24px' }}>ACTIVITY TIMELINE</div>
            {activityLogs.map((log) => (
               <div key={log.id} style={{ display: 'flex', gap: '12px', marginBottom: '12px', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent)', marginTop: '6px' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '11px', fontWeight: 900 }}>{log.action} • {log.entity}</div>
                    <div style={{ fontSize: '10px', color: 'var(--text3)' }}>{log.user} • {new Date(log.timestamp).toLocaleString('id-ID')}</div>
                  </div>
               </div>
            ))}
            {activityLogs.length === 0 && (
                <div style={{ padding: '40px', textAlign: 'center', fontSize: '11px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.1em' }}>NO RECENT ACTIVITY LOGS</div>
            )}
         </div>
      </div>
    </div>
  );
};

const KpiCard = ({ label, value, sub, color, icon: Icon }: any) => (
  <div className="panel" style={{ padding: '18px', border: '1.5px solid var(--border)', position: 'relative', overflow: 'hidden', margin: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
         <div style={{ width: '40px', height: '40px', background: `var(--${color}-dim)`, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid var(--${color})` }}>
            <Icon size={20} color={`var(--${color})`} />
         </div>
         <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.15em' }}>{label}</div>
      </div>
      <div style={{ fontSize: '28px', fontWeight: 950, color: 'var(--text)', marginBottom: '8px', letterSpacing: '-1.2px', fontFamily: value.includes('Rp') ? 'var(--mono)' : 'inherit' }}>{value}</div>
      <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.02em' }}>{sub}</div>
  </div>
);

const IssueTile = ({
  title,
  value,
  status,
  actionLabel,
  onAction,
}: {
  title: string;
  value: string | number;
  status: 'ok' | 'bad';
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '12px', background: status === 'bad' ? 'var(--rust-dim)' : 'var(--teal-dim)' }}>
    <div style={{ fontSize: '10px', color: 'var(--text3)', fontWeight: 800 }}>{title.toUpperCase()}</div>
    <div style={{ fontSize: '22px', fontWeight: 950, marginTop: '4px', color: status === 'bad' ? 'var(--rust)' : 'var(--teal)' }}>{value}</div>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        style={{
          marginTop: '8px',
          fontSize: '10px',
          fontWeight: 900,
          padding: '6px 10px',
          borderRadius: '8px',
          border: '1px solid var(--border)',
          background: '#fff',
          cursor: 'pointer',
        }}
      >
        {actionLabel}
      </button>
    )}
  </div>
);

const SimpleMetric = ({ label, value }: { label: string; value: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
    <span style={{ fontSize: '11px', color: 'var(--text3)', fontWeight: 800 }}>{label}</span>
    <span style={{ fontSize: '12px', fontWeight: 900 }}>{value}</span>
  </div>
);

export default Dashboard;
