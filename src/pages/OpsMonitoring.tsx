import { useState, useEffect } from 'react';
import { shipmentApi } from "../services/api/shipment";

import { IconShipment, IconJob, IconAlert, IconSearch, IconPrint } from '../components/Icons';

const OpsMonitoring = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
    setLoading(true);
    try {
        const data: any[] = await shipmentApi.getDetailed();
        setShipments(data);
    } catch (e) {
        console.error("Failed to fetch shipments:", e);
    } finally {
        setLoading(false);
    }
  };

  const stats = [
    { label: 'TOTAL BERJALAN', val: shipments.length.toString(), sub: 'Semua rute aktif', color: 'var(--accent)', icon: IconShipment },
    { label: 'DALAM PROSES', val: shipments.filter(s => s.assignment_count > 0).length.toString(), sub: 'Sudah ada armada', color: 'var(--teal)', icon: IconJob },
    { label: 'MENUNGGU ARMADA', val: shipments.filter(s => s.assignment_count === 0).length.toString(), sub: 'Dispatcher action required', color: 'var(--rust)', icon: IconAlert },
    { label: 'SELESAI', val: shipments.filter(s => s.status === 'DONE').length.toString(), sub: 'Ready to Archive', color: 'var(--gold)', icon: IconPrint },
  ];

  const getStatus = (s: any) => {
    if (s.status === 'DONE') return { label: 'SELESAI', color: 'var(--teal)', bg: 'var(--teal-dim)' };
    if (s.assignment_count > 0) return { label: 'PROSES PENGIRIMAN', color: 'var(--accent)', bg: 'var(--accent-dim)' };
    return { label: 'MENUNGGU ARMADA', color: 'var(--rust)', bg: 'var(--rust-dim)' };
  };

  const filteredShipments = shipments.filter(s => {
    const q = searchTerm.toLowerCase();
    return s.inv_no.toLowerCase().includes(q) || (s.customer_name || '').toLowerCase().includes(q);
  });

  return (
    <div className="shipment-view animate-fade-in" style={{ padding: '40px', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
        <div>
          <div className="topbar-crumb" style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.15em', opacity: 0.6 }}>LOGISTICS MANAGEMENT</div>
          <h1 className="section-title" style={{ marginBottom: 0, fontSize: '32px', fontWeight: 900 }}>Daftar Order</h1>
          <p style={{ color: 'var(--text3)', fontSize: '14px', marginTop: '4px', fontWeight: 500 }}>Status armada dan kontrol operasional harian berdasarkan database Master Data.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
           <div className="search-box" style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: '16px', padding: '12px 20px', width: '340px' }}>
              <IconSearch size={16} color="var(--text3)" />
              <input 
                type="text" 
                placeholder="Cari Invoice, Pelanggan, atau Driver..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ border: 'none', outline: 'none', fontSize: '13px', fontWeight: 600, width: '100%', marginLeft: '10px' }}
              />
           </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '48px' }}>
        {stats.map((s, i) => (
          <div key={i} className="panel stat-card" style={{ padding: '28px', borderRadius: '24px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', border: '1px solid var(--border)' }}>
             <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{ background: `${s.color}15`, padding: '14px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <s.icon size={26} color={s.color} />
                </div>
                <div>
                   <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.1em' }}>{s.label}</div>
                   <div style={{ fontSize: '32px', fontWeight: 950, color: s.color, lineHeight: 1.1 }}>{s.val}</div>
                   <div style={{ fontSize: '11px', color: 'var(--text2)', fontWeight: 600, marginTop: '2px' }}>{s.sub}</div>
                </div>
             </div>
          </div>
        ))}
      </div>

      <div className="panel" style={{ borderRadius: '24px', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div className="panel-header" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', background: '#fff' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <IconShipment size={18} color="var(--accent)" />
              <span style={{ fontSize: '12px', fontWeight: 900, letterSpacing: '0.05em' }}>TRACKING ORDER AKTIF</span>
           </div>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          {loading ? (
              <div style={{ padding: '100px', textAlign: 'center', color: 'var(--text3)', fontWeight: 800 }}>Memuat data operasional...</div>
          ) : (
              <table className="master-table">
                <thead>
                  <tr>
                    <th style={{ paddingLeft: '24px' }}>TGL MUAT</th>
                    <th>INVOICE</th>
                    <th>PELANGGAN</th>
                    <th>RUTE & TUJUAN</th>
                    <th>ARMADA / VENDOR</th>
                    <th style={{ textAlign: 'right', paddingRight: '24px' }}>STATUS OPERASIONAL</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShipments.map(s => {
                    const status = getStatus(s);
                    return (
                      <tr key={s.id} className="table-row-hover">
                        <td style={{ paddingLeft: '24px', fontSize: '11px', fontWeight: 700, color: 'var(--text3)' }}>{new Date(s.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                        <td style={{ fontWeight: 950, color: 'var(--accent)', fontSize: '14px' }}>{s.inv_no}</td>
                        <td style={{ fontWeight: 800, color: 'var(--text)' }}>{s.customer_name}</td>
                        <td style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text2)', maxWidth: '280px' }}>{s.route}</td>
                        <td>
                            {s.assignment_count > 0 ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span className="status-pill completed" style={{ fontSize: '10px', fontWeight: 900 }}>{s.assignment_count} VENDOR</span>
                                    <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--teal)' }}>✓ AKTIF</span>
                                </div>
                            ) : (
                                <span style={{ color: 'var(--rust)', fontSize: '11px', fontWeight: 900, letterSpacing: '0.02em' }}>BELUM ADA ARMADA</span>
                            )}
                        </td>
                        <td style={{ textAlign: 'right', paddingRight: '24px' }}>
                          <div style={{ 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            gap: '8px', 
                            padding: '8px 16px', 
                            borderRadius: '24px', 
                            background: status.bg, 
                            color: status.color,
                            fontSize: '11px',
                            fontWeight: 900
                          }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: status.color }}></div>
                            {status.label}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
          )}
          {!loading && filteredShipments.length === 0 && (
              <div style={{ padding: '100px', textAlign: 'center', color: 'var(--text3)', fontWeight: 700 }}>
                  Tidak ada order aktif saat ini.
              </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OpsMonitoring;
