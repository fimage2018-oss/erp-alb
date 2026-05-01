import { useState, useEffect } from 'react';
import { shipmentApi } from "../services/api/shipment";

import { IconShipment, IconPrint, IconSearch, IconPlus, IconEdit, IconTrash } from '../components/Icons';

import ShipmentInput from './Shipment';

// --- HELPER COMPONENTS ---

const ShipmentView = () => {
    const [viewMode, setViewMode] = useState<'list' | 'input' | 'edit'>('list');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedShipment, setSelectedShipment] = useState<any>(null);
    const [editingShipment, setEditingShipment] = useState<any>(null);
    const [shipments, setShipments] = useState<any[]>([]);
    const [assignments, setAssignments] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (viewMode === 'list') fetchShipments();
    }, [viewMode]);

    useEffect(() => {
        if (selectedShipment) fetchAssignments(selectedShipment.id);
        else setAssignments([]);
    }, [selectedShipment]);

    const fetchShipments = async () => {
        setLoading(true);
        try {
            const data: any[] = await shipmentApi.getDetailed();
            setShipments(data);
        } catch (e) {
            console.error("Fetch shipments error:", e);
        } finally {
            setLoading(false);
        }
    };

    const fetchAssignments = async (shipment_id: number) => {
        try {
            setAssignments(await shipmentApi.getAssignments(shipment_id));
        } catch (e) { console.error("Fetch assignments error:", e); }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Hapus data Sales Order ini secara permanen?")) return;
        try {
            await shipmentApi.delete(id);
            fetchShipments();
        } catch (e) {
            alert("Gagal menghapus: " + e);
        }
    };

    const handleEdit = (s: any) => {
        setEditingShipment(s);
        setViewMode('edit');
    };

    const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);

    const filteredShipments = shipments.filter(s => {
        const q = searchQuery.toLowerCase();
        return s.inv_no.toLowerCase().includes(q) || (s.customer_name || '').toLowerCase().includes(q);
    });

    const calculateTotalVendorCost = () => assignments.reduce((acc, curr) => acc + curr.rent_price + curr.op_cost - (curr.use_pph23 ? curr.rent_price * 0.02 : 0), 0);

    if (viewMode === 'input' || viewMode === 'edit') {
        return (
            <div className="animate-page-fade">
                <div style={{ padding: '24px 0' }}>
                    <button className="macos-btn-secondary" style={{ padding: '10px 24px', fontWeight: 900, fontSize: '11px' }} onClick={() => { setViewMode('list'); setEditingShipment(null); }}>‹ KEMBALI KE MONITORING ORDER</button>
                </div>
                <ShipmentInput
                    initialData={editingShipment}
                    onSaveSuccess={() => { 
                        setViewMode('list'); 
                        setEditingShipment(null); 
                        fetchShipments(); 
                    }}
                />
            </div>
        );
    }

    const totalPiutang = filteredShipments.reduce((acc, curr) => acc + curr.total_invoice, 0);

    return (
        <div className="shipment-view animate-page-fade">
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '40px' }}>
                <div>
                    <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.15em', marginBottom: '4px' }}>MONITORING SALES ORDER LOGISTIK</div>
                    <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1px', margin: 0 }}>Arsip Order Pengiriman</h1>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <div className="search-bar" style={{ width: '320px', margin: 0 }}>
                        <IconSearch size={14} />
                        <input type="text" placeholder="CARI NO. ORDER / PELANGGAN..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                    </div>
                    <button className="btn btn-accent" style={{ padding: '10px 24px', fontWeight: 950 }} onClick={() => setViewMode('input')}>
                        <IconPlus size={16} /> PENERBITAN ORDER BARU
                    </button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '32px' }}>
                <KpiCard label="VOLUME ORDER" value={filteredShipments.length.toString()} sub="Bulan Berjalan" color="var(--accent)" />
                <KpiCard label="BELUM DISPATCH" value={filteredShipments.filter(s => s.assignment_count === 0).length.toString()} sub="Antrian Driver" color="var(--rust)" />
                <KpiCard label="DISTRIBUSI AKTIF" value={filteredShipments.filter(s => s.assignment_count > 0).length.toString()} sub="On-Progress" color="var(--teal)" />
                <KpiCard label="ESTIMASI PIUTANG" value={formatIDR(totalPiutang)} sub="Total Nilai Order" color="var(--accent)" />
            </div>

            <div className="panel" style={{ margin: 0 }}>
                {loading ? (
                    <div style={{ padding: '100px', textAlign: 'center' }}>
                        <div className="spinner-mini" style={{ margin: '0 auto' }}></div>
                        <div style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text3)', marginTop: '12px' }}>MENYINKRONKAN DATA MANIFEST...</div>
                    </div>
                ) : (
                    <table className="master-table">
                        <thead>
                            <tr>
                                <th style={{ paddingLeft: '32px' }}>NO. ORDER (SO)</th>
                                <th>TANGGAL</th>
                                <th>NAMA CUSTOMER</th>
                                <th style={{ textAlign: 'right' }}>TOTAL TAGIHAN</th>
                                <th style={{ textAlign: 'center' }}>STATUS</th>
                                <th style={{ textAlign: 'center', paddingRight: '32px' }}>AKSI</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredShipments.map(s => (
                                <tr key={s.id} className="table-row-hover">
                                    <td style={{ paddingLeft: '32px' }}>
                                        <div style={{ fontWeight: 950, color: 'var(--accent)', fontSize: '13px', fontFamily: 'var(--mono)' }}>{s.inv_no}</div>
                                    </td>
                                    <td>
                                        <div style={{ fontWeight: 800, color: 'var(--text)', fontSize: '12px' }}>{new Date(s.date).toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'}).toUpperCase()}</div>
                                    </td>
                                    <td>
                                        <div style={{ fontWeight: 900, color: 'var(--text)', fontSize: '12px' }}>{s.customer_legal_type}. {s.customer_name}</div>
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: 950, color: 'var(--text)', fontFamily: 'var(--mono)', fontSize: '13px' }}>{formatIDR(s.total_invoice)}</td>
                                    <td style={{ textAlign: 'center' }}>
                                        <span style={{ fontSize: '9px', fontWeight: 900, background: s.assignment_count > 0 ? 'var(--teal-dim)' : 'var(--rust-dim)', color: s.assignment_count > 0 ? 'var(--teal)' : 'var(--rust)', padding: '4px 12px', borderRadius: '6px', display: 'inline-block' }}>
                                            {s.assignment_count > 0 ? 'DIPROSES' : 'MENUNGGU'}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'center', paddingRight: '32px' }}>
                                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                                            <button className="macos-action-btn" onClick={() => setSelectedShipment(s)} title="Detail"><IconSearch size={14} /></button>
                                            <button className="macos-action-btn" style={{ color: 'var(--accent)' }} onClick={() => handleEdit(s)} title="Edit"><IconEdit size={14} /></button>
                                            <button className="macos-action-btn" style={{ color: 'var(--rust)' }} onClick={() => handleDelete(s.id)} title="Hapus"><IconTrash size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {selectedShipment && (
                <div className="macos-modal-overlay" onClick={() => setSelectedShipment(null)}>
                    <div className="macos-modal-card" style={{ maxWidth: '880px' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header-macos" style={{ background: 'var(--sidebar-bg)', color: '#fff', padding: '24px 40px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                <div style={{ background: 'rgba(255,255,255,0.1)', padding: '12px', borderRadius: '14px' }}><IconShipment size={24} color="#fff" /></div>
                                <div>
                                    <div style={{ fontSize: '9px', fontWeight: 900, opacity: 0.5, letterSpacing: '0.15em', marginBottom: '4px' }}>SALES ORDER MONITORING DETAIL</div>
                                    <h2 style={{ color: '#fff', fontSize: '24px', fontFamily: 'var(--mono)' }}>{selectedShipment.inv_no}</h2>
                                </div>
                            </div>
                            <button onClick={() => setSelectedShipment(null)} className="close-circle" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}>✕</button>
                        </div>

                        <div className="modal-body-macos" style={{ background: 'var(--bg)', padding: '32px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '32px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                                    <div className="panel" style={{ padding: '24px', margin: 0 }}>
                                        <DetailLabel>ENTITAS SHIPPER</DetailLabel>
                                        <div style={{ fontWeight: 950, fontSize: '28px', color: 'var(--accent)', marginBottom: '12px' }}>{selectedShipment.customer_legal_type}. {selectedShipment.customer_name}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text2)', fontWeight: 900, fontFamily: 'var(--mono)' }}>ESTIMASI MUAT: {new Date(selectedShipment.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}</div>
                                    </div>
                                    <div className="panel" style={{ padding: '24px', margin: 0 }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                                            <div><DetailLabel>LOKASI ORIGIN</DetailLabel><div style={{ fontWeight: 900, fontSize: '12px', lineHeight: 1.5 }}>{selectedShipment.origin_address.toUpperCase()}</div></div>
                                            <div><DetailLabel>LOKASI DESTINATION</DetailLabel><div style={{ fontWeight: 900, fontSize: '12px', lineHeight: 1.5 }}>{selectedShipment.dest_address.toUpperCase()}</div></div>
                                        </div>
                                        <div style={{ borderTop: '1px solid var(--border)', marginTop: '32px', paddingTop: '32px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
                                            <div><DetailLabel>KOMODITAS</DetailLabel><div style={{ fontWeight: 950, fontSize: '14px' }}>{selectedShipment.goods.toUpperCase()}</div></div>
                                            <div><DetailLabel>VOLUME / QTY</DetailLabel><div style={{ fontWeight: 950, fontSize: '14px', fontFamily: 'var(--mono)' }}>{selectedShipment.quantity} {selectedShipment.unit}</div></div>
                                            <div><DetailLabel>REQ. ARMADA</DetailLabel><div style={{ fontWeight: 950, fontSize: '12px', color: 'var(--accent)', background: 'var(--accent-dim)', padding: '4px 12px', borderRadius: '6px', display: 'inline-block' }}>{selectedShipment.fleet_type_name.toUpperCase()}</div></div>
                                        </div>
                                    </div>

                                    <div className="panel" style={{ padding: '32px', margin: 0 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                                            <DetailLabel style={{ marginBottom: 0 }}>DISPATCH VENDOR & UNIT ({assignments.length})</DetailLabel>
                                        </div>
                                        {assignments.length > 0 ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                {assignments.map(a => (
                                                    <div key={a.id} style={{ padding: '20px', background: 'var(--bg)', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                                            <div style={{ fontWeight: 950, fontSize: '14px' }}>{a.vendor_name.toUpperCase()}</div>
                                                            <div style={{ fontSize: '11px', fontWeight: 950, color: 'var(--accent)', background: 'var(--accent-dim)', padding: '4px 12px', borderRadius: '6px', fontFamily: 'var(--mono)' }}>{a.license_plate || 'PLATE-TBA'}</div>
                                                        </div>
                                                        <div style={{ fontWeight: 950, fontSize: '13px', fontFamily: 'var(--mono)' }}>{formatIDR(a.rent_price)}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div style={{ padding: '40px', textAlign: 'center', background: 'var(--rust-dim)', borderRadius: '12px', border: '1px dashed var(--rust)', color: 'var(--rust)', fontWeight: 950, fontSize: '11px' }}>
                                                TIDAK ADA UNIT TERKONTRAK PADA MANIFEST INI
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                                    <div className="panel" style={{ background: 'var(--sidebar-bg)', color: '#fff', padding: '24px', margin: 0 }}>
                                        <div style={{ fontSize: '9px', fontWeight: 900, opacity: 0.5, letterSpacing: '0.15em', marginBottom: '20px' }}>PROYEKSI FINANSIAL</div>
                                        <FinancialRow label="FREIGHT REVENUE" val={formatIDR(selectedShipment.sell_price)} />
                                        <FinancialRow label="BIAYA LAIN-LAIN" val={formatIDR(selectedShipment.other_costs || 0)} />
                                        {selectedShipment.other_costs_remark && (
                                            <div style={{ fontSize: '10px', color: 'var(--gold)', fontWeight: 800, marginTop: '-10px', marginBottom: '14px', textAlign: 'right', opacity: 0.8 }}>
                                                {selectedShipment.other_costs_remark.toUpperCase()}
                                            </div>
                                        )}
                                        <FinancialRow label="PAJAK PPN" val={formatIDR(selectedShipment.tax_ppn)} />
                                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: '20px', paddingTop: '20px' }}>
                                            <div style={{ fontSize: '9px', fontWeight: 900, opacity: 0.4, marginBottom: '8px' }}>ACCOUNT RECEIVABLE (AR)</div>
                                            <div style={{ fontWeight: 950, fontSize: '24px', color: 'var(--teal)', fontFamily: 'var(--mono)' }}>{formatIDR(selectedShipment.total_invoice)}</div>
                                        </div>
                                    </div>

                                    {assignments.length > 0 && (
                                        <div className="panel" style={{ padding: '24px', margin: 0 }}>
                                            <DetailLabel>PROYEKSI LABA KOTOR</DetailLabel>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                                    <span style={{ color: 'var(--text3)', fontWeight: 900 }}>EXPENSE VENDOR</span>
                                                    <span style={{ fontWeight: 950, fontFamily: 'var(--mono)' }}>{formatIDR(calculateTotalVendorCost())}</span>
                                                </div>
                                            </div>
                                            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '24px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '13px', fontWeight: 950 }}>EST. MARGIN</span>
                                                    <span style={{ fontWeight: 950, fontSize: '24px', color: 'var(--teal)', fontFamily: 'var(--mono)' }}>
                                                        {formatIDR(selectedShipment.total_invoice - calculateTotalVendorCost())}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--teal)', marginTop: '8px', textAlign: 'right' }}>
                                                    RATIO: {((selectedShipment.total_invoice - calculateTotalVendorCost()) / selectedShipment.total_invoice * 100).toFixed(1)}%
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div style={{ padding: '24px 40px', borderTop: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button className="btn" style={{ background: '#fff' }} onClick={() => setSelectedShipment(null)}>TUTUP</button>
                            <button className="btn btn-accent" style={{ padding: '12px 32px', fontWeight: 950, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <IconPrint size={16} /> CETAK SALES ORDER
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const DetailLabel = ({ children, style }: any) => (
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '8px', display: 'block', ...style }}>{children}</div>
);

const FinancialRow = ({ label, val }: any) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', marginBottom: '14px' }}>
        <span style={{ opacity: 0.7, fontWeight: 900 }}>{label}</span>
        <span style={{ fontWeight: 950, fontFamily: 'var(--mono)' }}>{val}</span>
    </div>
);

const KpiCard = ({ label, value, sub, color }: any) => (
  <div className="panel" style={{ padding: '24px', margin: 0, border: '1px solid var(--border)', background: '#fff', position: 'relative', overflow: 'hidden' }}>
    <div style={{ fontSize: '9px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '12px' }}>{label}</div>
    <div style={{ fontSize: '24px', fontWeight: 950, color: '#000', fontFamily: 'var(--mono)', letterSpacing: '-1px' }}>{value}</div>
    <div style={{ fontSize: '10px', fontWeight: 800, color: color, marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: color }}></div>
        {sub}
    </div>
    <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '60px', height: '60px', background: color, opacity: 0.03, borderRadius: '50%' }}></div>
  </div>
);

export default ShipmentView;
