import { useState, useEffect } from 'react';
import { shipmentApi } from "../services/api/shipment";
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { usePaymentProcess, useConfirmationCountdown, useTab } from '../hooks/usePageLogic';
import { useModal } from '../hooks/useCommon';
import { exportService } from '../services/export';

import { 
    IconPayables, 
    IconSearch, 
    IconDownload
} from '../components/Icons';

// --- HELPER COMPONENTS ---
const labelStyle = { fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '6px', display: 'block', letterSpacing: '0.1em', textTransform: 'uppercase' };
const inputStyle = { background: '#fff', border: '1.5px solid var(--border)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 700, outline: 'none', width: '100%', color: 'var(--text)', transition: '0.2s focus' };

const Tab = ({ label, active, onClick }: any) => (
  <Button
    variant={active ? 'primary' : 'secondary'}
    size="sm"
    onClick={onClick}
  >
    {label}
  </Button>
);

const StatCard = ({ label, value, color }: any) => (
  <div className="panel" style={{ padding: '24px', margin: 0 }}>
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '8px', letterSpacing: '0.1em' }}>{label}</div>
    <div style={{ fontSize: '24px', fontWeight: 950, color: color, fontFamily: 'var(--mono)' }}>{value}</div>
  </div>
);

const AP = () => {
  const [payables, setPayables] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPayable, setSelectedPayable] = useState<any>(null);
  
  const { activeTab, setActiveTab } = useTab('unpaid');
  const modal = useModal();
  const { payAmount, handleNumChange, isCash, setIsCash, isProcessing } = usePaymentProcess();
  const { countdown, isActive, start: startCountdown, cancel: cancelCountdown } = useConfirmationCountdown(5);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const data: any[] = await shipmentApi.getPayablesDetailed();
      setPayables(data || []);
    } catch (e) { console.error(e); } 
  };

  const handleOpenPaymentModal = (payable: any) => {
    setSelectedPayable(payable);
    modal.open();
  };

  const handleStartPaymentProcess = async () => {
    if (!selectedPayable || payAmount <= 0) {
      alert('Nominal pembayaran tidak valid');
      return;
    }

    if (isCash) {
      startCountdown();
    } else {
      await handleProcessPayment();
    }
  };

  const handleProcessPayment = async () => {
    try {
      await shipmentApi.recordAssignmentPayment(
        selectedPayable.id, 
        payAmount, 
        isCash
      );
      alert('Pembayaran berhasil diproses');
      modal.close();
      cancelCountdown();
      fetchData();
    } catch (error) {
      alert(`Gagal memproses pembayaran: ${error}`);
    }
  };

  // Trigger payment processing saat countdown selesai
  useEffect(() => {
    if (countdown === 0) {
      handleProcessPayment();
    }
  }, [countdown]);

  const handleExportRecap = async () => {
    try {
      const exportData = payables.map(p => ({
        'Manifest': p.inv_no,
        'Tanggal': p.shipment_date,
        'Vendor': p.vendor_name,
        'Plat': p.license_plate,
        'Rute': p.route,
        'Total Biaya': p.total_payable,
        'Sudah Bayar': p.paid_amount,
        'Sisa': p.total_payable - p.paid_amount,
        'Status': p.status,
      }));

      exportService.toExcel(exportData, 'Rekap-Hutang-Vendor');
    } catch (error) {
      console.error('Export failed:', error);
      alert('Gagal mengekspor data');
    }
  };

  const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  const filtered = payables.filter(p => {
    const matchesSearch = p.inv_no.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (p.vendor_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.license_plate || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    if (activeTab === 'unpaid') return matchesSearch && p.status !== 'PAID';
    return matchesSearch && p.status === 'PAID';
  });

  const totalPayable = payables.reduce((acc, curr) => acc + (curr.total_payable - curr.paid_amount), 0);
  const totalPaid = payables.reduce((acc, curr) => acc + curr.paid_amount, 0);

  return (
    <div className="ap-page animate-page-fade">
      <div className="panel" style={{ padding: '40px', marginBottom: '40px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.2em', marginBottom: '8px' }}>ADMINISTRASI HUTANG & UANG JALAN</div>
            <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1.5px', margin: 0 }}>Hutang Vendor & Biaya Armada</h1>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <div className="search-bar" style={{ width: '300px', margin: 0 }}>
                <IconSearch size={14} />
                <input type="text" placeholder="CARI VENDOR / PLAT / MANIFEST..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <Button 
              variant="secondary"
              size="md"
              onClick={handleExportRecap}
            >
              <IconDownload size={14}/> EXPORT REKAP
            </Button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '4px', background: 'var(--bg)', padding: '4px', borderRadius: '12px', width: 'fit-content' }}>
            <Tab label="BELUM DIBAYAR (OUTSTANDING)" active={activeTab === 'unpaid'} onClick={() => setActiveTab('unpaid')} />
            <Tab label="SUDAH DIBAYAR (SETTLED)" active={activeTab === 'paid'} onClick={() => setActiveTab('paid')} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '32px', marginBottom: '40px' }}>
        <StatCard label="TOTAL HUTANG TERTUNDA" value={formatIDR(totalPayable)} color="var(--rust)" />
        <StatCard label="TOTAL SUDAH DIBAYARKAN" value={formatIDR(totalPaid)} color="var(--teal)" />
        <StatCard label="MANIFEST BELUM LUNAS" value={payables.filter(p => p.status !== 'PAID').length.toString()} color="var(--gold)" />
        <StatCard label="VENDOR AKTIF" value={Array.from(new Set(payables.map(p => p.vendor_name))).length.toString()} color="var(--accent)" />
      </div>

      <div className="panel" style={{ margin: 0 }}>
        <table className="master-table">
          <thead>
            <tr>
              <th style={{ paddingLeft: '32px' }}>NO. MANIFEST / TGL</th>
              <th>NAMA VENDOR / SOPIR</th>
              <th>RUTE / TRAYEK</th>
              <th style={{ textAlign: 'right' }}>TOTAL BIAYA</th>
              <th style={{ textAlign: 'right', paddingRight: '32px' }}>AKSI</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id} className="table-row-hover">
                <td style={{ paddingLeft: '32px' }}>
                    <div style={{ fontWeight: 950, color: 'var(--accent)', fontSize: '14px', fontFamily: 'var(--mono)' }}>{p.inv_no}</div>
                    <div style={{ fontSize: '10px', color: 'var(--text3)', fontWeight: 900 }}>{p.shipment_date.toUpperCase()}</div>
                </td>
                <td>
                    <div style={{ fontWeight: 900, color: 'var(--text)', fontSize: '13px' }}>{p.vendor_name.toUpperCase()}</div>
                    <div style={{ fontSize: '9px', fontWeight: 950, color: 'var(--accent)', background: 'var(--bg)', display: 'inline-block', padding: '2px 8px', borderRadius: '4px', marginTop: '4px', fontFamily: 'var(--mono)' }}>{p.license_plate || 'PLATE-TBA'}</div>
                </td>
                <td><div style={{ fontSize: '12px', fontWeight: 700 }}>{p.route || '-'}</div></td>
                <td style={{ textAlign: 'right', fontWeight: 900, color: 'var(--text)', fontSize: '13px', fontFamily: 'var(--mono)' }}>{formatIDR(p.total_payable)}</td>
                <td style={{ textAlign: 'right', paddingRight: '32px' }}>
                    {p.status !== 'PAID' && (
                        <Button 
                          variant="danger" 
                          size="sm" 
                          onClick={() => handleOpenPaymentModal(p)}
                        >
                          <IconPayables size={14} /> PEMBAYARAN
                        </Button>
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payment Modal using new Modal component */}
      <Modal
        isOpen={modal.isOpen}
        onClose={modal.close}
        onConfirm={handleStartPaymentProcess}
        title="PEMBAYARAN HUTANG (AP)"
        variant="danger"
        confirmText={isActive ? `PROSES (${countdown}s)` : 'PROSES PEMBAYARAN'}
        isLoading={isProcessing}
        size="md"
      >
        {selectedPayable && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '24px', padding: '20px', background: 'var(--bg)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '8px' }}>SISA KEWAJIBAN PEMBAYARAN</div>
                <div style={{ fontSize: '28px', fontWeight: 950, color: 'var(--rust)', fontFamily: 'var(--mono)' }}>{formatIDR(selectedPayable.total_payable - selectedPayable.paid_amount)}</div>
            </div>

            <div className="macos-input-group">
                <label style={labelStyle}>NOMINAL PEMBAYARAN (IDR)</label>
                <input autoFocus style={{ ...inputStyle, fontSize: '24px', fontWeight: 950, color: 'var(--rust)', fontFamily: 'var(--mono)' }} value={payAmount === 0 ? '' : new Intl.NumberFormat('id-ID').format(payAmount)} onChange={e => handleNumChange(e.target.value)} placeholder="0" />
                {payAmount >= (selectedPayable.total_payable - selectedPayable.paid_amount) && (
                    <div style={{ fontSize: '9px', color: 'var(--rust)', fontWeight: 900, textAlign: 'center', marginTop: '8px' }}>VALUASI MAKSIMAL TERCAPAI (FULL SETTLEMENT)</div>
                )}
            </div>

            <div style={{ background: 'var(--bg)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontSize: '13px', fontWeight: 950, color: 'var(--text)' }}>
                    <input type="checkbox" checked={isCash} onChange={e => setIsCash(e.target.checked)} style={{ width: '18px', height: '18px', accentColor: 'var(--rust)' }} />
                    ALOKASI DARI KAS KECIL (PETTY CASH)
                </label>
                <div style={{ fontSize: '10px', color: 'var(--text3)', marginTop: '6px', marginLeft: '30px', fontWeight: 900 }}>OTOMATIS MENCATAT PENGELUARAN PADA BUKU KAS.</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AP;
