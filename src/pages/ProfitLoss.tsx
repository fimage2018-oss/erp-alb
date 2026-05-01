import { useState, useEffect, useMemo } from 'react';
import { pettyCashApi } from '../services/api/pettyCash';
import { shipmentApi } from '../services/api/shipment';
import { formatIDR } from '../utils/format';
import { getCurrentMonth } from '../utils/date';
import { buildProfitLossAnalytics } from '../features/reports/analytics';

import { IconPrint, IconInfo } from '../components/Icons';

const formatPct = (num: number) => `${num.toFixed(1)}%`;

const ProfitLoss = () => {
  const [shipments, setShipments] = useState<any[]>([]);
  const [payables, setPayables] = useState<any[]>([]);
  const [pettyCash, setPettyCash] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() => getCurrentMonth());
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [taxMode, setTaxMode] = useState<'final' | 'badan'>('final'); // PPh Final 0.5% vs PPh Badan 22%

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [sData, pData, pcData] = await Promise.all([
          shipmentApi.getDetailed(),
          shipmentApi.getPayablesDetailed(),
          pettyCashApi.getAll(),
        ]);
        if (!mounted) return;
        setShipments(sData || []);
        setPayables(pData || []);
        setPettyCash(pcData || []);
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
    return buildProfitLossAnalytics(shipments, payables, pettyCash, selectedMonth, viewMode, taxMode);
  }, [shipments, payables, pettyCash, selectedMonth, viewMode, taxMode]);

  const d = processData;
  const trendMax = Math.max(...d.trendData.map(t => t.revenue), 1);

  const handlePrint = () => { window.print(); };

  const categoryLabels: Record<string, string> = {
    'BBM': 'Bahan Bakar Minyak',
    'TOL': 'Tol & Retribusi Jalan',
    'PARKIR': 'Parkir & Retribusi Unit',
    'BONGKAR MUAT': 'Tenaga Bongkar Muat',
    'ATK': 'ATK & Perlengkapan Kantor',
    'KONSUMSI': 'Konsumsi & Logistik Staff',
    'LAIN': 'Operational Expense Misc',
  };

  return (
    <div className="animate-page-fade">

      <div style={{ marginBottom: '48px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '4px' }}>FINANCIAL PERFORMANCE & AUDIT</div>
          <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1px', margin: 0 }}>Profit & Loss Statement</h1>
          <div style={{ fontSize: '12px', color: 'var(--text3)', fontWeight: 800, marginTop: '4px' }}>
            PERIOD: <span style={{ color: 'var(--accent)', fontFamily: 'var(--mono)' }}>{d.periodLabel.toUpperCase()}</span> • TRANSACTIONS: <span style={{ color: 'var(--text)', fontFamily: 'var(--mono)' }}>{d.tripCount}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ display: 'flex', background: 'var(--bg)', borderRadius: '10px', border: '1.5px solid var(--border)', padding: '2px' }}>
            {(['monthly', 'yearly'] as const).map(m => (
              <button key={m} onClick={() => setViewMode(m)} style={{
                padding: '8px 16px', fontSize: '10px', fontWeight: 950, border: 'none', cursor: 'pointer', borderRadius: '8px',
                background: viewMode === m ? 'var(--sidebar-bg)' : 'transparent',
                color: viewMode === m ? '#fff' : 'var(--text3)',
                transition: '0.2s'
              }}>
                {m.toUpperCase()}
              </button>
            ))}
          </div>
          <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="date-input" style={{ width: '180px', margin: 0 }} />
          <button className="btn btn-accent" onClick={handlePrint} style={{ padding: '12px 24px', fontWeight: 950 }}><IconPrint size={14}/> PRINT AUDIT</button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '100px', textAlign: 'center', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.1em' }}>SYNCHRONIZING FINANCIAL DATA...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '40px' }}>

          <div className="panel" style={{ margin: 0, padding: 0 }}>
            <div style={{ padding: '32px 40px', borderBottom: '1px solid var(--border)', background: 'var(--bg)', borderTopLeftRadius: '24px', borderTopRightRadius: '24px' }}>
              <div style={{ fontSize: '11px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.1em' }}>CONSOLIDATED INCOME STATEMENT</div>
            </div>
            <div style={{ padding: '40px' }}>

              <PLSection title="PENDAPATAN USAHA (REVENUE)">
                <PLLine label="Logistics & Delivery Revenue" value={d.totalRevenue} />
                <PLTotal label="TOTAL REVENUE" value={d.totalRevenue} color="var(--text)" />
              </PLSection>

              <PLSection title="HARGA POKOK PENJUALAN (COGS)">
                <PLLine label="Vendor & Subcontractor Fees" value={d.vendorCosts} negative />
                {Object.entries(d.hppBreakdown).map(([cat, val]) => (
                  <PLLine key={cat} label={categoryLabels[cat] || cat} value={val as number} negative />
                ))}
                <PLTotal label="TOTAL OPERATIONAL COSTS (COGS)" value={d.totalHPP} color="var(--rust)" negative />
              </PLSection>

              <PLGrandLine label="GROSS PROFIT" value={d.grossProfit} sub={`MARGIN RATIO: ${formatPct(d.grossMargin)}`} positive={d.grossProfit >= 0} />

              <PLSection title="BEBAN OPERASIONAL (OPEX)">
                {Object.entries(d.opexBreakdown).map(([cat, val]) => (
                  <PLLine key={cat} label={categoryLabels[cat] || cat} value={val as number} negative />
                ))}
                {Object.keys(d.opexBreakdown).length === 0 && (
                  <div style={{ fontSize: '11px', color: 'var(--text3)', padding: '12px 0', fontWeight: 800 }}>NO OPERATIONAL EXPENSES RECORDED</div>
                )}
                <PLTotal label="TOTAL OPERATIONAL EXPENSE" value={d.totalOpex} color="var(--rust)" negative />
              </PLSection>

              <PLGrandLine label="NET OPERATING INCOME" value={d.netProfitBeforeTax} sub={`NET MARGIN RATIO: ${formatPct(d.netMargin)}`} positive={d.netProfitBeforeTax >= 0} />

              <PLSection title="PROVISI PAJAK (TAXATION)">
                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                  {(['final', 'badan'] as const).map(m => (
                    <button key={m} onClick={() => setTaxMode(m)} style={{
                      padding: '6px 12px', fontSize: '10px', fontWeight: 950, borderRadius: '6px', cursor: 'pointer',
                      border: taxMode === m ? '1.5px solid var(--accent)' : '1.5px solid var(--border)',
                      background: taxMode === m ? 'var(--accent-dim)' : '#fff',
                      color: taxMode === m ? 'var(--accent)' : 'var(--text3)',
                      transition: '0.15s'
                    }}>
                      {m === 'final' ? 'PPH FINAL 0.5%' : 'PPH BADAN 22%'}
                    </button>
                  ))}
                </div>
                <PLLine label={d.taxLabel} value={d.taxAmount} negative />
              </PLSection>

              <div style={{
                marginTop: '32px', padding: '32px', borderRadius: '20px',
                background: d.netProfitAfterTax >= 0 ? 'var(--teal-dim)' : 'var(--rust-dim)',
                border: `1.5px solid ${d.netProfitAfterTax >= 0 ? 'rgba(40,167,69,0.1)' : 'rgba(220,53,69,0.1)'}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '8px' }}>NET PROFIT AFTER TAX (EAT)</div>
                    <div style={{ fontSize: '11px', color: 'var(--text3)', fontWeight: 800 }}>ESTIMATED MONTHLY INSTALLMENT (PPH 25)</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '32px', fontWeight: 950, color: d.netProfitAfterTax >= 0 ? 'var(--teal)' : 'var(--rust)', fontFamily: 'var(--mono)' }}>
                      {formatIDR(d.netProfitAfterTax)}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 950, color: 'var(--accent)', marginTop: '4px', fontFamily: 'var(--mono)' }}>
                      {formatIDR(d.monthlyInstallment)} /MO
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <SummaryCard label="GROSS REVENUE" value={formatIDR(d.totalRevenue)} color="var(--accent)" />
            <SummaryCard label="OPERATIONAL COST" value={formatIDR(d.totalHPP)} color="var(--rust)" sub={`${d.tripCount} LOGISTICS TRIPS`} />
            <SummaryCard label="OPERATING PROFIT" value={formatIDR(d.grossProfit)} color={d.grossProfit >= 0 ? 'var(--teal)' : 'var(--rust)'} sub={`MARGIN: ${formatPct(d.grossMargin)}`} />
            <SummaryCard label="TAX PROVISION" value={formatIDR(d.taxAmount)} color="var(--gold)" sub={`${d.taxRate}% ${taxMode.toUpperCase()} BASIS`} />

            <div className="panel" style={{ margin: 0 }}>
              <div className="panel-header">
                <div className="panel-title">TREND ANALYSIS (3M)</div>
              </div>
              <div style={{ padding: '32px' }}>
                {d.trendData.map((t, i) => (
                  <div key={i} style={{ marginBottom: i < 2 ? '24px' : 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 950, color: 'var(--text2)' }}>{t.label}</span>
                      <span style={{ fontSize: '11px', fontWeight: 950, color: t.profit >= 0 ? 'var(--teal)' : 'var(--rust)', fontFamily: 'var(--mono)' }}>
                        {formatIDR(t.profit)}
                      </span>
                    </div>
                    <div style={{ height: '8px', background: 'var(--bg)', borderRadius: '4px', overflow: 'hidden', marginBottom: '6px', border: '1px solid var(--border)' }}>
                      <div style={{ height: '100%', width: `${(t.revenue / trendMax) * 100}%`, background: 'var(--accent)', transition: 'width 0.8s ease' }} />
                    </div>
                    <div style={{ height: '5px', background: 'var(--bg)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.abs(t.profit) / trendMax * 100}%`, background: t.profit >= 0 ? 'var(--teal)' : 'var(--rust)', transition: 'width 0.8s ease' }} />
                    </div>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: '16px', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                  <Legend color="var(--accent)" label="REVENUE" />
                  <Legend color="var(--teal)" label="NET PROFIT" />
                </div>
              </div>
            </div>

            <div style={{ padding: '24px', borderRadius: '20px', background: 'var(--sidebar-bg)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <IconInfo size={16} color="var(--gold)" />
                <span style={{ fontSize: '10px', fontWeight: 950, letterSpacing: '0.1em' }}>FINANCIAL AUDIT NOTES</span>
              </div>
              <div style={{ fontSize: '11px', lineHeight: 1.6, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>
                {taxMode === 'final' ? (
                  "PPH FINAL 0.5% CALCULATED BASED ON GROSS REVENUE (PP 55/2022). ELIGIBLE FOR MSME WITH ANNUAL TURNOVER < 4.8B IDR. TAX IS INDEPENDENT OF OPERATIONAL PROFITABILITY."
                ) : (
                  "PPH BADAN 22% CALCULATED BASED ON FISCAL NET INCOME. MONTHLY PPH 25 INSTALLMENTS ARE RECORDED AS PREPAID TAXES FOR ANNUAL SETTLEMENT."
                )}
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

const PLSection = ({ title, children }: any) => (
  <div style={{ marginBottom: '28px' }}>
    <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
      {title}
    </div>
    {children}
  </div>
);

const PLLine = ({ label, value, negative }: any) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 6px 16px', fontSize: '13px' }}>
    <span style={{ color: 'var(--text2)', fontWeight: 800 }}>{label}</span>
    <span style={{ fontWeight: 900, fontFamily: 'var(--mono)', color: negative ? 'var(--rust)' : 'var(--text)' }}>
      {negative ? `(${formatIDR(value)})` : formatIDR(value)}
    </span>
  </div>
);

const PLTotal = ({ label, value, color, negative }: any) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '6px', borderTop: '1px dashed var(--border)', fontSize: '14px' }}>
    <span style={{ fontWeight: 950, color }}>{label}</span>
    <span style={{ fontWeight: 950, color, fontFamily: 'var(--mono)' }}>
      {negative ? `(${formatIDR(value)})` : formatIDR(value)}
    </span>
  </div>
);

const PLGrandLine = ({ label, value, sub, positive }: any) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 0', margin: '12px 0 32px', borderTop: '2px solid var(--text)', borderBottom: '2px solid var(--text)' }}>
    <div>
      <div style={{ fontSize: '13px', fontWeight: 950, letterSpacing: '-0.2px' }}>{label}</div>
      <div style={{ fontSize: '10px', color: 'var(--text3)', fontWeight: 900, marginTop: '4px' }}>{sub}</div>
    </div>
    <div style={{ fontSize: '24px', fontWeight: 950, color: positive ? 'var(--teal)' : 'var(--rust)', fontFamily: 'var(--mono)' }}>
      {formatIDR(value)}
    </div>
  </div>
);

const SummaryCard = ({ label, value, color, sub }: any) => (
  <div className="panel" style={{ padding: '28px', margin: 0 }}>
    <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '8px' }}>{label}</div>
    <div style={{ fontSize: '24px', fontWeight: 950, color, fontFamily: 'var(--mono)' }}>{value}</div>
    {sub && <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', marginTop: '4px' }}>{sub}</div>}
  </div>
);

const Legend = ({ color, label }: any) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
    <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: color }} />
    <span style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)' }}>{label}</span>
  </div>
);

export default ProfitLoss;
