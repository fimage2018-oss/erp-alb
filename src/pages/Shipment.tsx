import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { masterApi } from "../services/api/master";
import { shipmentApi } from "../services/api/shipment";

import { IconCalendar } from '../components/Icons';

// --- HELPER COMPONENTS ---
const labelStyle = { fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '6px', display: 'block', letterSpacing: '0.1em', textTransform: 'uppercase' };
const inputStyle = { background: '#fff', border: '1.5px solid var(--border)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 700, outline: 'none', width: '100%', color: 'var(--text)', transition: '0.2s focus' };

const Toast = ({ message, onClose }: { message: string, onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="macos-toast">
      <span style={{ color: 'var(--teal)', fontSize: '18px' }}>✓</span>
      {message.toUpperCase()}
    </div>
  );
};

const CustomDatePicker = ({ label, value, onChange }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(new Date(value || new Date()));
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  };

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const handleSelect = (day: number) => {
    const selected = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const iso = selected.toISOString().split('T')[0];
    onChange(iso);
    setIsOpen(false);
  };

  const renderDays = () => {
    const days = [];
    const totalDays = daysInMonth(viewDate.getFullYear(), viewDate.getMonth());
    const startDay = firstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());
    for (let i = 0; i < startDay; i++) days.push(<div key={`empty-${i}`} style={{ width: '32px', height: '32px' }}></div>);
    for (let d = 1; d <= totalDays; d++) {
      const isSelected = value === new Date(viewDate.getFullYear(), viewDate.getMonth(), d).toISOString().split('T')[0];
      days.push(
        <div key={d} onClick={() => handleSelect(d)} style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', cursor: 'pointer', borderRadius: '8px', background: isSelected ? 'var(--accent)' : 'transparent', color: isSelected ? '#fff' : 'var(--text)', fontWeight: isSelected ? 900 : 700 }}>
          {d}
        </div>
      );
    }
    return days;
  };

  const monthNames = ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI", "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"];

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>{label}</label>
      <div onClick={() => setIsOpen(!isOpen)} style={{ ...inputStyle, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isOpen ? '#fff' : 'var(--surface-dim)', borderColor: isOpen ? 'var(--accent)' : 'var(--border)' }}>
        <span style={{ fontWeight: 900, fontSize: '13px', color: value ? 'var(--text)' : 'var(--text3)', fontFamily: 'var(--mono)' }}>{value ? formatDateDisplay(value) : 'DD/MM/YYYY'}</span>
        <IconCalendar size={14} color="var(--text3)" />
      </div>
      {isOpen && (
        <div className="macos-dropdown-panel" style={{ padding: '20px', width: '280px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <button onClick={(e) => { e.stopPropagation(); setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1)); }} style={navBtnStyle}>‹</button>
            <div style={{ fontSize: '11px', fontWeight: 950, color: 'var(--text)', letterSpacing: '0.05em' }}>{monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}</div>
            <button onClick={(e) => { e.stopPropagation(); setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1)); }} style={navBtnStyle}>›</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center' }}>{renderDays()}</div>
        </div>
      )}
    </div>
  );
};

const navBtnStyle = { border: 'none', background: 'var(--bg)', width: '28px', height: '28px', borderRadius: '8px', cursor: 'pointer', fontWeight: 900, color: 'var(--text2)' };

const SearchableSelect = ({ label, options, value, onChange, placeholder }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt: any) => opt.label.toLowerCase().includes(search.toLowerCase()));
  const selectedOption = options.find((opt: any) => opt.value.toString() === value.toString());

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>{label}</label>
      <div onClick={() => setIsOpen(!isOpen)} style={{ ...inputStyle, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isOpen ? '#fff' : 'var(--surface-dim)', borderColor: isOpen ? 'var(--accent)' : 'var(--border)' }}>
        <span style={{ color: selectedOption ? 'var(--text)' : 'var(--text3)', fontWeight: 900, fontSize: '13px' }}>{selectedOption ? selectedOption.label.toUpperCase() : placeholder}</span>
        <span style={{ fontSize: '10px', opacity: 0.5 }}>▼</span>
      </div>
      {isOpen && (
        <div className="macos-dropdown-panel">
          <div style={{ padding: '12px', borderBottom: '1px solid var(--border)' }}><input autoFocus style={{ ...inputStyle, fontSize: '13px' }} placeholder="KETIK UNTUK MENCARI..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={(e) => e.stopPropagation()} /></div>
          <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
            {filteredOptions.length > 0 ? filteredOptions.map((opt: any) => (
              <div 
                key={opt.value} 
                onClick={() => { onChange(opt.value); setIsOpen(false); setSearch(''); }} 
                className={`macos-dropdown-item ${value.toString() === opt.value.toString() ? 'active' : ''}`}
              >
                {opt.label.toUpperCase()}
              </div>
            )) : <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text3)', fontSize: '11px', fontWeight: 900 }}>TIDAK DITEMUKAN</div>}
          </div>
        </div>
      )}
    </div>
  );
};

const SimpleSelect = ({ label, options, value, onChange }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt: any) => opt.value === value);

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>{label}</label>
      <div onClick={() => setIsOpen(!isOpen)} style={{ ...inputStyle, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isOpen ? '#fff' : 'var(--surface-dim)', borderColor: isOpen ? 'var(--accent)' : 'var(--border)' }}>
        <span style={{ color: 'var(--text)', fontWeight: 900, fontSize: '13px' }}>{selectedOption?.label || value}</span>
        <span style={{ fontSize: '10px', opacity: 0.5 }}>▼</span>
      </div>
      {isOpen && (
        <div className="macos-dropdown-panel" style={{ width: '100%', minWidth: '100px' }}>
          {options.map((opt: any) => (
            <div 
              key={opt.value} 
              onClick={() => { onChange(opt.value); setIsOpen(false); }} 
              className={`macos-dropdown-item ${value === opt.value ? 'active' : ''}`}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const Shipment = ({ initialData, onSaveSuccess }: { initialData?: any, onSaveSuccess?: () => void }) => {
  const [date, setDate] = useState(initialData?.date || new Date().toISOString().split('T')[0]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [fleetTypes, setFleetTypes] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(initialData?.customer_id?.toString() || '');
  const [selectedFleetTypeId, setSelectedFleetTypeId] = useState<string>(initialData?.fleet_type_id?.toString() || '');
  const [quantity, setQuantity] = useState(initialData?.quantity || 1);
  const [unit, setUnit] = useState(initialData?.unit || 'UNIT');
  const [unitPrice, setUnitPrice] = useState(initialData ? (initialData.sell_price / initialData.quantity) : 0);
  const [sellPrice, setSellPrice] = useState(initialData?.sell_price || 0);
  const [otherChargesAmount, setOtherChargesAmount] = useState(initialData?.other_costs || 0);
  const [otherChargesRemark, setOtherChargesRemark] = useState(initialData?.other_costs_remark || "");
  const [ppnMode, setPpnMode] = useState<'Efektif' | 'Normal'>(initialData?.tax_ppn > (initialData?.tax_dpp * 0.5) ? 'Normal' : 'Efektif');
  const [calcResult, setCalcResult] = useState<any>(null);
  const [originAddress, setOriginAddress] = useState(initialData?.origin_address || "");
  const [destAddress, setDestAddress] = useState(initialData?.dest_address || "");
  const [invNo, setInvNo] = useState(initialData?.inv_no || "");
  const [awb, setAwb] = useState(initialData?.awb || "");
  const [goods, setGoods] = useState(initialData?.goods || "");
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => { fetchMasterData(); }, []);

  const fetchMasterData = async () => {
    try {
      const [customers, fleets] = await Promise.all([masterApi.getCustomers(), masterApi.getFleetTypes()]);
      setCustomers(customers);
      setFleetTypes(fleets);
    } catch (e) { console.error("Failed to load master data:", e); }
  };

  useEffect(() => { setSellPrice(quantity * unitPrice); }, [quantity, unitPrice]);

  const calculate = () => {
    const gross = quantity * unitPrice;
    const dpp = gross / 10;
    let ppn = 0;
    if (ppnMode === 'Efektif') ppn = dpp * 0.11;
    else ppn = gross * 0.11;
    setCalcResult({ gross, dpp, ppn, otherChargesAmount, total_invoice: gross + ppn + otherChargesAmount });
  };

  useEffect(() => { calculate(); }, [quantity, unitPrice, ppnMode, otherChargesAmount]);

  const handleSaveShipment = async () => {
    if (!invNo || !selectedCustomerId) { alert("Nomor Manifest dan Pelanggan wajib diisi!"); return; }
    setLoading(true);
    try {
        const shipment = {
            id: initialData?.id || null,
            inv_no: invNo, awb: awb || null, date: date,
            customer_id: parseInt(selectedCustomerId),
            fleet_type_id: selectedFleetTypeId ? parseInt(selectedFleetTypeId) : null,
            vendor_id: initialData?.vendor_id || null,
            origin_address: originAddress, dest_address: destAddress,
            route: initialData?.route || `${originAddress.split(',')[0]} - ${destAddress.split(',')[0]}`,
            goods: goods, quantity: parseFloat(quantity.toString()), unit: unit,
            sell_price: parseFloat(sellPrice.toString()),
            rent_price: initialData?.rent_price || 0.0,
            op_cost: initialData?.op_cost || 0.0,
            tax_dpp: calcResult ? parseFloat(calcResult.dpp.toString()) : 0,
            tax_ppn: calcResult ? parseFloat(calcResult.ppn.toString()) : 0,
            tax_pph23: 0,
            other_costs: parseFloat(otherChargesAmount.toString()),
            other_costs_remark: otherChargesRemark,
            total_invoice: calcResult ? parseFloat(calcResult.total_invoice.toString()) : 0,
            status: initialData?.status || 'NEW'
        };
        if (initialData) {
          await shipmentApi.update(shipment);
          setToastMsg("Update data order berhasil.");
        } else {
          await shipmentApi.create(shipment);
          setToastMsg("Sales order baru berhasil diterbitkan.");
        }
        if (onSaveSuccess) setTimeout(onSaveSuccess, 1500);
    } catch (e) { alert("Gagal menyimpan: " + e); }
    finally { setLoading(false); }
  };

  const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);

  const handleNumChange = (e: ChangeEvent<HTMLInputElement>, setter: (val: number) => void) => {
    const clean = e.target.value.replace(/\D/g, '');
    setter(clean ? parseInt(clean, 10) : 0);
  };

  const formatInputNumber = (num: number) => num === 0 ? '' : new Intl.NumberFormat('id-ID').format(num);

  return (
    <div className="shipment-page animate-page-fade">
      <div style={{ marginBottom: '40px' }}>
        <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '4px' }}>MANAJEMEN SALES ORDER LOGISTIK</div>
        <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1px', margin: 0 }}>{initialData ? 'Koreksi Order Pengiriman' : 'Penerbitan Sales Order Baru'}</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr', gap: '32px' }}>
        <div className="panel" style={{ margin: 0 }}>
          <div className="panel-header" style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)', background: '#fff' }}>
            <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text)', letterSpacing: '0.05em' }}>DATA MANIFEST & KOMPONEN BIAYA</div>
          </div>
          
          <div style={{ padding: '40px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              <CustomDatePicker label="TANGGAL OPERASIONAL (DO DATE)" value={date} onChange={setDate} />
              <SearchableSelect label="ENTITAS SHIPPER / PELANGGAN" placeholder="PILIH PELANGGAN..." options={customers.map(c => ({ value: c.id, label: `${c.legal_type}. ${c.name}` }))} value={selectedCustomerId} onChange={setSelectedCustomerId} />
              <div><label style={labelStyle}>NOMOR ORDER PENGIRIMAN (SO)</label><input style={{...inputStyle, fontFamily: 'var(--mono)'}} value={invNo} onChange={(e) => setInvNo(e.target.value)} placeholder="SO/ALB/..." /></div>
              <div><label style={labelStyle}>NOMOR RESI / AWB (OPSIONAL)</label><input style={{...inputStyle, fontFamily: 'var(--mono)'}} value={awb} onChange={(e) => setAwb(e.target.value)} placeholder="AWB/..." /></div>
              <div style={{ gridColumn: 'span 2' }}><label style={labelStyle}>ALAMAT LENGKAP ASAL (ORIGIN)</label><textarea style={{...inputStyle, minHeight: '80px', resize: 'none'}} value={originAddress} onChange={(e) => setOriginAddress(e.target.value)} placeholder="MASUKKAN ALAMAT MUAT LENGKAP..." /></div>
              <div style={{ gridColumn: 'span 2' }}><label style={labelStyle}>ALAMAT LENGKAP TUJUAN (DESTINATION)</label><textarea style={{...inputStyle, minHeight: '80px', resize: 'none'}} value={destAddress} onChange={(e) => setDestAddress(e.target.value)} placeholder="MASUKKAN ALAMAT BONGKAR LENGKAP..." /></div>
              <div><label style={labelStyle}>DESKRIPSI MUATAN / KOMODITAS</label><input style={inputStyle} value={goods} onChange={(e) => setGoods(e.target.value)} placeholder="CONTOH: GENERAL CARGO / RAW MATERIAL" /></div>
              <SearchableSelect label="SPESIFIKASI ARMADA DIMINTA" placeholder="PILIH ARMADA..." options={fleetTypes.map(f => ({ value: f.id, label: f.name }))} value={selectedFleetTypeId} onChange={setSelectedFleetTypeId} />
              
              <div style={{ gridColumn: 'span 2', display: 'grid', gridTemplateColumns: '1fr 120px 2fr', gap: '20px', background: 'var(--bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <div>
                    <label style={labelStyle}>VOLUME / QTY</label>
                    <input style={{...inputStyle, fontFamily: 'var(--mono)'}} value={formatInputNumber(quantity)} onChange={(e) => handleNumChange(e, setQuantity)} placeholder="0" />
                </div>
                <SimpleSelect 
                    label="SATUAN" 
                    options={[
                        { value: 'UNIT', label: 'UNIT' },
                        { value: 'KG', label: 'KG' },
                        { value: 'KGV', label: 'KGV' },
                        { value: 'CBM', label: 'CBM' }
                    ]} 
                    value={unit} 
                    onChange={setUnit} 
                />
                <div>
                    <label style={labelStyle}>HARGA SATUAN (UNIT PRICE)</label>
                    <input type="text" value={formatInputNumber(unitPrice)} onChange={(e) => handleNumChange(e, setUnitPrice)} style={{ ...inputStyle, fontSize: '18px', fontWeight: 950, color: 'var(--accent)', fontFamily: 'var(--mono)' }} placeholder="0" />
                </div>
              </div>

              <div style={{ gridColumn: 'span 2', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                <div>
                    <label style={labelStyle}>KETERANGAN BIAYA LAIN-LAIN</label>
                    <input type="text" value={otherChargesRemark} onChange={(e) => setOtherChargesRemark(e.target.value)} style={{ ...inputStyle }} placeholder="MISAL: BIAYA INAP / OVERTIME" />
                </div>
                <div>
                    <label style={labelStyle}>NOMINAL BIAYA LAIN (IDR)</label>
                    <input type="text" value={formatInputNumber(otherChargesAmount)} onChange={(e) => handleNumChange(e, setOtherChargesAmount)} style={{ ...inputStyle, fontSize: '15px', fontWeight: 950, color: 'var(--gold)', fontFamily: 'var(--mono)' }} placeholder="0" />
                </div>
              </div>
            </div>
          </div>

          <div style={{ padding: '24px 40px', borderTop: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)' }}>METODE PERHITUNGAN PPN:</span>
                <div style={{ display: 'flex', background: '#fff', padding: '4px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                    <button type="button" onClick={() => setPpnMode('Efektif')} style={{ padding: '6px 14px', border: 'none', borderRadius: '6px', fontSize: '9px', fontWeight: 900, background: ppnMode === 'Efektif' ? 'var(--accent)' : 'transparent', color: ppnMode === 'Efektif' ? '#fff' : 'var(--text3)', cursor: 'pointer', transition: '0.2s' }}>EFEKTIF (1.1%)</button>
                    <button type="button" onClick={() => setPpnMode('Normal')} style={{ padding: '6px 14px', border: 'none', borderRadius: '6px', fontSize: '9px', fontWeight: 900, background: ppnMode === 'Normal' ? 'var(--accent)' : 'transparent', color: ppnMode === 'Normal' ? '#fff' : 'var(--text3)', cursor: 'pointer', transition: '0.2s' }}>NORMAL (11%)</button>
                </div>
            </div>
            <button className="btn btn-accent" style={{ minWidth: '280px', padding: '16px 32px', fontWeight: 950, fontSize: '13px' }} onClick={handleSaveShipment} disabled={loading}>
                {loading ? 'MEMPROSES...' : (initialData ? 'SIMPAN PERUBAHAN' : 'VALIDASI & TERBITKAN ORDER')}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <div className="panel" style={{ background: 'var(--sidebar-bg)', color: '#fff', border: 'none', margin: 0 }}>
             <div style={{ padding: '32px' }}>
                <div style={{ fontSize: '9px', fontWeight: 900, opacity: 0.5, letterSpacing: '0.15em', marginBottom: '24px' }}>RINGKASAN TAGIHAN & EKSPOSUR</div>
                <SummaryRow label="OMSET BRUTO" val={calcResult ? formatIDR(calcResult.gross) : '-'} color="#fff" />
                <SummaryRow label="BIAYA LAIN-LAIN" val={calcResult ? `+ ${formatIDR(calcResult.otherChargesAmount)}` : '-'} color="var(--gold)" />
                <SummaryRow label={`PAJAK PPN (${ppnMode === 'Efektif' ? '1.1%' : '11%'})`} val={calcResult ? `+ ${formatIDR(calcResult.ppn)}` : '-'} color="var(--teal)" />
                <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--teal)', marginBottom: '8px' }}>TOTAL TAGIHAN SALES ORDER (AR)</div>
                  <SummaryRow label="" val={calcResult ? formatIDR(calcResult.total_invoice) : '-'} large color="var(--teal)" />
                </div>
             </div>
          </div>
        </div>
      </div>
      <div className="toast-container">{toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg('')} />}</div>
    </div>
  );
};

const SummaryRow = ({ label, val, color, large }: any) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: label ? '12px' : '0' }}>
    {label && <span style={{ fontSize: '11px', fontWeight: 900, color: color || '#fff', opacity: 0.7 }}>{label}</span>}
    <span style={{ fontSize: large ? '28px' : '15px', fontWeight: 950, color: color || '#fff', fontFamily: 'var(--mono)' }}>{val}</span>
  </div>
);

export default Shipment;
