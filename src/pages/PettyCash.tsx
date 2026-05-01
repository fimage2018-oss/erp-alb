import { useState, useEffect } from 'react';
import { masterApi } from "../services/api/master";
import { pettyCashApi } from "../services/api/pettyCash";

import { 
    IconPettyCash, 
    IconSearch, 
    IconPrint, 
    IconAdd
} from '../components/Icons';

const StatCard = ({ label, value, color }: any) => (
  <div className="panel" style={{ padding: '24px', margin: 0 }}>
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '8px', letterSpacing: '0.1em' }}>{label}</div>
    <div style={{ fontSize: '24px', fontWeight: 950, color: color, fontFamily: 'var(--mono)' }}>{value}</div>
  </div>
);

const PettyCash = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState("");
  const [transactions, setTransactions] = useState<any[]>([]);
  const [fleetTypes, setFleetTypes] = useState<any[]>([]);
  const [showModal, setShowModal] = useState<any>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [deleteCountdown, setDeleteCountdown] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    desc: '',
    category: 'BBM',
    voucherNo: '',
    truckType: '',
    licensePlate: '',
    receiver: '',
    attachmentPath: ''
  });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [trans, fleets] = await Promise.all([pettyCashApi.getAll(), masterApi.getFleetTypes()]);
      setTransactions(trans || []);
      setFleetTypes(fleets || []);
      if (fleets?.length > 0 && !form.truckType) setForm(prev => ({ ...prev, truckType: fleets[0].name }));
    } catch (e) { console.error(e); }
  };

  const generateVoucher = (type: string) => {
    const now = new Date();
    const prefix = type === 'IN' ? 'DT' : 'CT';
    const jam = now.getHours().toString().padStart(2, '0');
    const menit = now.getMinutes().toString().padStart(2, '0');
    const tahun = now.getFullYear();
    const detik = now.getSeconds().toString().padStart(2, '0');
    return `${prefix}/${jam}${menit}${detik}-ALB/${tahun}`;
  };

  const startCountdown = () => {
    setErrorMsg("");
    if (!form.amount || parseFloat(form.amount) <= 0) { setErrorMsg("NOMINAL HARUS DIISI!"); return; }
    if (showModal === 'OUT' && !form.receiver) { setErrorMsg("PENERIMA WAJIB DIISI!"); return; }
    setCountdown(5);
  };

  const startDeleteCountdown = () => {
    setDeleteCountdown(5);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) { const t = setTimeout(() => setCountdown(countdown - 1), 1000); return () => clearTimeout(t); }
    else doSave();
  }, [countdown]);

  useEffect(() => {
    if (deleteCountdown === null) return;
    if (deleteCountdown > 0) { const t = setTimeout(() => setDeleteCountdown(deleteCountdown - 1), 1000); return () => clearTimeout(t); }
    else doDelete();
  }, [deleteCountdown]);

  const doSave = async () => {
    try {
      const finalDesc = showModal === 'IN' ? "TOP-UP / PENGAJUAN SALDO" : (form.desc || `${form.category} - ${form.receiver}`);

      if (isEditing && selectedItem) {
        await pettyCashApi.update({
          id: selectedItem.id,
          date: form.date,
          description: form.desc || finalDesc,
          amount: parseFloat(form.amount),
          category: form.category,
          voucherNo: form.voucherNo || null,
          truckType: form.truckType || null,
          licensePlate: form.licensePlate || null,
          receiver: form.receiver || null,
          attachmentPath: form.attachmentPath || null
        });
      } else {
        await pettyCashApi.add({
          date: form.date,
          description: finalDesc,
          amount: parseFloat(form.amount),
          category: showModal === 'IN' ? 'TOPUP' : form.category,
          transactionType: showModal,
          status: 'APPROVED',
          requestedBy: 'ADMIN',
          voucherNo: form.voucherNo || generateVoucher(showModal),
          truckType: showModal === 'OUT' ? form.truckType : null,
          licensePlate: showModal === 'OUT' ? form.licensePlate : null,
          receiver: showModal === 'OUT' ? form.receiver : null,
          attachmentPath: showModal === 'OUT' ? (form.attachmentPath || null) : null
        });
      }
      setCountdown(null); setShowModal(null); setIsEditing(false); setSelectedItem(null); fetchData();
      setForm({ date: new Date().toISOString().split('T')[0], amount: '', desc: '', category: 'BBM', voucherNo: '', truckType: fleetTypes[0]?.name || '', licensePlate: '', receiver: '', attachmentPath: '' });
    } catch (e) { setCountdown(null); setErrorMsg("ERROR: " + e); }
  };

  const doDelete = async () => {
    if (!selectedItem) return;
    try {
      await pettyCashApi.delete(selectedItem.id);
      setDeleteCountdown(null); setSelectedItem(null); fetchData();
    } catch (e) { setDeleteCountdown(null); alert("GAGAL MENGHAPUS: " + e); }
  };

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    setIsEditing(true);
    setShowModal(item.type_field);
    setForm({
      date: item.date || '',
      amount: item.amount?.toString() || '0',
      desc: item.description || '',
      category: item.category || '',
      voucherNo: item.voucher_no || '',
      truckType: item.truck_type || '',
      licensePlate: item.license_plate || '',
      receiver: item.receiver || '',
      attachmentPath: item.attachment_path || ''
    });
  };

  const handlePrint = () => { window.print(); };

  const isFleetCategory = (cat: string) => ['BBM', 'TOL', 'PARKIR', 'BONGKAR MUAT'].includes(cat);
  const filtered = (transactions || []).filter(t => activeTab === 'all' || t.type_field?.toLowerCase() === activeTab).filter(t => (t.description || '').toLowerCase().includes(searchTerm.toLowerCase()) || (t.voucher_no && t.voucher_no.toLowerCase().includes(searchTerm.toLowerCase())));
  
  const formatIDR = (num: any) => {
    try {
      const n = typeof num === 'string' ? parseFloat(num) : num;
      return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);
    } catch (e) { return 'Rp 0'; }
  };

  const currentBalance = transactions.filter(t => t.status === 'APPROVED').reduce((acc, t) => acc + (t.type_field === 'IN' ? t.amount : -t.amount), 0);

  return (
    <div className="petty-cash-page animate-page-fade">

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '40px' }}>
        <div>
          <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.2em', marginBottom: '8px' }}>ADMINISTRASI KEUANGAN</div>
          <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1.5px', margin: 0 }}>Buku Kas Kecil (Petty Cash)</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn" style={{ background: '#fff', border: '1.5px solid var(--border)', fontWeight: 900, fontSize: '12px' }} onClick={() => { setShowModal('IN'); setIsEditing(false); setForm({ ...form, amount: '', desc: '', category: 'TOPUP', voucherNo: generateVoucher('IN') }); }}><IconAdd size={14}/> TOP-UP SALDO</button>
          <button className="btn btn-accent" style={{ fontWeight: 950, fontSize: '12px' }} onClick={() => { setShowModal('OUT'); setIsEditing(false); setForm({ ...form, amount: '', desc: '', category: 'BBM', voucherNo: generateVoucher('OUT') }); }}><IconPettyCash size={14}/> CATAT PENGELUARAN</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px', marginBottom: '40px' }}>
        <StatCard label="SALDO TERSEDIA" value={formatIDR(currentBalance)} color={currentBalance >= 0 ? 'var(--teal)' : 'var(--rust)'} />
        <StatCard label="TOTAL DEBET (MASUK)" value={formatIDR(transactions.filter(t => t.type_field === 'IN' && t.status === 'APPROVED').reduce((acc, t) => acc + t.amount, 0))} color="var(--teal)" />
        <StatCard label="TOTAL KREDIT (KELUAR)" value={formatIDR(transactions.filter(t => t.type_field === 'OUT' && t.status === 'APPROVED').reduce((acc, t) => acc + t.amount, 0))} color="var(--rust)" />
      </div>

      <div className="panel" style={{ margin: 0 }}>
        <div className="panel-header">
           <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
              <div style={{ fontSize: '11px', fontWeight: 950, letterSpacing: '0.05em' }}>BUKU KAS UMUM (GENERAL LEDGER)</div>
              <div className="search-bar" style={{ margin: 0, width: '280px' }}>
                 <IconSearch size={14} />
                 <input type="text" placeholder="CARI VOUCHER / KETERANGAN..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
           </div>
           <div style={{ display: 'flex', gap: '8px', background: 'var(--bg)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border)' }}>
              {(['all', 'in', 'out'] as const).map(tab => (
                <button key={tab} className={`btn ${activeTab === tab ? 'btn-primary' : ''}`} style={{ padding: '6px 16px', fontSize: '10px', fontWeight: 950, border: 'none', background: activeTab === tab ? 'var(--sidebar-bg)' : 'transparent', color: activeTab === tab ? '#fff' : 'var(--text3)' }} onClick={() => setActiveTab(tab)}>{tab.toUpperCase()}</button>
              ))}
           </div>
        </div>
        
        <div className="table-container" style={{ maxHeight: '600px' }}>
          <table className="master-table">
            <thead>
              <tr>
                <th style={{ width: '180px', paddingLeft: '32px' }}>TANGGAL / JAM</th>
                <th>KETERANGAN TRANSAKSI</th>
                <th style={{ textAlign: 'right', width: '200px' }}>DEBET (MASUK)</th>
                <th style={{ textAlign: 'right', width: '200px' }}>KREDIT (KELUAR)</th>
                <th style={{ textAlign: 'right', width: '200px', paddingRight: '32px' }}>VOUCHER</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <tr key={t.id} onClick={() => setSelectedItem(t)} style={{ cursor: 'pointer' }} className="table-row-hover">
                  <td style={{ fontWeight: 900, color: 'var(--text3)', fontSize: '11px', paddingLeft: '32px' }}>{t.date.toUpperCase()}</td>
                  <td>
                    <div style={{ fontWeight: 900, fontSize: '13px', color: 'var(--text)' }}>{t.description.toUpperCase()}</div>
                    {t.receiver && <div style={{ fontSize: '9px', fontWeight: 950, color: 'var(--accent)', marginTop: '4px' }}>PIC: {t.receiver.toUpperCase()}</div>}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 950, fontSize: '14px', fontFamily: 'var(--mono)', color: 'var(--teal)' }}>{t.type_field === 'IN' ? formatIDR(t.amount) : '-'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 950, fontSize: '14px', fontFamily: 'var(--mono)', color: 'var(--rust)' }}>{t.type_field === 'OUT' ? formatIDR(t.amount) : '-'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 950, color: 'var(--accent)', fontFamily: 'var(--mono)', fontSize: '12px', paddingRight: '32px' }}>{t.voucher_no || 'V-TBA'}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} style={{ padding: '100px', textAlign: 'center', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.1em' }}>NO TRANSACTION RECORDS FOUND.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="macos-modal-overlay" onClick={() => { setShowModal(null); setIsEditing(false); }}>
          <div className="macos-modal-card" style={{ maxWidth: '800px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header-macos" style={{ background: 'var(--sidebar-bg)', color: '#fff' }}>
              <div>
                <div style={{ fontSize: '9px', fontWeight: 900, opacity: 0.6, letterSpacing: '0.15em', marginBottom: '4px' }}>ENTRI TRANSAKSI</div>
                <h2 style={{ color: '#fff' }}>{showModal === 'IN' ? 'Pengisian Saldo (Top-up)' : 'Pengeluaran Operasional'}</h2>
              </div>
              <button onClick={() => { setShowModal(null); setIsEditing(false); }} className="close-circle" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>✕</button>
            </div>
            
            <div className="modal-body-macos">
              {countdown !== null ? (
                <div style={{ textAlign: 'center', padding: '60px' }}>
                   <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--accent)', letterSpacing: '0.2em', marginBottom: '16px' }}>VERIFIKASI INTEGRITAS DATA</div>
                   <div style={{ fontSize: '84px', fontWeight: 950, color: 'var(--text)', fontFamily: 'var(--mono)', lineHeight: 1 }}>{countdown}</div>
                   <div style={{ fontWeight: 900, fontSize: '11px', color: 'var(--text3)', marginTop: '24px' }}>MENYINKRONKAN DENGAN BUKU BESAR...</div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '48px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="macos-input-group"><label>TANGGAL TRANSAKSI</label><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
                    <div className="macos-input-group">
                       <label>NOMINAL (IDR)</label>
                       <input autoFocus style={{ fontSize: '32px', fontWeight: 950, height: '72px', textAlign: 'center', border: '2px solid var(--accent)', color: 'var(--accent)', fontFamily: 'var(--mono)' }} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value.replace(/\D/g, '') })} placeholder="0" />
                    </div>
                    {showModal === 'OUT' && (
                      <div className="macos-input-group">
                        <label>KATEGORI PENGELUARAN</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                          {['BBM', 'TOL', 'PARKIR', 'ATK', 'KONSUMSI', 'PERBAIKAN', 'LAIN'].map(cat => (
                            <button key={cat} onClick={() => setForm({ ...form, category: cat })} style={{ padding: '12px', borderRadius: '12px', border: '1.5px solid var(--border)', background: form.category === cat ? 'var(--accent)' : '#fff', color: form.category === cat ? '#fff' : 'var(--text2)', fontSize: '10px', fontWeight: 950, cursor: 'pointer', transition: '0.2s' }}>{cat}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {showModal === 'OUT' ? (
                      <>
                        <div className="macos-input-group"><label>PENERIMA DANA / PIC</label><input value={form.receiver} onChange={e => setForm({ ...form, receiver: e.target.value })} placeholder="NAMA PERSONIL / VENDOR..." /></div>
                        <div className="macos-input-group"><label>DESKRIPSI OPERASIONAL</label><textarea style={{ minHeight: '100px', resize: 'none' }} value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} placeholder="RINCIAN TUJUAN PENGELUARAN..." /></div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', opacity: isFleetCategory(form.category) ? 1 : 0.4 }}>
                           <div className="macos-input-group"><label>NOMOR POLISI</label><input style={{ textAlign: 'center', fontWeight: 950, textTransform: 'uppercase', fontFamily: 'var(--mono)' }} value={form.licensePlate} onChange={e => setForm({ ...form, licensePlate: e.target.value.toUpperCase() })} placeholder="B 1234 ABC" disabled={!isFleetCategory(form.category)} /></div>
                           <div className="macos-input-group">
                              <label>UNIT ARMADA</label>
                              <select value={form.truckType} onChange={e => setForm({ ...form, truckType: e.target.value })} disabled={!isFleetCategory(form.category)}>
                                 <option value="">- PILIH UNIT -</option>
                                 {fleetTypes.map(f => <option key={f.id} value={f.name}>{f.name.toUpperCase()}</option>)}
                              </select>
                           </div>
                        </div>
                      </>
                    ) : (
                      <div style={{ background: 'var(--bg)', padding: '32px', borderRadius: '24px', border: '1px solid var(--border)', height: '100%', display: 'flex', alignItems: 'center' }}>
                         <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text3)', lineHeight: 2, textAlign: 'center' }}>
                            FITUR PENGISIAN SALDO DIGUNAKAN UNTUK MENCATAT TAMBAHAN DANA KAS KECIL DARI PUSAT. DANA AKAN OTOMATIS TERKREDIT PADA SALDO TERSEDIA.
                         </div>
                      </div>
                    )}
                    
                    <div style={{ marginTop: 'auto', paddingTop: '24px' }}>
                      {errorMsg && <div style={{ color: 'var(--rust)', fontSize: '10px', fontWeight: 950, textAlign: 'center', marginBottom: '16px' }}>{errorMsg}</div>}
                      <button className="btn btn-accent" style={{ width: '100%', padding: '20px', fontSize: '14px', fontWeight: 950 }} onClick={startCountdown}>
                         {isEditing ? 'UPDATE DATA' : (showModal === 'IN' ? 'KONFIRMASI DEBET' : 'KONFIRMASI KREDIT')}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedItem && (
        <div className="macos-modal-overlay" onClick={() => setSelectedItem(null)}>
          <div className="macos-modal-card" style={{ maxWidth: '500px' }} onClick={e => e.stopPropagation()}>
            {deleteCountdown !== null ? (
              <div style={{ textAlign: 'center', padding: '80px 40px' }}>
                <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--rust)', marginBottom: '16px', letterSpacing: '0.2em' }}>COMMIT DELETION</div>
                <div style={{ fontSize: '84px', fontWeight: 950, color: 'var(--rust)', fontFamily: 'var(--mono)', lineHeight: 1 }}>{deleteCountdown}</div>
                <p style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text3)', margin: '32px 0' }}>TRANSAKSI AKAN DIHAPUS PERMANEN DARI LEDGER.</p>
                <button className="btn" style={{ width: '100%', padding: '16px', fontWeight: 950 }} onClick={() => setDeleteCountdown(null)}>ABORT DELETION</button>
              </div>
            ) : (
              <>
                <div className="modal-header-macos" style={{ background: 'var(--sidebar-bg)', color: '#fff' }}>
                  <div style={{ fontSize: '12px', fontWeight: 950, fontFamily: 'var(--mono)', letterSpacing: '0.05em' }}>VOUCHER: {selectedItem.voucher_no}</div>
                  <button onClick={() => setSelectedItem(null)} className="close-circle" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>✕</button>
                </div>
                <div className="modal-body-macos">
                  <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', marginBottom: '8px', letterSpacing: '0.1em' }}>TOTAL TRANSACTION VALUE</div>
                    <div style={{ fontSize: '42px', fontWeight: 950, color: selectedItem.type_field === 'IN' ? 'var(--teal)' : 'var(--text)', fontFamily: 'var(--mono)', letterSpacing: '-1px' }}>{formatIDR(selectedItem.amount)}</div>

                    <div style={{ marginTop: '16px' }}>
                       <span style={{ 
                          fontSize: '10px', fontWeight: 950, padding: '6px 16px', borderRadius: '100px',
                          background: selectedItem.type_field === 'IN' ? 'var(--teal-dim)' : 'var(--rust-dim)',
                          color: selectedItem.type_field === 'IN' ? 'var(--teal)' : 'var(--rust)'
                       }}>
                          {selectedItem.type_field === 'IN' ? 'DEBIT / REPLENISHMENT' : 'CREDIT / DISBURSEMENT'}
                       </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginBottom: '40px', borderTop: '1px solid var(--border)', paddingTop: '32px' }}>
                    <DetailRow label="TANGGAL" value={selectedItem.date.toUpperCase()} />
                    <DetailRow label="CATEGORY" value={selectedItem.category.toUpperCase()} />
                    <DetailRow label="PIC / RECEIVER" value={selectedItem.receiver?.toUpperCase() || 'N/A'} />
                    <DetailRow label="FLEET / UNIT" value={selectedItem.license_plate?.toUpperCase() || 'N/A'} />
                  </div>

                  <div style={{ padding: '20px', background: 'var(--bg)', borderRadius: '16px', border: '1px solid var(--border)', marginBottom: '40px' }}>
                    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '8px', letterSpacing: '0.1em' }}>TRANSACTION NOTES</div>
                    <div style={{ fontWeight: 800, fontSize: '14px', lineHeight: 1.6, color: 'var(--text)' }}>{selectedItem.description.toUpperCase()}</div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <button className="btn" style={{ padding: '14px', fontWeight: 950, background: '#fff' }} onClick={() => handleEdit(selectedItem)}>EDIT ENTRY</button>
                    <button className="btn" style={{ padding: '14px', fontWeight: 950, color: 'var(--rust)', background: 'var(--rust-dim)', border: 'none' }} onClick={startDeleteCountdown}>PURGE ENTRY</button>
                    <button className="btn btn-accent" style={{ gridColumn: 'span 2', padding: '16px', fontWeight: 950 }} onClick={handlePrint}><IconPrint size={14}/> PRINT OFFICIAL VOUCHER</button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const DetailRow = ({ label, value }: any) => (
  <div>
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '6px', letterSpacing: '0.05em' }}>{label}</div>
    <div style={{ fontSize: '13px', fontWeight: 950, color: 'var(--text)', fontFamily: label === 'FLEET / UNIT' ? 'var(--mono)' : 'inherit' }}>{value}</div>
  </div>
);

export default PettyCash;

