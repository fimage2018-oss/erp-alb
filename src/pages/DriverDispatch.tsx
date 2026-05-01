import { useState, useEffect, useRef } from 'react';
import { masterApi } from "../services/api/master";
import { shipmentApi } from "../services/api/shipment";

// --- HELPER COMPONENTS ---
const labelStyle = { fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '6px', display: 'block', letterSpacing: '0.1em', textTransform: 'uppercase' };
const inputStyle = { background: '#fff', border: '1.5px solid var(--border)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 700, outline: 'none', width: '100%', color: 'var(--text)', transition: '0.2s focus' };

// Toast Notification Component
const Toast = ({ message, onClose }: { message: string, onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="macos-toast">
      <span style={{ color: 'var(--teal)', fontSize: '18px' }}>✓</span>
      {message}
    </div>
  );
};

// Searchable Select
const SearchableSelect = ({ label, options, value, onChange, placeholder }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt: any) => opt.label.toLowerCase().includes(search.toLowerCase()));
  const selectedOption = options.find((opt: any) => opt.value.toString() === value.toString());

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>{label}</label>
      <div onClick={() => setIsOpen(!isOpen)} style={{ ...inputStyle, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isOpen ? '#fff' : 'var(--surface-dim)', borderColor: isOpen ? 'var(--accent)' : 'var(--border)', padding: '12px 16px' }}>
        <span style={{ color: selectedOption ? 'var(--text)' : 'var(--text3)', fontWeight: 700 }}>{selectedOption ? selectedOption.label : placeholder}</span>
        <span style={{ fontSize: '10px', opacity: 0.5 }}>▼</span>
      </div>
      {isOpen && (
        <div className="macos-dropdown-panel">
          <div style={{ padding: '8px', borderBottom: '1px solid var(--border)' }}>
            <input autoFocus style={{ ...inputStyle, padding: '8px 12px', fontSize: '13px' }} placeholder="Ketik untuk mencari..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={(e) => e.stopPropagation()} />
          </div>
          <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt: any) => (
                <div 
                    key={opt.value} 
                    onClick={() => { onChange(opt.value); setIsOpen(false); setSearch(''); }} 
                    className={`macos-dropdown-item ${value.toString() === opt.value.toString() ? 'active' : ''}`}
                >
                    {opt.label}
                </div>
              ))
            ) : (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text3)', fontSize: '12px', fontWeight: 700 }}>DATA TIDAK DITEMUKAN</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const DriverDispatch = () => {
  const [viewMode, setViewMode] = useState<'list' | 'input'>('list');
  const [listTab, setListTab] = useState<'pending' | 'assigned'>('pending');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [masterVendors, setMasterVendors] = useState<any[]>([]);
  const [newAssign, setNewAssign] = useState({ vendor_id: '', rent: 0, petty: 0, plate: '', usePph23: false });
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => { fetchData(); }, [viewMode, listTab]);

  const fetchData = async () => {
    try {
      const all: any[] = await shipmentApi.getDetailed();
      setOrders(all);
      setMasterVendors(await masterApi.getVendors());
    } catch (e) { console.error("Fetch error:", e); }
  };

  const fetchAssignments = async (shipmentId: number) => {
    try {
      const data: any[] = await shipmentApi.getAssignments(shipmentId);
      setAssignments(data);
    } catch (e) { console.error("Fetch assignments error:", e); }
  };

  const handleStartAssignment = async (order: any) => {
    setSelectedOrder(order);
    setViewMode('input');
    setNewAssign({ vendor_id: '', rent: 0, petty: 0, plate: '', usePph23: false });
    await fetchAssignments(order.id);
  };

  const handleAddAssignment = async () => {
    if (!newAssign.vendor_id) { alert("Pilih vendor terlebih dahulu!"); return; }
    try {
      await shipmentApi.addAssignment({
        shipmentId: selectedOrder.id,
        vendorId: parseInt(newAssign.vendor_id),
        rentPrice: parseFloat(newAssign.rent.toString()),
        opCost: parseFloat(newAssign.petty.toString()),
        licensePlate: newAssign.plate,
        usePph23: newAssign.usePph23,
      });
      setToastMsg("Vendor berhasil ditambahkan!");
      setNewAssign({ vendor_id: '', rent: 0, petty: 0, plate: '', usePph23: false });
      await fetchAssignments(selectedOrder.id);
      await fetchData(); // Refresh main list to update assignment_count and status
    } catch (e) { alert("Gagal menambah vendor: " + e); }
  };

  const handleDeleteAssignment = async (id: number) => {
    if (!confirm("Hapus penugasan vendor ini?")) return;
    try {
      await shipmentApi.deleteAssignment(id);
      setToastMsg("Penugasan dihapus.");
      await fetchAssignments(selectedOrder.id);
      await fetchData(); // Refresh main list
    } catch (e) { alert("Gagal menghapus: " + e); }
  };

  const formatIDR = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  const handleNumChange = (field: string, val: string) => {
    const clean = val.replace(/\D/g, '');
    setNewAssign({ ...newAssign, [field]: clean ? parseInt(clean, 10) : 0 });
  };

  const formatInputNumber = (num: number) => {
    return num === 0 ? '' : new Intl.NumberFormat('id-ID').format(num);
  };

  const filteredOrders = orders.filter(o => {
    if (listTab === 'pending') return (o.assignment_count || 0) === 0;
    return (o.assignment_count || 0) > 0;
  });

  const calculateTotalRent = () => assignments.reduce((acc, curr) => acc + curr.rent_price, 0);
  const calculateTotalOp = () => assignments.reduce((acc, curr) => acc + curr.op_cost, 0);
  const calculateTotalPph23 = () => assignments.reduce((acc, curr) => acc + (curr.use_pph23 ? curr.rent_price * 0.02 : 0), 0);

  const totalNetExpense = calculateTotalRent() + calculateTotalOp() - calculateTotalPph23();

  if (viewMode === 'input' && selectedOrder) {
    return (
      <div className="dispatch-entry animate-fade-in" style={{ padding: '60px 40px', minHeight: '100vh', background: '#f8f9fa' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <div className="topbar-crumb" style={{ fontSize: '10px', color: 'var(--text3)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>ALB • PUSAT KENDALI</div>
            <h1 className="section-title" style={{ fontSize: '28px', margin: 0, fontWeight: 900 }}>Update Penugasan Armada</h1>
          </div>
          <button className="macos-btn-secondary" onClick={() => setViewMode('list')}>← Kembali</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '32px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

            <div className="panel" style={{ borderRadius: '24px', overflow: 'hidden', border: '1px solid var(--border)' }}>
              <div className="panel-header" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', background: '#fff' }}>
                <div className="panel-title" style={{ fontSize: '12px', fontWeight: 900 }}>ARMADA / VENDOR TERDAFTAR</div>
              </div>
              <div className="panel-body" style={{ padding: 0 }}>
                {assignments.length > 0 ? (
                  <table className="master-table">
                    <thead>
                      <tr>
                        <th style={{ paddingLeft: '24px' }}>NAMA VENDOR</th>
                        <th>NO. POLISI</th>
                        <th style={{ textAlign: 'right' }}>HARGA SEWA</th>
                        <th style={{ textAlign: 'right' }}>UANG JALAN</th>
                        <th style={{ textAlign: 'right' }}>PPh23 (2%)</th>
                        <th style={{ textAlign: 'right', paddingRight: '24px' }}>AKSI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map(a => (
                        <tr key={a.id} className="table-row-hover">
                          <td style={{ paddingLeft: '24px', fontWeight: 800, color: 'var(--text)' }}>{a.vendor_name}</td>
                          <td><span style={{ fontWeight: 900, fontFamily: 'var(--mono)', background: 'var(--accent-dim)', color: 'var(--accent)', padding: '4px 10px', borderRadius: '8px', fontSize: '12px' }}>{a.license_plate || '-'}</span></td>
                          <td style={{ textAlign: 'right', fontWeight: 800, fontFamily: 'var(--mono)' }}>{formatIDR(a.rent_price)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'var(--mono)', color: 'var(--text3)' }}>{formatIDR(a.op_cost)}</td>
                          <td style={{ textAlign: 'right' }}>
                            {a.use_pph23 ? (
                              <span style={{ color: 'var(--rust)', fontWeight: 800, fontSize: '11px', fontFamily: 'var(--mono)' }}>-{formatIDR(a.rent_price * 0.02)}</span>
                            ) : (
                              <span style={{ opacity: 0.2, fontSize: '11px' }}>Non-PPh</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right', paddingRight: '24px' }}>
                            <button className="macos-action-btn" style={{ color: 'var(--rust)', fontWeight: 800 }} onClick={() => handleDeleteAssignment(a.id)}>Hapus</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text3)', fontWeight: 600 }}>Belum ada penugasan armada untuk manifest ini.</div>
                )}
              </div>
            </div>

            <div className="panel" style={{ borderRadius: '24px', overflow: 'visible', border: '1px solid var(--border)' }}>
              <div className="panel-header" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', background: '#fff' }}>
                <div className="panel-title" style={{ fontSize: '12px', fontWeight: 900 }}>TAMBAH UNIT / VENDOR BARU</div>
              </div>
              <div className="panel-body" style={{ padding: '32px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <SearchableSelect label="PILIH VENDOR" placeholder="Cari vendor..." options={masterVendors.map(v => ({ value: v.id, label: v.name }))} value={newAssign.vendor_id} onChange={(val: any) => setNewAssign({ ...newAssign, vendor_id: val })} />
                  <div><label style={labelStyle}>NOMOR POLISI</label><input style={inputStyle} value={newAssign.plate} onChange={(e) => setNewAssign({ ...newAssign, plate: e.target.value.toUpperCase() })} placeholder="B 1234 ABC" /></div>
                  <div><label style={labelStyle}>HARGA SEWA</label><input style={inputStyle} value={formatInputNumber(newAssign.rent)} onChange={(e) => handleNumChange('rent', e.target.value)} placeholder="0" /></div>
                  <div><label style={labelStyle}>UANG JALAN</label><input style={inputStyle} value={formatInputNumber(newAssign.petty)} onChange={(e) => handleNumChange('petty', e.target.value)} placeholder="0" /></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
                  <label style={{ fontSize: '13px', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text2)' }}>
                    <input type="checkbox" checked={newAssign.usePph23} onChange={e => setNewAssign({ ...newAssign, usePph23: e.target.checked })} style={{ width: '20px', height: '20px', cursor: 'pointer' }} />
                    Potong PPh 23 (2.0%)
                  </label>
                  <button className="macos-btn-primary" style={{ padding: '14px 32px', fontSize: '13px', fontWeight: 900 }} onClick={handleAddAssignment}>+ Tambahkan Armada</button>
                </div>
              </div>
            </div>

            <div style={{ padding: '16px 0', display: 'flex', justifyContent: 'flex-start' }}>
              <button className="btn btn-accent" style={{ minWidth: '260px', padding: '18px 32px', fontWeight: 800, fontSize: '14px', letterSpacing: '0.05em' }} onClick={() => {
                setToastMsg("Penugasan Berhasil Disimpan!");
                setListTab('assigned');
                setTimeout(() => setViewMode('list'), 1000);
              }}>
                SELESAI & SIMPAN
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ background: '#1c1c1e', color: '#fff', padding: '32px', borderRadius: '32px', boxShadow: '0 25px 60px rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ fontSize: '10px', fontWeight: 900, opacity: 0.5, letterSpacing: '0.2em', marginBottom: '28px' }}>REKAP KEUANGAN</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                  <span style={{ opacity: 0.6, fontWeight: 600 }}>Total Pendapatan</span>
                  <span style={{ fontWeight: 800, fontFamily: 'var(--mono)' }}>{formatIDR(selectedOrder.total_invoice)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                  <span style={{ opacity: 0.6, fontWeight: 600 }}>Total Biaya</span>
                  <span style={{ fontWeight: 800, fontFamily: 'var(--mono)' }}>{formatIDR(calculateTotalRent() + calculateTotalOp())}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ff453a', fontSize: '13px', fontWeight: 800 }}>
                  <span>Potongan PPh 23</span>
                  <span style={{ fontFamily: 'var(--mono)' }}>- {formatIDR(calculateTotalPph23())}</span>
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '24px', marginTop: '6px' }}>
                  <div style={{ fontSize: '10px', opacity: 0.4, fontWeight: 900, marginBottom: '6px', letterSpacing: '0.05em' }}>ESTIMASI PROFIT BERSIH</div>
                  <div style={{ fontSize: '34px', fontWeight: 900, color: '#30d158', fontFamily: 'var(--mono)', letterSpacing: '-1px' }}>{formatIDR(selectedOrder.total_invoice - totalNetExpense)}</div>
                  <div style={{ fontSize: '11px', color: '#30d158', opacity: 0.8, fontWeight: 700, marginTop: '4px' }}>Margin: {((selectedOrder.total_invoice - totalNetExpense) / selectedOrder.total_invoice * 100).toFixed(1)}%</div>
                </div>
              </div>
            </div>

            <div className="panel" style={{ borderRadius: '24px', border: '1px solid var(--border)' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid var(--border)' }}><div className="panel-title" style={{ fontSize: '11px', fontWeight: 900 }}>DETAIL MANIFEST</div></div>
              <div className="panel-body" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '13px' }}>
                  <div><DetailLabel>Customer / Pelanggan</DetailLabel><div style={{ fontWeight: 900, fontSize: '15px', color: 'var(--text)' }}>{selectedOrder.customer_name}</div></div>
                  <div><DetailLabel>Rute / Trayek</DetailLabel><div style={{ fontWeight: 800, color: 'var(--text2)' }}>{selectedOrder.route}</div></div>
                  <div><DetailLabel>Jenis Armada</DetailLabel><div style={{ fontWeight: 900, color: 'var(--accent)', background: 'var(--accent-dim)', display: 'inline-block', padding: '4px 12px', borderRadius: '8px' }}>{selectedOrder.fleet_type_name}</div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="toast-container" style={{ zIndex: 100000 }}>{toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg('')} />}</div>
      </div>
    );
  }

  return (
    <div className="dispatch-page animate-fade-in" style={{ padding: '40px' }}>
      <div style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="section-title" style={{ fontSize: '32px', fontWeight: 900 }}>Pengaturan Logistik</h1>
          <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
            <button className={`macos-btn-secondary ${listTab === 'pending' ? 'active' : ''}`} style={{ padding: '10px 28px', background: listTab === 'pending' ? 'var(--accent)' : '', color: listTab === 'pending' ? '#fff' : '', fontWeight: 800 }} onClick={() => setListTab('pending')}>Menunggu Armada</button>
            <button className={`macos-btn-secondary ${listTab === 'assigned' ? 'active' : ''}`} style={{ padding: '10px 28px', background: listTab === 'assigned' ? 'var(--accent)' : '', color: listTab === 'assigned' ? '#fff' : '', fontWeight: 800 }} onClick={() => setListTab('assigned')}>Sudah Ditugaskan</button>
          </div>
        </div>
      </div>
      <div className="panel" style={{ borderRadius: '24px', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div className="panel-body" style={{ padding: 0 }}>
          <table className="master-table">
            <thead>
              <tr>
                <th style={{ paddingLeft: '24px' }}>TGL MUAT</th>
                <th>NO. MANIFEST</th>
                <th>PELANGGAN</th>
                <th>RUTE / TRAYEK</th>
                <th>STATUS ARMADA</th>
                <th style={{ textAlign: 'right', paddingRight: '24px' }}>AKSI</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map(o => (
                <tr key={o.id} className="table-row-hover">
                  <td style={{ paddingLeft: '24px', fontSize: '11px', fontWeight: 700, color: 'var(--text3)' }}>{new Date(o.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td style={{ fontWeight: 900, color: 'var(--accent)', fontSize: '14px' }}>{o.inv_no}</td>
                  <td style={{ fontWeight: 800, color: 'var(--text)' }}>{o.customer_name}</td>
                  <td style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text2)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.route}</td>
                  <td>
                    <span className={`status-pill ${o.assignment_count > 0 ? 'completed' : 'pending'}`} style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '0.02em' }}>
                      {o.assignment_count > 0 ? 'SUDAH DITUGASKAN' : 'MENUNGGU VENDOR'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', paddingRight: '24px' }}>
                    <button className="macos-btn-primary" style={{ padding: '12px 24px', fontSize: '12px', fontWeight: 900, borderRadius: '12px' }} onClick={() => handleStartAssignment(o)}>
                      {listTab === 'pending' ? 'Tugaskan Armada' : 'Update Penugasan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredOrders.length === 0 && (
            <div style={{ padding: '100px', textAlign: 'center', color: 'var(--text3)', fontWeight: 700 }}>
              Tidak ada order yang {listTab === 'pending' ? 'menunggu penugasan' : 'sudah ditugaskan'}.
            </div>
          )}
        </div>
      </div>
      <div className="toast-container" style={{ zIndex: 100000 }}>{toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg('')} />}</div>
    </div>
  );
};

const DetailLabel = ({ children }: any) => (
  <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.05em' }}>{children}</div>
);

export default DriverDispatch;
