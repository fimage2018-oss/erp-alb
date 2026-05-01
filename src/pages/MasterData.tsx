import { useState, useEffect } from 'react';
import { masterApi } from '../services/api/master';

import { IconSearch, IconEdit, IconTrash } from '../components/Icons';

const MasterData = () => {
  const [tab, setTab] = useState('customer');
  const [customers, setCustomers] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [fleets, setFleets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState('');
  const [modalTab, setModalTab] = useState('identitas');
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const [formData, setFormData] = useState<any>({ 
    name: '', legal_type: 'PT', business_field: '', address: '', 
    npwp: '', npwp_name: '', npwp_address: '', is_pkp: 1,
    pic_name: '', pic_title: '', email: '', phone: '', 
    bank_name: '', bank_account: '', bank_account_name: '', top: 'Net 30',
    capacity: '', description: '' 
  });

  useEffect(() => { fetchData(); }, [tab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (tab === 'customer') setCustomers(await masterApi.getCustomers());
      else if (tab === 'vendor') setVendors(await masterApi.getVendors());
      else if (tab === 'fleet') setFleets(await masterApi.getFleetTypes());
    } catch (e) { 
      console.error("Fetch Error:", e);
    } finally { 
      setLoading(false); 
    }
  };

  const handleBulkSave = async () => {
    try {
      setLoading(true);
      if (tab === 'customer') await masterApi.bulkAddCustomers(bulkData);
      else if (tab === 'vendor') await masterApi.bulkAddVendors(bulkData);
      else await masterApi.bulkAddFleets(bulkData);
      setShowBulkModal(false);
      setBulkData('');
      await fetchData();
    } catch (e) {
      alert("Gagal import: " + e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      if (tab === 'customer') {
        const payload = { 
            name: formData.name, legal_type: formData.legal_type, business_field: formData.business_field,
            address: formData.address, npwp: formData.npwp, npwp_name: formData.npwp_name, npwp_address: formData.npwp_address,
            is_pkp: parseInt(formData.is_pkp.toString()), pic_name: formData.pic_name, pic_title: formData.pic_title,
            email: formData.email, phone: formData.phone, bank_name: formData.bank_name,
            bank_account: formData.bank_account, bank_account_name: formData.bank_account_name, top: formData.top
        };
        if (isEditing) {
            await masterApi.updateCustomer(editId as number, payload);
        } else {
            await masterApi.addCustomer(payload);
        }
      } else if (tab === 'vendor') {
        const payload = { 
            name: formData.name, legal_type: formData.legal_type, address: formData.address, phone: formData.phone, 
            pic_name: formData.pic_name, email: formData.email, 
            bank_info: `${formData.bank_name} - ${formData.bank_account}`, 
            bank_account_name: formData.bank_account_name, npwp: formData.npwp
        };
        if (isEditing) {
            await masterApi.updateVendor(editId as number, payload);
        } else {
            await masterApi.addVendor(payload);
        }
      } else if (tab === 'fleet') {
        const payload = { name: formData.name, capacity: formData.capacity, description: formData.description };
        if (isEditing) {
            await masterApi.updateFleetType(editId as number, payload);
        } else {
            await masterApi.addFleetType(payload);
        }
      }
      setShowModal(false); 
      resetForm(); 
      await fetchData();
    } catch (e) { 
      alert("Gagal menyimpan: " + e); 
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus data ini secara permanen dari database?")) return;
    try {
        setLoading(true);
        const tableMap: any = { 'customer': 'customers', 'vendor': 'vendors', 'fleet': 'fleet_types' };
        await masterApi.deleteMaster(tableMap[tab], id);
        await fetchData();
    } catch (e) {
        alert("Gagal menghapus: " + e);
    } finally {
        setLoading(false);
    }
  };

  const handleEdit = (item: any) => {
    setIsEditing(true);
    setEditId(item.id);
    
    const data = { ...item };
    if (tab === 'vendor' && item.bank_info) {
        const parts = item.bank_info.split(' - ');
        data.bank_name = parts[0] || '';
        data.bank_account = parts[1] || '';
    }

    setFormData(data);
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({ name: '', legal_type: 'PT', business_field: '', address: '', npwp: '', npwp_name: '', npwp_address: '', is_pkp: 1, pic_name: '', pic_title: '', email: '', phone: '', bank_name: '', bank_account: '', bank_account_name: '', top: 'Net 30', capacity: '', description: '' });
    setModalTab('identitas');
    setIsEditing(false);
    setEditId(null);
  };

  return (
    <div className="master-page animate-page-fade">
      
      <div style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '4px' }}>PUSAT DATA MASTER (MDM)</div>
          <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1px', margin: 0 }}>Arsip Entitas Bisnis</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="macos-btn-secondary" style={{ padding: '10px 24px', fontWeight: 800 }} onClick={() => setShowBulkModal(true)}>IMPORT DATA</button>
          <button className="btn btn-accent" style={{ padding: '10px 24px', fontWeight: 800 }} onClick={() => { resetForm(); setShowModal(true); }}>TAMBAH DATA BARU</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px', marginBottom: '40px' }}>
        <StatCard label="PELANGGAN KORPORAT" value={customers.length.toString()} color="var(--accent)" />
        <StatCard label="VENDOR & MITRA" value={vendors.length.toString()} color="var(--teal)" />
        <StatCard label="KATEGORI ARMADA" value={fleets.length.toString()} color="var(--rust)" />
      </div>

      <div className="panel" style={{ margin: 0 }}>
        <div className="panel-header" style={{ background: '#fff' }}>
           <div style={{ display: 'flex', gap: '8px', background: 'var(--bg)', padding: '4px', borderRadius: '10px' }}>
              <Segment label="PELANGGAN (CUSTOMER)" active={tab === 'customer'} onClick={() => setTab('customer')} />
              <Segment label="VENDOR / REKANAN" active={tab === 'vendor'} onClick={() => setTab('vendor')} />
              <Segment label="JENIS ARMADA" active={tab === 'fleet'} onClick={() => setTab('fleet')} />
           </div>
           <div className="search-bar" style={{ margin: 0, maxWidth: '280px' }}>
              <IconSearch size={14} />
              <input type="text" placeholder={`Cari ${tab}...`} />
           </div>
        </div>

        <div className="table-container" style={{ padding: '12px' }}>
          {loading ? (
            <div style={{ padding: '100px', textAlign: 'center' }}>
              <div className="spinner-mini" style={{ margin: '0 auto', borderTopColor: 'var(--accent)' }}></div>
              <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text3)', marginTop: '12px' }}>MENYINKRONKAN DATABASE...</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
               {tab === 'customer' && customers.map(c => (
                 <MasterCard key={c.id} name={`${c.legal_type}. ${c.name}`} sub={c.address} tags={[c.pic_name, c.top, "KORPORAT"]} 
                    onEdit={() => handleEdit(c)} onDelete={() => handleDelete(c.id)} />
               ))}
               {tab === 'vendor' && vendors.map(v => (
                 <MasterCard key={v.id} name={v.name} sub={v.phone} tags={["REKANAN", v.bank_info?.split(' - ')[0]]} 
                    onEdit={() => handleEdit(v)} onDelete={() => handleDelete(v.id)} />
               ))}
               {tab === 'fleet' && fleets.map(f => (
                 <MasterCard key={f.id} name={f.name} sub={f.capacity} tags={["UNIT", f.description]} 
                    onEdit={() => handleEdit(f)} onDelete={() => handleDelete(f.id)} />
               ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL ENTRY */}
      {showModal && (
        <div className="macos-modal-overlay" onClick={() => setShowModal(false)}>
           <div className="macos-modal-card" style={{ maxWidth: '720px' }} onClick={e => e.stopPropagation()}>
              <div className="modal-header-macos" style={{ background: 'var(--sidebar-bg)', color: '#fff' }}>
                 <div>
                    <div style={{ fontSize: '9px', fontWeight: 900, opacity: 0.5, letterSpacing: '0.1em', marginBottom: '4px' }}>{isEditing ? 'PERBARUI' : 'REGISTRASI'} DATA MASTER</div>
                    <h2 style={{ color: '#fff' }}>{tab === 'customer' ? 'Profil Pelanggan B2B' : tab === 'vendor' ? 'Data Vendor / Supir' : 'Spesifikasi Armada'}</h2>
                 </div>
                 <button onClick={() => setShowModal(false)} className="close-circle" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>✕</button>
              </div>

              {(tab === 'customer' || tab === 'vendor') && (
                <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 40px', background: '#fff' }}>
                   <ModalTab label="INFORMASI UTAMA" active={modalTab === 'identitas'} onClick={() => setModalTab('identitas')} />
                   {tab === 'customer' && <ModalTab label="ADMINISTRASI PERPAJAKAN" active={modalTab === 'perpajakan'} onClick={() => setModalTab('perpajakan')} />}
                   <ModalTab label="KONTAK & PIC" active={modalTab === 'pic'} onClick={() => setModalTab('pic')} />
                   <ModalTab label="DATA KEUANGAN" active={modalTab === 'rekening'} onClick={() => setModalTab('rekening')} />
                </div>
              )}

              <div className="modal-body-macos">
                 {tab === 'customer' && (
                    <>
                       {modalTab === 'identitas' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                             <div style={{ gridColumn: 'span 2' }} className="macos-input-group"><label>NAMA PERUSAHAAN (SESUAI AKTA)</label><input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="CONTOH: PT. GLOBAL LOGISTIK INDONESIA" /></div>
                             <div className="macos-input-group"><label>BADAN HUKUM</label><select value={formData.legal_type} onChange={e => setFormData({...formData, legal_type: e.target.value})}><option>PT</option><option>CV</option><option>FIRMA</option><option>PERORANGAN</option></select></div>
                             <div className="macos-input-group"><label>BIDANG INDUSTRI</label><input value={formData.business_field} onChange={e => setFormData({...formData, business_field: e.target.value})} placeholder="CONTOH: MANUFAKTUR / FMCG" /></div>
                             <div style={{ gridColumn: 'span 2' }} className="macos-input-group"><label>ALAMAT DOMISILI KANTOR</label><textarea style={{ minHeight: '100px', resize: 'none' }} value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /></div>
                          </div>
                       )}
                       {modalTab === 'perpajakan' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                             <div className="macos-input-group"><label>NOMOR NPWP</label><input value={formData.npwp} onChange={e => setFormData({...formData, npwp: e.target.value})} placeholder="00.000.000.0-000.000" /></div>
                             <div className="macos-input-group"><label>NAMA ENTITAS (NPWP)</label><input value={formData.npwp_name} onChange={e => setFormData({...formData, npwp_name: e.target.value})} /></div>
                             <div style={{ gridColumn: 'span 2' }} className="macos-input-group"><label>ALAMAT TERDAFTAR (NPWP)</label><input value={formData.npwp_address} onChange={e => setFormData({...formData, npwp_address: e.target.value})} /></div>
                             <div className="macos-input-group"><label>STATUS PKP</label><select value={formData.is_pkp} onChange={e => setFormData({...formData, is_pkp: e.target.value})}><option value={1}>TERDAFTAR PKP</option><option value={0}>NON PKP</option></select></div>
                          </div>
                       )}
                       {modalTab === 'pic' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                             <div className="macos-input-group"><label>PERSON IN CHARGE (PIC)</label><input value={formData.pic_name} onChange={e => setFormData({...formData, pic_name: e.target.value})} /></div>
                             <div className="macos-input-group"><label>JABATAN PIC</label><input value={formData.pic_title} onChange={e => setFormData({...formData, pic_title: e.target.value})} /></div>
                             <div className="macos-input-group"><label>ALAMAT EMAIL RESMI</label><input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
                             <div className="macos-input-group"><label>NOMOR TELEPON / WA</label><input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
                          </div>
                       )}
                       {modalTab === 'rekening' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                             <div className="macos-input-group"><label>LEMBAGA PERBANKAN</label><input value={formData.bank_name} onChange={e => setFormData({...formData, bank_name: e.target.value})} /></div>
                             <div className="macos-input-group"><label>NOMOR REKENING</label><input value={formData.bank_account} onChange={e => setFormData({...formData, bank_account: e.target.value})} /></div>
                             <div style={{ gridColumn: 'span 2' }} className="macos-input-group"><label>PEMILIK REKENING (SAMA DENGAN AKTA)</label><input value={formData.bank_account_name} onChange={e => setFormData({...formData, bank_account_name: e.target.value})} /></div>
                             <div className="macos-input-group"><label>TERMIN PEMBAYARAN (TOP)</label><select value={formData.top} onChange={e => setFormData({...formData, top: e.target.value})}><option>Cash</option><option>Net 7</option><option>Net 14</option><option>Net 30</option><option>Net 45</option></select></div>
                          </div>
                       )}
                    </>
                 )}

                 {tab === 'vendor' && (
                    <>
                       {modalTab === 'identitas' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                             <div style={{ gridColumn: 'span 2' }} className="macos-input-group"><label>NAMA VENDOR / SUPIR</label><input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} /></div>
                             <div className="macos-input-group"><label>JENIS ENTITAS</label><select value={formData.legal_type} onChange={e => setFormData({...formData, legal_type: e.target.value})}><option>PERORANGAN</option><option>PT</option><option>CV</option></select></div>
                             <div className="macos-input-group"><label>NPWP (OPSIONAL)</label><input value={formData.npwp} onChange={e => setFormData({...formData, npwp: e.target.value})} /></div>
                          </div>
                       )}
                       {modalTab === 'pic' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                             <div style={{ gridColumn: 'span 2' }} className="macos-input-group"><label>ALAMAT LENGKAP</label><input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /></div>
                             <div className="macos-input-group"><label>TELEPON / WHATSAPP</label><input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
                             <div className="macos-input-group"><label>EMAIL VENDOR</label><input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
                          </div>
                       )}
                       {modalTab === 'rekening' && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                             <div className="macos-input-group"><label>NAMA BANK</label><input value={formData.bank_name} onChange={e => setFormData({...formData, bank_name: e.target.value})} /></div>
                             <div className="macos-input-group"><label>NOMOR REKENING</label><input value={formData.bank_account} onChange={e => setFormData({...formData, bank_account: e.target.value})} /></div>
                             <div style={{ gridColumn: 'span 2' }} className="macos-input-group"><label>NAMA PEMILIK REKENING</label><input value={formData.bank_account_name} onChange={e => setFormData({...formData, bank_account_name: e.target.value})} /></div>
                          </div>
                       )}
                    </>
                 )}

                 {tab === 'fleet' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
                       <div className="macos-input-group"><label>NAMA / TIPE ARMADA</label><input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="CONTOH: CDD LONG BOX" /></div>
                       <div className="macos-input-group"><label>KAPASITAS MUATAN (TON/M3)</label><input value={formData.capacity} onChange={e => setFormData({...formData, capacity: e.target.value})} placeholder="CONTOH: 4 TON" /></div>
                       <div className="macos-input-group"><label>DESKRIPSI SPESIFIKASI</label><textarea style={{minHeight: '160px', resize: 'none'}} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
                    </div>
                 )}
              </div>

              <div style={{ padding: '24px 40px', borderTop: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
                 <button className="btn" style={{ minWidth: '120px', background: '#fff' }} onClick={() => { setShowModal(false); resetForm(); }}>BATAL</button>
                 <button className="btn btn-accent" style={{ minWidth: '240px', fontWeight: 950, fontSize: '13px' }} onClick={handleSave} disabled={loading}>
                   {loading ? 'MENYIMPAN...' : (isEditing ? 'PERBARUI DATA DATABASE' : 'SIMPAN DATA MASTER')}
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* MODAL BULK */}
      {showBulkModal && (
        <div className="macos-modal-overlay" onClick={() => setShowBulkModal(false)}>
           <div className="macos-modal-card" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
              <div className="modal-header-macos" style={{ background: 'var(--sidebar-bg)', color: '#fff' }}>
                 <h2 style={{ color: '#fff' }}>IMPORT DATA MASSAL</h2>
                 <button onClick={() => setShowBulkModal(false)} className="close-circle" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>✕</button>
              </div>
              <div className="modal-body-macos">
                 <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text3)', marginBottom: '24px', lineHeight: 1.8 }}>
                    Gunakan format pemisah ( | ) untuk memasukkan data sekaligus. Sistem akan melakukan validasi sebelum penyimpanan permanen pada ledger utama.
                 </div>
                 <div className="macos-input-group">
                    <textarea 
                        style={{ minHeight: '350px', fontFamily: 'var(--mono)', fontSize: '12px', resize: 'none', background: 'var(--bg)' }}
                        value={bulkData}
                        onChange={e => setBulkData(e.target.value)}
                        placeholder="NAMA | JENIS | BIDANG | ALAMAT..."
                    />
                 </div>
              </div>
              <div style={{ padding: '24px 40px', borderTop: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
                 <button className="btn" style={{ background: '#fff' }} onClick={() => setShowBulkModal(false)}>BATAL</button>
                 <button className="btn btn-accent" style={{ minWidth: '200px', fontWeight: 950 }} onClick={handleBulkSave} disabled={loading || !bulkData.trim()}>
                   {loading ? 'MEMPROSES...' : 'MULAI IMPORT DATA'}
                 </button>
              </div>
           </div>
        </div>
      )}

    </div>
  );
};

const Segment = ({ label, active, onClick }: any) => (
  <button onClick={onClick} style={{ padding: '6px 18px', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: 900, background: active ? '#fff' : 'transparent', boxShadow: active ? '0 4px 12px rgba(0,0,0,0.1)' : 'none', color: active ? 'var(--accent)' : 'var(--text3)', cursor: 'pointer', transition: '0.2s', letterSpacing: '0.05em' }}>{label}</button>
);

const ModalTab = ({ label, active, onClick }: any) => (
  <div onClick={onClick} style={{ padding: '16px 0', marginRight: '32px', fontSize: '10px', fontWeight: 900, cursor: 'pointer', color: active ? 'var(--accent)' : 'var(--text3)', borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent', transition: '0.2s', letterSpacing: '0.05em' }}>{label}</div>
);

const MasterCard = ({ name, sub, tags, onEdit, onDelete }: any) => (
  <div className="panel" style={{ padding: '24px', margin: 0, position: 'relative' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 900, fontSize: '15px', color: 'var(--text)', letterSpacing: '-0.2px' }}>{name}</div>
        <div style={{ fontSize: '11px', color: 'var(--text3)', fontWeight: 700, marginTop: '4px', lineHeight: 1.4 }}>{sub}</div>
      </div>
      <div style={{ display: 'flex', gap: '4px' }}>
         <button onClick={onEdit} style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', padding: '6px', borderRadius: '6px', color: 'var(--text2)' }} title="Edit"><IconEdit size={12} /></button>
         <button onClick={onDelete} style={{ background: 'var(--bg)', border: '1px solid var(--border)', cursor: 'pointer', padding: '6px', borderRadius: '6px', color: 'var(--rust)' }} title="Delete"><IconTrash size={12} /></button>
      </div>
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '20px' }}>
      {tags.map((t: string) => t && (
        <span key={t} style={{ background: 'var(--bg)', border: '1px solid var(--border)', padding: '4px 10px', borderRadius: '6px', fontSize: '9px', fontWeight: 900, color: 'var(--text2)', letterSpacing: '0.02em' }}>{t.toUpperCase()}</span>
      ))}
    </div>
  </div>
);

const StatCard = ({ label, value, color }: any) => (
  <div className="panel" style={{ padding: '24px', margin: 0 }}>
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '8px' }}>{label}</div>
    <div style={{ fontSize: '28px', fontWeight: 950, color: color, fontFamily: 'var(--mono)' }}>{value}</div>
  </div>
);

export default MasterData;
