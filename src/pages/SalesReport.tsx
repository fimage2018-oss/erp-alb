import { useState, useEffect, useMemo } from 'react';
import { pettyCashApi } from '../services/api/pettyCash';
import { shipmentApi } from '../services/api/shipment';
import { formatIDR } from '../utils/format';
import { getCurrentMonth } from '../utils/date';
import { buildSalesAnalytics } from '../features/reports/analytics';
import { Button } from '../components/Button';
import { exportService } from '../services/export';

const SalesReport = ({ onNavigate }: any) => {
  const [shipments, setShipments] = useState<any[]>([]);
  const [payables, setPayables] = useState<any[]>([]);
  const [pettyCash, setPettyCash] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() => getCurrentMonth());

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
    return buildSalesAnalytics(shipments, payables, pettyCash, selectedMonth);
  }, [shipments, payables, pettyCash, selectedMonth]);

  const { totalRevenue, vendorCosts, pettyCashCosts, netProfit, topCustomers, areaPoints, points, transactions, monthName } = processData;

  // Handler untuk export transaksi ke Excel
  const handleExportTransactions = async () => {
    try {
      setExporting(true);
      const exportData = transactions.map(t => ({
        'No. Manifest': t.inv_no,
        'Tanggal': t.date,
        'Pelanggan': t.customer_name,
        'Omset (IDR)': formatIDR(t.total_invoice),
        'Biaya (IDR)': formatIDR(t.total_invoice - t.profit),
        'Profit (IDR)': formatIDR(t.profit),
        'Margin %': t.margin.toFixed(2),
      }));

      exportService.toExcel(
        exportData,
        `Laporan-Transaksi-${selectedMonth}`,
        {
          'No. Manifest': 'No. Manifest',
          'Tanggal': 'Tanggal',
          'Pelanggan': 'Pelanggan',
          'Omset (IDR)': 'Omset (IDR)',
          'Biaya (IDR)': 'Biaya (IDR)',
          'Profit (IDR)': 'Profit (IDR)',
          'Margin %': 'Margin %',
        }
      );
    } catch (error) {
      console.error('Export failed:', error);
      alert('Gagal mengekspor data. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="sales-report animate-page-fade">
      
      <div style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '4px' }}>INTELIJEN BISNIS & LAPORAN</div>
          <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1px', margin: 0 }}>Laporan Omset & Profitabilitas</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text3)' }}>PERIODE:</span>
          <input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ 
              padding: '10px 16px', 
              borderRadius: '12px', 
              border: '1.5px solid var(--border)', 
              background: '#fff',
              fontSize: '14px', 
              fontWeight: 800, 
              outline: 'none',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
            }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '100px', textAlign: 'center' }}>
            <div className="spinner-mini" style={{ borderTopColor: 'var(--accent)', margin: '0 auto 16px' }}></div>
            <div style={{ fontWeight: 800, color: 'var(--text3)', fontSize: '14px' }}>Sinkronisasi Data Keuangan...</div>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '32px', marginBottom: '32px' }}>
            
            {/* REVENUE TREND */}
            <div className="panel" style={{ margin: 0 }}>
              <div className="panel-header" style={{ background: '#fff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                   <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent)' }}></div>
                   <div className="panel-title" style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.05em' }}>TREN OMSET HARIAN — {monthName}</div>
                </div>
              </div>
              <div className="panel-body" style={{ padding: '32px' }}>
                <div style={{ height: '180px', marginBottom: '40px', position: 'relative' }}>
                   {/* Grid Lines */}
                   <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', opacity: 0.05, pointerEvents: 'none' }}>
                      {[1,2,3,4].map(i => <div key={i} style={{ borderTop: '1px solid #000', width: '100%' }}></div>)}
                   </div>
                   <svg viewBox="0 0 400 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                      <defs>
                        <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.1 }} />
                          <stop offset="100%" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
                        </linearGradient>
                      </defs>
                      <polyline points={areaPoints} fill="url(#grad)" />
                      <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                   </svg>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
                   <StatItem label="TOTAL OMSET" value={formatIDR(totalRevenue)} color="var(--text)" />
                   <StatItem label="BIAYA VENDOR" value={formatIDR(vendorCosts)} color="var(--text2)" />
                   <StatItem label="BIAYA OPS" value={formatIDR(pettyCashCosts)} color="var(--text2)" />
                </div>
              </div>
            </div>

            {/* NET PROFIT CARD */}
            <div className="panel" style={{ margin: 0, background: netProfit >= 0 ? 'var(--sidebar-bg)' : '#000', color: '#fff', border: 'none' }}>
               <div style={{ padding: '40px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div style={{ fontSize: '10px', fontWeight: 900, opacity: 0.5, letterSpacing: '0.15em', marginBottom: '12px' }}>LABA BERSIH (EBIT)</div>
                  <div style={{ fontSize: '42px', fontWeight: 950, letterSpacing: '-1.5px', color: netProfit >= 0 ? 'var(--teal)' : 'var(--rust)', fontFamily: 'var(--mono)' }}>
                     {formatIDR(netProfit)}
                  </div>
                  <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between' }}>
                     <div style={{ fontSize: '12px', opacity: 0.6, fontWeight: 700 }}>MARGIN PROFIT</div>
                     <div style={{ fontSize: '14px', fontWeight: 900, color: '#fff' }}>{totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0}%</div>
                  </div>
                  <p style={{ fontSize: '11px', opacity: 0.4, marginTop: '24px', lineHeight: 1.5 }}>
                     *Hasil omset dikurangi biaya vendor dan biaya operasional yang telah disetujui.
                  </p>
               </div>
            </div>

          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: '32px' }}>
            {/* RANKING CUSTOMER */}
            <div className="panel" style={{ margin: 0 }}>
              <div className="panel-header" style={{ background: '#fff' }}>
                <div className="panel-title" style={{ fontSize: '11px', fontWeight: 900 }}>TOP 5 PELANGGAN — {monthName}</div>
              </div>
              <div style={{ padding: '8px' }}>
                <table style={{ border: 'none' }}>
                  <tbody>
                    {topCustomers.map((c, i) => (
                      <tr key={c.name} style={{ border: 'none' }}>
                        <td style={{ width: '40px', padding: '16px', fontWeight: 900, color: 'var(--text3)', fontSize: '14px' }}>{i + 1}</td>
                        <td style={{ padding: '16px 8px' }}>
                           <div style={{ fontWeight: 800, fontSize: '13px' }}>{c.name}</div>
                           <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text3)', marginTop: '4px' }}>{c.trips} PENGIRIMAN</div>
                        </td>
                        <td style={{ padding: '16px', textAlign: 'right', fontWeight: 900, fontFamily: 'var(--mono)', fontSize: '13px' }}>
                           {formatIDR(c.rev)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TRANSACTION TABLE */}
            <div className="panel" style={{ margin: 0 }}>
              <div className="panel-header" style={{ background: '#fff' }}>
                <div className="panel-title" style={{ fontSize: '11px', fontWeight: 900 }}>REKAPITULASI TRANSAKSI</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                   <Button
                     variant="secondary"
                     size="sm"
                     onClick={handleExportTransactions}
                     loading={exporting}
                   >
                     📊 EXPORT EXCEL
                   </Button>
                </div>
              </div>
              <div className="table-container" style={{ maxHeight: '400px' }}>
                 <table className="master-table">
                   <thead>
                     <tr>
                       <th style={{ paddingLeft: '32px' }}>NO. MANIFEST / TGL</th>
                       <th>PELANGGAN</th>
                       <th style={{ textAlign: 'right' }}>OMSET (IDR)</th>
                       <th style={{ textAlign: 'right' }}>BIAYA (IDR)</th>
                       <th style={{ textAlign: 'right', paddingRight: '32px' }}>PROFIT (IDR)</th>
                     </tr>
                   </thead>
                   <tbody>
                     {transactions.map(t => (
                       <tr key={t.id} onClick={() => onNavigate(`invoice:${t.id}`)} className="table-row-hover">
                         <td style={{ paddingLeft: '32px' }}>
                            <div style={{ fontWeight: 950, color: 'var(--accent)', fontFamily: 'var(--mono)', fontSize: '13px' }}>{t.inv_no}</div>
                            <div style={{ fontWeight: 900, color: 'var(--text3)', fontSize: '10px' }}>{t.date}</div>
                         </td>
                         <td style={{ fontWeight: 900, fontSize: '13px' }}>{t.customer_name}</td>
                         <td style={{ textAlign: 'right', fontWeight: 950, fontFamily: 'var(--mono)' }}>{formatIDR(t.total_invoice)}</td>
                         <td style={{ textAlign: 'right', fontWeight: 950, color: 'var(--rust)', fontFamily: 'var(--mono)' }}>{formatIDR(t.total_invoice - t.profit)}</td>
                         <td style={{ textAlign: 'right', fontWeight: 950, color: t.profit >= 0 ? 'var(--teal)' : 'var(--rust)', fontFamily: 'var(--mono)', paddingRight: '32px' }}>{formatIDR(t.profit)}</td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const StatItem = ({ label, value, color }: any) => (
  <div>
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.05em', marginBottom: '8px' }}>{label}</div>
    <div style={{ fontSize: '18px', fontWeight: 900, color: color, fontFamily: 'var(--mono)' }}>{value}</div>
  </div>
);


export default SalesReport;
