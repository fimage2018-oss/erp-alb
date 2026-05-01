import { useState, useEffect, useRef } from 'react';
import { shipmentApi } from "../services/api/shipment";

import { 
    IconReceivables, 
    IconSearch, 
    IconPrint
} from '../components/Icons';

// --- HELPER COMPONENTS ---
const labelStyle = { fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '6px', display: 'block', letterSpacing: '0.1em', textTransform: 'uppercase' };
const inputStyle = { background: '#fff', border: '1.5px solid var(--border)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 700, outline: 'none', width: '100%', color: 'var(--text)', transition: '0.2s focus' };

const StatCard = ({ label, value, color }: any) => (
  <div className="panel" style={{ padding: '24px', margin: 0 }}>
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '8px', letterSpacing: '0.1em' }}>{label}</div>
    <div style={{ fontSize: '24px', fontWeight: 950, color: color, fontFamily: 'var(--mono)' }}>{value}</div>
  </div>
);

const AR = ({ onNavigate }: any) => {
  const [shipments, setShipments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [payingShipment, setPayingShipment] = useState<any>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [isCash, setIsCash] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'unpaid' | 'paid'>('unpaid');

  const payRef = useRef({ payingShipment, payAmount, isCash });
  useEffect(() => { payRef.current = { payingShipment, payAmount, isCash }; }, [payingShipment, payAmount, isCash]);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const data: any[] = await shipmentApi.getDetailed();
      setShipments(data || []);
    } catch (e) { console.error(e); } 
  };

  const startPaymentProcess = () => {
    if (payAmount <= 0) return;
    if (isCash) setCountdown(5);
    else handleProcessPayment();
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) { const t = setTimeout(() => setCountdown(countdown - 1), 1000); return () => clearTimeout(t); }
    else handleProcessPayment();
  }, [countdown]);

  const handleProcessPayment = async () => {
    const { payingShipment: s, payAmount: amt, isCash: cash } = payRef.current;
    try {
      await shipmentApi.recordShipmentPayment(s.id, parseFloat(amt.toString()), cash);
      setCountdown(null); setPayingShipment(null); setPayAmount(0); fetchData();
    } catch (e) { setCountdown(null); alert("Gagal: " + e); }
  };

  const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  
  const handleNumChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    let num = clean ? parseInt(clean, 10) : 0;
    const maxAmount = payingShipment ? payingShipment.total_invoice - payingShipment.paid_amount : 0;
    if (num > maxAmount) num = maxAmount;
    setPayAmount(num);
  };

  const filtered = shipments.filter(s => 
    (activeTab === 'unpaid' ? s.status !== 'PAID' : s.status === 'PAID') &&
    (s.inv_no.toLowerCase().includes(searchTerm.toLowerCase()) || (s.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
  const totalReceivable = shipments.filter(s => s.status !== 'PAID').reduce((acc, curr) => acc + (curr.total_invoice - curr.paid_amount), 0);
  const totalCollected = shipments.filter(s => s.status === 'PAID').reduce((acc, curr) => acc + curr.total_invoice, 0);

  return (
    <div className="ar-page animate-page-fade">
      <div className="panel animate-page-fade" style={{ padding: '40px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.2em', marginBottom: '8px' }}>ADMINISTRASI PIUTANG</div>
            <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1.5px', margin: 0 }}>Tagihan & Piutang Customer</h1>
          </div>
          <div className="search-bar" style={{ width: '300px', margin: 0 }}>
              <IconSearch size={14} />
              <input type="text" placeholder="CARI INVOICE / PELANGGAN..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '4px', background: 'var(--bg)', padding: '4px', borderRadius: '12px', width: 'fit-content' }}>
            <div className={`tab ${activeTab === 'unpaid' ? 'active' : ''}`} onClick={() => setActiveTab('unpaid')} style={{ padding: '8px 24px', fontSize: '11px', fontWeight: 950, cursor: 'pointer', borderRadius: '10px', background: activeTab === 'unpaid' ? '#fff' : 'transparent', boxShadow: activeTab === 'unpaid' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none' }}>BELUM LUNAS (OUTSTANDING)</div>
            <div className={`tab ${activeTab === 'paid' ? 'active' : ''}`} onClick={() => setActiveTab('paid')} style={{ padding: '8px 24px', fontSize: '11px', fontWeight: 950, cursor: 'pointer', borderRadius: '10px', background: activeTab === 'paid' ? '#fff' : 'transparent', boxShadow: activeTab === 'paid' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none' }}>SUDAH LUNAS (PAID)</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '32px', marginBottom: '40px' }}>
        <StatCard label="PIUTANG BERJALAN" value={formatIDR(totalReceivable)} color="var(--rust)" />
        <StatCard label="TOTAL PENERIMAAN" value={formatIDR(totalCollected)} color="var(--teal)" />
        <StatCard label="INVOICE AKTIF" value={shipments.filter(s => s.status !== 'PAID').length.toString()} color="var(--gold)" />
        <StatCard label="TOTAL CUSTOMER" value={Array.from(new Set(shipments.map(s => s.customer_id))).length.toString()} color="var(--accent)" />
      </div>

      <div className="panel" style={{ margin: 0 }}>
        <table className="master-table">
          <thead>
            <tr>
              <th style={{ paddingLeft: '32px' }}>NO. INVOICE / TGL</th>
              <th>NAMA CUSTOMER</th>
              <th>RUTE / TRAYEK</th>
              <th style={{ textAlign: 'right' }}>TOTAL TAGIHAN</th>
              <th style={{ textAlign: 'right', paddingRight: '32px' }}>AKSI</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => (
              <tr key={s.id} className="table-row-hover">
                <td style={{ paddingLeft: '32px' }}>
                    <div style={{ fontWeight: 950, color: 'var(--accent)', fontSize: '14px', fontFamily: 'var(--mono)' }}>{s.inv_no}</div>
                    <div style={{ fontSize: '10px', color: 'var(--text3)', fontWeight: 900 }}>{s.date.toUpperCase()}</div>
                </td>
                <td><div style={{ fontWeight: 900, fontSize: '13px' }}>{s.customer_name.toUpperCase()}</div></td>
                <td><div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text3)' }}>{s.route || '-'}</div></td>
                <td style={{ textAlign: 'right', fontWeight: 950, fontFamily: 'var(--mono)' }}>{formatIDR(s.total_invoice)}</td>
                <td style={{ textAlign: 'right', paddingRight: '32px' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        {activeTab === 'unpaid' && (
                            <button className="btn btn-teal" style={{ padding: '8px 16px', fontSize: '11px', fontWeight: 950 }} onClick={() => { setPayingShipment(s); setPayAmount(s.total_invoice - s.paid_amount); }}>
                                <IconReceivables size={14} /> PELUNASAN
                            </button>
                        )}
                        <button className="macos-action-btn" onClick={() => onNavigate(`invoice:${s.id}`)} title="Print Invoice"><IconPrint size={14} /></button>
                    </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {payingShipment && (
        <div className="macos-modal-overlay" onClick={() => setPayingShipment(null)}>
            <div className="macos-modal-card" style={{ maxWidth: '440px' }} onClick={e => e.stopPropagation()}>
                {countdown !== null ? (
                    <div className="modal-body-macos" style={{ textAlign: 'center', padding: '60px 40px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--teal)', letterSpacing: '0.2em', marginBottom: '16px' }}>MENCATAT PENERIMAAN...</div>
                        <div style={{ fontSize: '84px', fontWeight: 950, color: 'var(--teal)', marginBottom: '24px', fontFamily: 'var(--mono)', lineHeight: 1 }}>{countdown}</div>
                        <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text3)' }}>MOHON TUNGGU, DATABASE SEDANG DI-UPDATE</div>
                    </div>
                ) : (
                    <>
                        <div className="modal-header-macos" style={{ background: 'var(--teal)', color: '#fff' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <IconReceivables size={18} color="#fff" />
                                <h2 style={{ color: '#fff', fontSize: '14px' }}>PELUNASAN PIUTANG (AR)</h2>
                            </div>
                            <button onClick={() => setPayingShipment(null)} className="close-circle" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>✕</button>
                        </div>
                        <div className="modal-body-macos" style={{ padding: '32px' }}>
                            <div style={{ textAlign: 'center', marginBottom: '24px', padding: '20px', background: 'var(--bg)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                                <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '8px' }}>SISA TAGIHAN CUSTOMER</div>
                                <div style={{ fontSize: '28px', fontWeight: 950, color: 'var(--teal)', fontFamily: 'var(--mono)' }}>{formatIDR(payingShipment.total_invoice - payingShipment.paid_amount)}</div>
                            </div>

                            <div className="macos-input-group" style={{ marginBottom: '24px' }}>
                                <label style={labelStyle}>NOMINAL PELUNASAN (IDR)</label>
                                <input autoFocus style={{ ...inputStyle, fontSize: '24px', fontWeight: 950, color: 'var(--teal)', fontFamily: 'var(--mono)', textAlign: 'center' }} value={payAmount === 0 ? '' : new Intl.NumberFormat('id-ID').format(payAmount)} onChange={e => handleNumChange(e.target.value)} placeholder="0" />
                            </div>

                            <div style={{ background: 'var(--bg)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border)', marginBottom: '32px' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontSize: '13px', fontWeight: 950 }}>
                                    <input type="checkbox" checked={isCash} onChange={e => setIsCash(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                                    MASUKKAN KE KAS KECIL
                                </label>
                                <div style={{ fontSize: '10px', color: 'var(--text3)', marginTop: '6px', marginLeft: '30px', fontWeight: 800 }}>Otomatis menambah saldo operasional kantor.</div>
                            </div>

                            <button className="btn btn-teal" style={{ width: '100%', padding: '18px', fontWeight: 950, fontSize: '14px' }} onClick={startPaymentProcess}>
                                KONFIRMASI PEMBAYARAN
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default AR;
