import { useState, useEffect } from 'react';
import { systemApi } from '../services/api/system';

import { 
    IconSettings, 
    IconDownload, 
    IconDatabase,
    IconShield,
    IconInfo,
    IconCheckCircle,
    IconAlertTriangle
} from '../components/Icons';

const Settings = () => {
    const [activeTab, setActiveTab] = useState('profile');
    const [settings, setSettings] = useState<any>({});
    const [dbPath, setDbPath] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    const [manualBackupPath, setManualBackupPath] = useState('');
    const [manualRestorePath, setManualRestorePath] = useState('');

    useEffect(() => {
        fetchSettings();
        fetchDbPath();
    }, []);

    const fetchSettings = async () => {
        try {
            const data = await systemApi.getSettings();
            setSettings(data);
        } catch (e) {
            console.error("Failed to fetch settings:", e);
        }
    };

    const fetchDbPath = async () => {
        try {
            const path: string = await systemApi.getDbPath();
            setDbPath(path);
        } catch (e) {
            console.error("Failed to fetch db path:", e);
        }
    };

    const handleSaveSettings = async (updatedSettings: any) => {
        setLoading(true);
        try {
            await systemApi.saveSettings(updatedSettings);
            setSettings({ ...settings, ...updatedSettings });
            showMsg("System configuration successfully synchronized and persisted.", "success");
        } catch (e) {
            showMsg("Failed to synchronize system settings: " + e, "error");
        } finally {
            setLoading(false);
        }
    };

    const handleBackup = async () => {
        if (!manualBackupPath) {
            showMsg("A valid backup destination directory must be specified.", "error");
            return;
        }
        try {
            const res: string = await systemApi.backupDatabase(manualBackupPath);
            showMsg(res, "success");
        } catch (e) {
            showMsg("Backup procedure failed: " + e, "error");
        }
    };

    const handleRestore = async () => {
        if (!manualRestorePath) {
            showMsg("Source file for data restoration has not been selected.", "error");
            return;
        }
        if (!confirm("SYSTEM WARNING: The restoration procedure will overwrite all current operational data. This action is irreversible. Proceed?")) return;
        try {
            const res: string = await systemApi.restoreDatabase(manualRestorePath);
            showMsg(res, "success");
        } catch (e) {
            showMsg("Data restoration procedure failed: " + e, "error");
        }
    };

    const showMsg = (text: string, type: string) => {
        setMessage({ text, type });
        setTimeout(() => setMessage({ text: '', type: '' }), 5000);
    };

    const inputStyle = { background: '#fff', border: '1.5px solid var(--border)', borderRadius: '10px', padding: '12px 16px', fontSize: '13px', fontWeight: 700, outline: 'none', width: '100%', color: 'var(--text)', transition: '0.2s focus' };
    const labelStyle = { fontSize: '9px', fontWeight: 900, color: 'var(--text3)', marginBottom: '8px', display: 'block', letterSpacing: '0.15em', textTransform: 'uppercase' as const };

    return (
        <div className="settings-page animate-page-fade">
            <div style={{ marginBottom: '48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <div style={{ fontSize: '10px', fontWeight: 900, color: 'var(--text3)', letterSpacing: '0.2em', marginBottom: '4px' }}>ADMINISTRASI & TATA KELOLA SISTEM</div>
                    <h1 style={{ fontSize: '32px', fontWeight: 950, letterSpacing: '-1px', margin: 0 }}>Pengaturan Sistem</h1>
                </div>
                {message.text && (
                    <div className="animate-page-fade" style={{ 
                        padding: '12px 24px', 
                        borderRadius: '12px', 
                        background: message.type === 'success' ? 'var(--teal-dim)' : 'var(--rust-dim)',
                        color: message.type === 'success' ? 'var(--teal)' : 'var(--rust)',
                        fontWeight: 950,
                        fontSize: '11px',
                        letterSpacing: '0.05em',
                        border: `1.5px solid ${message.type === 'success' ? 'var(--teal)' : 'var(--rust)'}33`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                    }}>
                        {message.type === 'success' ? <IconCheckCircle size={14}/> : <IconAlertTriangle size={14}/>}
                        {message.text.toUpperCase()}
                    </div>
                )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '64px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {[
                        { id: 'profile', label: 'IDENTITAS KORPORAT', icon: <IconSettings size={14}/> },
                        { id: 'database', label: 'PEMELIHARAAN DATABASE', icon: <IconDatabase size={14}/> },
                        { id: 'tax', label: 'STANDAR PERPAJAKAN', icon: <IconShield size={14}/> },
                    ].map(tab => (
                        <div 
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                padding: '18px 24px',
                                borderRadius: '16px',
                                cursor: 'pointer',
                                fontWeight: 950,
                                fontSize: '11px',
                                letterSpacing: '0.1em',
                                transition: '0.2s',
                                background: activeTab === tab.id ? 'var(--sidebar-bg)' : 'transparent',
                                color: activeTab === tab.id ? '#fff' : 'var(--text3)',
                                border: activeTab === tab.id ? '1.5px solid var(--sidebar-bg)' : '1.5px solid transparent',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px'
                            }}
                        >
                            <span style={{ opacity: activeTab === tab.id ? 1 : 0.5 }}>{tab.icon}</span>
                            {tab.label}
                        </div>
                    ))}
                    
                    <div style={{ marginTop: '40px', padding: '24px', borderRadius: '20px', background: 'var(--bg)', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: '10px', fontWeight: 950, color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '12px' }}>KEPATUHAN SISTEM</div>
                        <div style={{ fontSize: '11px', lineHeight: 1.6, fontWeight: 700, color: 'var(--text2)' }}>
                            Semua perubahan konfigurasi dicatat dan diaudit. Pastikan nilai sesuai dengan dokumen resmi perusahaan.
                        </div>
                    </div>
                </div>

                <div className="panel" style={{ margin: 0, padding: '56px', borderRadius: '32px' }}>
                    
                    {activeTab === 'profile' && (
                        <div className="animate-page-fade">
                            <div style={{ marginBottom: '40px' }}>
                               <div style={{ fontSize: '20px', fontWeight: 950, letterSpacing: '-0.5px' }}>Identitas Resmi Entitas Korporat</div>
                               <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text3)', marginTop: '8px' }}>Data utama ini digunakan untuk semua dokumen resmi, termasuk Invoice dan Surat Jalan.</div>
                            </div>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                                <div style={{ gridColumn: 'span 2' }}>
                                    <label style={labelStyle}>NAMA LENGKAP PERUSAHAAN (SESUAI AKTA)</label>
                                    <input style={{...inputStyle, fontWeight: 950}} value={settings.company_name || ''} onChange={e => setSettings({...settings, company_name: e.target.value})} />
                                </div>
                                <div style={{ gridColumn: 'span 2' }}>
                                    <label style={labelStyle}>ALAMAT KANTOR PUSAT</label>
                                    <textarea style={{ ...inputStyle, minHeight: '120px', resize: 'none' }} value={settings.company_address || ''} onChange={e => setSettings({...settings, company_address: e.target.value})} />
                                </div>
                                <div>
                                    <label style={labelStyle}>NOMOR TELEPON RESMI</label>
                                    <input style={{...inputStyle, fontFamily: 'var(--mono)'}} value={settings.company_phone || ''} onChange={e => setSettings({...settings, company_phone: e.target.value})} />
                                </div>
                                <div>
                                    <label style={labelStyle}>NOMOR POKOK WAJIB PAJAK (NPWP)</label>
                                    <input style={{ ...inputStyle, fontFamily: 'var(--mono)', fontWeight: 950 }} value={settings.company_npwp || ''} onChange={e => setSettings({...settings, company_npwp: e.target.value})} />
                                </div>
                            </div>
                            <div style={{ marginTop: '56px', borderTop: '1px solid var(--border)', paddingTop: '40px' }}>
                               <button className="btn btn-accent" style={{ padding: '16px 48px', fontWeight: 950, fontSize: '13px' }} onClick={() => handleSaveSettings(settings)} disabled={loading}>
                                  {loading ? 'MENYINKRONKAN...' : 'SIMPAN PERUBAHAN PROFIL'}
                               </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'database' && (
                        <div className="animate-page-fade">
                            <div style={{ marginBottom: '40px' }}>
                               <div style={{ fontSize: '20px', fontWeight: 950, letterSpacing: '-0.5px' }}>Pemeliharaan & Integritas Database</div>
                               <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text3)', marginTop: '8px' }}>Lakukan backup sistematis untuk memastikan kontinuitas operasional dan redundansi data.</div>
                            </div>
                            
                            <div style={{ padding: '32px', background: 'var(--sidebar-bg)', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '48px', color: '#fff' }}>
                                <div style={{...labelStyle, color: 'rgba(255,255,255,0.5)'}}>PATH DATABASE AKTIF (SQLITE)</div>
                                <div style={{ fontSize: '12px', fontWeight: 900, color: 'var(--gold)', fontFamily: 'var(--mono)', wordBreak: 'break-all', marginTop: '4px' }}>{dbPath}</div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                                <div className="panel" style={{ padding: '40px', margin: 0, background: 'var(--bg)', borderRadius: '24px' }}>
                                    <div style={{ fontWeight: 950, fontSize: '14px', marginBottom: '8px' }}>ARSIP DATA (BACKUP)</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text3)', marginBottom: '24px', fontWeight: 700, lineHeight: 1.5 }}>Salin seluruh database ke penyimpanan eksternal yang aman.</div>
                                    <input style={{ ...inputStyle, fontSize: '11px', marginBottom: '16px', background: '#fff', fontFamily: 'var(--mono)' }} placeholder="TENTUKAN PATH TUJUAN..." value={manualBackupPath} onChange={e => setManualBackupPath(e.target.value)} />
                                    <button className="btn" style={{ width: '100%', padding: '14px', fontWeight: 950, fontSize: '11px', background: 'var(--sidebar-bg)', color: '#fff' }} onClick={handleBackup}><IconDownload size={12}/> JALANKAN BACKUP</button>
                                </div>
                                <div className="panel" style={{ padding: '40px', margin: 0, background: 'var(--bg)', borderRadius: '24px' }}>
                                    <div style={{ fontWeight: 950, fontSize: '14px', marginBottom: '8px' }}>PEMULIHAN DATA (RESTORE)</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text3)', marginBottom: '24px', fontWeight: 700, lineHeight: 1.5 }}>Rekonstruksi ledger dari sumber arsip. Data saat ini akan terhapus.</div>
                                    <input style={{ ...inputStyle, fontSize: '11px', marginBottom: '16px', background: '#fff', fontFamily: 'var(--mono)' }} placeholder="TENTUKAN PATH SUMBER..." value={manualRestorePath} onChange={e => setManualRestorePath(e.target.value)} />
                                    <button className="btn" style={{ width: '100%', padding: '14px', fontWeight: 950, fontSize: '11px', color: 'var(--rust)', border: '1.5px solid var(--rust)', background: 'transparent' }} onClick={handleRestore}>JALANKAN RESTORE</button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'tax' && (
                        <div className="animate-page-fade">
                            <div style={{ marginBottom: '40px' }}>
                               <div style={{ fontSize: '20px', fontWeight: 950, letterSpacing: '-0.5px' }}>Konfigurasi & Standar Perpajakan</div>
                               <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text3)', marginTop: '8px' }}>Parameter global ini berfungsi sebagai standar referensi untuk semua transaksi keuangan.</div>
                            </div>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', maxWidth: '520px' }}>
                                <div>
                                    <label style={labelStyle}>PAJAK PERTAMBAHAN NILAI (PPN)</label>
                                    <div style={{ position: 'relative' }}>
                                        <input style={{ ...inputStyle, paddingRight: '48px', fontFamily: 'var(--mono)', fontSize: '24px', fontWeight: 950 }} type="number" value={settings.tax_ppn || '11'} onChange={e => setSettings({...settings, tax_ppn: e.target.value})} />
                                        <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', fontWeight: 950, opacity: 0.2, fontSize: '16px' }}>%</span>
                                    </div>
                                </div>
                                <div>
                                    <label style={labelStyle}>PAJAK PENGHASILAN PS. 23 (PPh23)</label>
                                    <div style={{ position: 'relative' }}>
                                        <input style={{ ...inputStyle, paddingRight: '48px', fontFamily: 'var(--mono)', fontSize: '24px', fontWeight: 950 }} type="number" value={settings.tax_pph23 || '2'} onChange={e => setSettings({...settings, tax_pph23: e.target.value})} />
                                        <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', fontWeight: 950, opacity: 0.2, fontSize: '16px' }}>%</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div style={{ marginTop: '56px', padding: '32px', background: 'var(--bg)', borderRadius: '24px', border: '1px solid var(--border)', display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                                <div style={{ marginTop: '2px' }}><IconInfo size={20} color="var(--accent)" /></div>
                                <div>
                                    <div style={{ fontWeight: 950, fontSize: '12px', color: 'var(--text)', marginBottom: '8px' }}>ADVISORY AUDIT TEKNIS</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text3)', fontWeight: 700, lineHeight: 1.8 }}>
                                        MODIFIKASI PARAMETER FISKAL TIDAK AKAN BERDAMPAK RETROAKTIF PADA TRANSAKSI YANG SUDAH DICATAT. HANYA ENTRI LEDGER BARU YANG AKAN MENGIKUTI STANDAR TERBARU INI. SESUAIKAN HANYA SAAT TERJADI PERUBAHAN REGULASI.
                                    </div>
                                </div>
                            </div>
                            
                            <div style={{ marginTop: '56px', borderTop: '1px solid var(--border)', paddingTop: '40px' }}>
                               <button className="btn btn-accent" style={{ padding: '16px 48px', fontWeight: 950, fontSize: '13px' }} onClick={() => handleSaveSettings(settings)} disabled={loading}>
                                  {loading ? 'MENYINKRONKAN...' : 'TERAPKAN KONFIGURASI SISTEM'}
                                </button>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};

export default Settings;
