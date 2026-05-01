import { useState, useEffect } from 'react';
import { openUrl } from '@tauri-apps/plugin-opener';
import { masterApi } from '../services/api/master';
import { shipmentApi } from '../services/api/shipment';

import { IconPrint } from '../components/Icons';

const InvoicePDF = ({ shipmentId, onBack }: { shipmentId?: number, onBack?: () => void }) => {
  const [loading, setLoading] = useState(!!shipmentId);
  const [invoiceData, setInvoiceData] = useState<any>(null);

  useEffect(() => {
    if (!shipmentId) return;

    const fetchInvoiceData = async () => {
      setLoading(true);
      try {
        const [shipments, customers] = await Promise.all([
          shipmentApi.getDetailed(),
          masterApi.getCustomers()
        ]);

        const shipment = shipments.find(s => s.id === shipmentId);
        if (!shipment) throw new Error("Shipment not found");

        const customer = customers.find(c => c.id === shipment.customer_id);

        // Generate due date (+14 days)
        const dateObj = new Date(shipment.date);
        const dueDateObj = new Date(dateObj);
        dueDateObj.setDate(dueDateObj.getDate() + 14);

        const formatDate = (d: Date) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

        setInvoiceData({
          number: shipment.inv_no || `INV/ALB/${dateObj.getFullYear()}/${shipment.id}`,
          date: formatDate(dateObj),
          dueDate: formatDate(dueDateObj),
          status: shipment.status,
          customer: {
            name: customer?.name || shipment.customer_name || 'Unknown',
            address: customer?.address || 'Alamat tidak tersedia',
            phone: customer?.phone || '-',
            pic: customer?.pic_name || 'PIC Finance'
          },
          items: [
            { 
              id: shipment.id, 
              awb: shipment.awb || '-', 
              route: shipment.route || 'Unknown Route', 
              vehicle: shipment.fleet_type_name || 'Unknown Fleet', 
              amount: shipment.total_invoice || 0 
            }
          ],
          taxRate: shipment.tax_ppn ? shipment.tax_ppn / 100 : 0.11, // PPN default 11%
        });
      } catch (e) {
        console.error("Failed to load invoice:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchInvoiceData();
  }, [shipmentId]);

  if (!shipmentId) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--text3)' }}>Pilih transaksi untuk dicetak</h2>
        <p style={{ color: 'var(--text2)' }}>Silakan buka menu Piutang (AR) atau Laporan Penjualan lalu klik tombol "Cetak Invoice".</p>
        {onBack && <button className="macos-btn-secondary" style={{ marginTop: '20px' }} onClick={onBack}>Kembali</button>}
      </div>
    );
  }

  if (loading || !invoiceData) {
    return <div style={{ padding: '60px', textAlign: 'center', fontWeight: 700, color: 'var(--text3)' }}>Memuat data invoice...</div>;
  }

  const subtotal = invoiceData.items.reduce((sum: number, item: any) => sum + item.amount, 0);
  const tax = subtotal * invoiceData.taxRate;
  const grandTotal = subtotal + tax;

  const handleWhatsApp = () => {
    // Format message
    const message = `Halo ${invoiceData.customer.pic},\n\nBerikut adalah rincian tagihan dari PT. Armada Lintas Buana:\n\n*Nomor Invoice:* ${invoiceData.number}\n*Total Tagihan:* Rp ${grandTotal.toLocaleString('id-ID')}\n*Jatuh Tempo:* ${invoiceData.dueDate}\n\nMohon konfirmasi jika pembayaran telah dilakukan. Terima kasih.`;
    
    // Clean phone number
    let phone = invoiceData.customer.phone.replace(/\D/g, '');
    if (phone.startsWith('0')) phone = '62' + phone.substring(1);
    
    if (phone.length < 10) {
      alert("Nomor telepon customer tidak valid / tidak lengkap di Master Data.");
      return;
    }

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    openUrl(url);
  };

  return (
    <div className="invoice-container animate-fade-in">
      {/* ACTION BAR (SCREEN ONLY) */}
      <div className="invoice-actions no-print" style={{ display: 'flex', gap: '12px' }}>
         {onBack && <button className="macos-btn-secondary" onClick={onBack}>← Kembali</button>}
         <button className="macos-btn-secondary" onClick={() => window.print()}>
            <IconPrint size={14} /> Cetak Invoice (PDF)
         </button>
         <button className="macos-btn-primary" onClick={handleWhatsApp}>Kirim ke WhatsApp</button>
      </div>

      {/* ACTUAL INVOICE SHEET */}
      <div className="invoice-sheet">
         {/* KOP SURAT (LETTERHEAD) */}
         <div className="kop-surat" style={{ display: 'flex', alignItems: 'center', gap: '24px', borderBottom: '3px solid #1d1d1f', paddingBottom: '24px', marginBottom: '32px' }}>
            <img src="/alb.svg?v=2" alt="ALB Logo" style={{ height: '72px', width: 'auto' }} />
            <div style={{ flex: 1 }}>
               <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--accent)', letterSpacing: '-0.5px', marginBottom: '8px' }}>PT. ARMADA LINTAS BUANA</div>
               <div style={{ fontSize: '11px', color: 'var(--text2)', lineHeight: 1.5, maxWidth: '80%' }}>
                  Jl. Swadaya Pln Jl. Kampung Bulak No.190 A, RT.1/RW.2, Jatinegara,<br/>
                  Kec. Cakung, Kota Jakarta Timur, Daerah Khusus Ibukota Jakarta 13930
               </div>
            </div>
         </div>

         {/* INVOICE TITLE & META */}
         <div className="invoice-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '48px' }}>
            <h1 style={{ fontSize: '36px', fontWeight: 900, margin: '0', color: '#1d1d1f', letterSpacing: '-1px' }}>INVOICE</h1>
            <div className="inv-meta">
               <div style={{ display: 'grid', gridTemplateColumns: 'auto auto', gap: '6px 16px', textAlign: 'right', fontSize: '12px' }}>
                  <div style={{ color: 'var(--text3)', fontWeight: 600 }}>Nomor Invoice:</div>
                  <div style={{ fontWeight: 800 }}>{invoiceData.number}</div>
                  <div style={{ color: 'var(--text3)', fontWeight: 600 }}>Tanggal Terbit:</div>
                  <div style={{ fontWeight: 800 }}>{invoiceData.date}</div>
                  <div style={{ color: 'var(--text3)', fontWeight: 600 }}>Jatuh Tempo:</div>
                  <div style={{ fontWeight: 800 }}>{invoiceData.dueDate}</div>
               </div>
            </div>
         </div>

         {/* BILLING INFO */}
         <div className="inv-billing">
            <div className="bill-from">
               <div className="bill-label">DARI (PENGIRIM):</div>
               <div className="bill-name">PT. ARMADA LINTAS BUANA</div>
               <div className="bill-address">
                  Jl. Swadaya Pln Jl. Kampung Bulak No.190 A<br />
                  Cakung, Jakarta Timur 13930<br />
                  Email: finance@alb-logistics.com
               </div>
            </div>
            <div className="bill-to">
               <div className="bill-label">TAGIHAN UNTUK:</div>
               <div className="bill-name">{invoiceData.customer.name}</div>
               <div className="bill-address">
                  {invoiceData.customer.address}<br />
                  Attn: <span style={{ fontWeight: 700 }}>{invoiceData.customer.pic}</span> ({invoiceData.customer.phone})
               </div>
            </div>
         </div>

         {/* TABLE */}
         <table className="inv-table">
            <thead>
               <tr>
                  <th style={{ width: '5%' }}>NO</th>
                  <th style={{ width: '40%' }}>DESKRIPSI PENGIRIMAN</th>
                  <th style={{ width: '15%' }}>AWB / RESI</th>
                  <th style={{ width: '20%' }}>ARMADA</th>
                  <th style={{ width: '20%', textAlign: 'right' }}>HARGA (IDR)</th>
               </tr>
            </thead>
            <tbody>
               {invoiceData.items.map((item: any, index: number) => (
                  <tr key={item.id}>
                     <td style={{ color: 'var(--text3)', fontWeight: 600 }}>0{index + 1}</td>
                     <td>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{item.route}</div>
                        <div style={{ fontSize: '10px', color: 'var(--text3)', marginTop: '2px' }}>Jasa Angkutan Logistik</div>
                     </td>
                     <td style={{ fontWeight: 700, fontSize: '11px', color: 'var(--accent)' }}>{item.awb}</td>
                     <td style={{ fontSize: '11px', fontWeight: 500 }}>{item.vehicle}</td>
                     <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '13px' }}>{item.amount.toLocaleString('id-ID')}</td>
                  </tr>
               ))}
            </tbody>
         </table>

         {/* TOTALS */}
         <div className="inv-summary-container">
            <div className="inv-payment-info">
               <div className="bill-label">INSTRUKSI PEMBAYARAN:</div>
               <div style={{ padding: '16px', background: 'rgba(0,0,0,0.02)', border: '1px solid var(--border)', borderRadius: '8px', marginTop: '8px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text3)', marginBottom: '4px' }}>Transfer ke rekening:</div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent)' }}>Bank Mandiri</div>
                  <div style={{ fontSize: '16px', fontWeight: 900, margin: '4px 0', letterSpacing: '1px' }}>124-00-XXXXX-XX</div>
                  <div style={{ fontSize: '12px', fontWeight: 700 }}>A/N PT. ARMADA LINTAS BUANA</div>
               </div>
            </div>
            
            <div className="inv-totals">
               <div className="total-row">
                  <span style={{ color: 'var(--text3)' }}>Subtotal</span>
                  <span>Rp {subtotal.toLocaleString('id-ID')}</span>
               </div>
               <div className="total-row">
                  <span style={{ color: 'var(--text3)' }}>PPN ({invoiceData.taxRate * 100}%)</span>
                  <span>Rp {tax.toLocaleString('id-ID')}</span>
               </div>
               <div className="total-row grand-total">
                  <span>TOTAL TAGIHAN</span>
                  <span style={{ color: 'var(--accent)' }}>Rp {grandTotal.toLocaleString('id-ID')}</span>
               </div>
            </div>
         </div>

         {/* FOOTER / SIGNATURE */}
         <div className="inv-footer">
            <div className="inv-note">
               <strong style={{ color: '#000' }}>Catatan Penting:</strong><br/>
               Pembayaran dianggap sah apabila dana telah masuk ke rekening perusahaan. Harap melampirkan bukti transfer saat melakukan konfirmasi pembayaran.
            </div>
            <div className="inv-signature">
               <div style={{ fontSize: '12px', marginBottom: '80px', color: 'var(--text2)' }}>Hormat Kami,</div>
               <div style={{ borderTop: '1px solid var(--border)', paddingTop: '8px', fontWeight: 800, fontSize: '13px' }}>Finance Department</div>
               <div style={{ fontSize: '10px', color: 'var(--text3)' }}>PT. Armada Lintas Buana</div>
            </div>
         </div>
      </div>
    </div>
  );
};

export default InvoicePDF;
