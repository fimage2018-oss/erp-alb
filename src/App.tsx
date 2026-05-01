import { useState } from "react";
import "./App.css";

// Import Icons
import { 
  IconDashboard, IconShipment, IconReceivables, 
  IconPayables, IconPettyCash, IconSales, 
  IconJob, IconMaster, IconPrint,
  IconSearch, IconProfitLoss
} from "./components/Icons";

// Import Pages
import Dashboard from "./pages/Dashboard";
import AR from "./pages/AR";
import AP from "./pages/AP";
import ShipmentView from "./pages/ShipmentView";
import PettyCash from "./pages/PettyCash";
import MasterData from "./pages/MasterData";
import InvoicePDF from "./pages/InvoicePDF";
import SalesReport from "./pages/SalesReport";
import JobReport from "./pages/JobReport";
import DriverDispatch from "./pages/DriverDispatch";
import OpsMonitoring from "./pages/OpsMonitoring";
import ProfitLoss from "./pages/ProfitLoss";
import Login from "./pages/Login";
import Settings from "./pages/Settings";

const Logo = ({ size = 32 }: { size?: number }) => (
  <img 
    src="/alb.svg?v=2" 
    width={size} 
    height={size} 
    alt="ALB Logo" 
    style={{ objectFit: 'contain', filter: 'brightness(0) invert(1)' }} 
  />
);

const NavItem = ({ icon: Icon, label, active, onClick, badge, collapsed }: { icon: any, label: string, active: boolean, onClick: () => void, badge?: string, collapsed: boolean }) => (
  <div 
    onClick={onClick}
    className={`nitem ${active ? 'on' : ''}`}
    title={collapsed ? label : ""}
  >
    <span className="nicon">
      <Icon size={20} />
    </span>
    {!collapsed && <span style={{ flex: 1 }}>{label}</span>}
    {!collapsed && badge && (
      <span style={{ 
        fontSize: '9px', 
        background: active ? 'rgba(255,255,255,0.25)' : 'var(--accent)', 
        color: '#fff', 
        padding: '2px 8px', borderRadius: '10px', fontWeight: 900,
        letterSpacing: '0.05em'
      }}>{badge}</span>
    )}
  </div>
);

function App() {
  const [user, setUser] = useState<any>(null);
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const renderPage = () => {
    if (activePage.startsWith('invoice:')) {
      const id = parseInt(activePage.split(':')[1]);
      return <InvoicePDF shipmentId={id} onBack={() => setActivePage('ar')} />;
    }

    switch (activePage) {
      case 'dashboard': return <Dashboard user={user} onNavigate={setActivePage} />;
      case 'ops-monitoring': return <OpsMonitoring />;
      case 'shipment-list': return <ShipmentView />;
      case 'dispatch': return <DriverDispatch />;
      case 'ar': return <AR onNavigate={setActivePage} />;
      case 'ap': return <AP />;
      case 'petty': return <PettyCash />;
      case 'master': return <MasterData />;
      case 'invoice': return <InvoicePDF onBack={() => setActivePage('dashboard')} />;
      case 'sales': return <SalesReport onNavigate={setActivePage} />;
      case 'profit-loss': return <ProfitLoss />;
      case 'job': return <JobReport />;
      case 'settings': return <Settings />;
      default: return <Dashboard />;
    }
  };

  if (!user) {
    return <Login onLogin={(u) => setUser(u)} />;
  }

  return (
    <div className="app">
      <div className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="brand">
          <div className="brand-logo-container">
            <Logo size={32} />
            {!sidebarCollapsed && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: '15px', fontWeight: 900, letterSpacing: '-0.5px', color: '#fff' }}>
                  ALB LOGISTICS
                </div>
                <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Command Center</div>
              </div>
            )}
          </div>
        </div>

        <nav style={{ flex: 1, overflowY: 'auto', paddingBottom: '20px' }}>
          <div className="nav-label">{sidebarCollapsed ? "•" : "Menu Utama"}</div>
          <NavItem icon={IconDashboard} label="Dashboard" active={activePage === 'dashboard'} onClick={() => setActivePage('dashboard')} collapsed={sidebarCollapsed} />
          
          <div className="nav-label">{sidebarCollapsed ? "•" : "Operasional"}</div>
          <NavItem icon={IconDashboard} label="Monitoring Sales Order" active={activePage === 'ops-monitoring'} onClick={() => setActivePage('ops-monitoring')} collapsed={sidebarCollapsed} />
          <NavItem icon={IconShipment} label="Arsip Order Pengiriman" active={activePage === 'shipment-list'} onClick={() => setActivePage('shipment-list')} collapsed={sidebarCollapsed} />
          <NavItem icon={IconJob} label="Penugasan Driver & Unit" active={activePage === 'dispatch'} onClick={() => setActivePage('dispatch')} collapsed={sidebarCollapsed} />
          
          <div className="nav-label">{sidebarCollapsed ? "•" : "Keuangan"}</div>
          <NavItem icon={IconReceivables} label="Piutang Customer (AR)" active={activePage === 'ar'} onClick={() => setActivePage('ar')} collapsed={sidebarCollapsed} />
          <NavItem icon={IconPayables} label="Hutang & Uang Jalan" active={activePage === 'ap'} onClick={() => setActivePage('ap')} collapsed={sidebarCollapsed} />
          <NavItem icon={IconPettyCash} label="Buku Kas Kecil" active={activePage === 'petty'} onClick={() => setActivePage('petty')} collapsed={sidebarCollapsed} />
          
          <div className="nav-label">{sidebarCollapsed ? "•" : "Laporan"}</div>
          <NavItem icon={IconSales} label="Omset & Profit" active={activePage === 'sales'} onClick={() => setActivePage('sales')} collapsed={sidebarCollapsed} />
          <NavItem icon={IconProfitLoss} label="Analisa Laba Rugi" active={activePage === 'profit-loss'} onClick={() => setActivePage('profit-loss')} collapsed={sidebarCollapsed} badge="TAX" />
          <NavItem icon={IconPrint} label="Kerja Unit (Trip)" active={activePage === 'job'} onClick={() => setActivePage('job')} collapsed={sidebarCollapsed} />
          
          <div className="nav-label">{sidebarCollapsed ? "•" : "Konfigurasi"}</div>
          <NavItem icon={IconMaster} label="Basis Data Master" active={activePage === 'master'} onClick={() => setActivePage('master')} collapsed={sidebarCollapsed} />
          <NavItem icon={IconMaster} label="Pengaturan Sistem" active={activePage === 'settings'} onClick={() => setActivePage('settings')} collapsed={sidebarCollapsed} />
        </nav>
        
        <div 
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          style={{ 
            padding: '16px', 
            cursor: 'pointer', 
            textAlign: 'center', 
            color: 'var(--text2)', 
            fontSize: '11px', 
            fontWeight: 700,
            background: 'rgba(0,0,0,0.02)',
            borderTop: '1px solid rgba(0,0,0,0.05)'
          }}
        >
          {sidebarCollapsed ? "→" : "← TUTUP SIDEBAR"}
        </div>
      </div>

      <main className="main">
        <div className="topbar">
          <div className="topbar-left">
            <div className="topbar-title">{activePage.replace('-', ' ').replace('ar', 'Piutang (AR)').replace('ap', 'Hutang & Uang Jalan').replace('petty', 'Kas Kecil').replace('shipment list', 'Manifest').replace('dispatch', 'Armada').toUpperCase()}</div>
            <div className="topbar-crumb">ALB LOGISTICS • COMMAND CENTER EKSPEDISI</div>
          </div>

          <div className="search-bar">
            <IconSearch size={14} color="var(--text3)" />
            <input type="text" placeholder="Cari Surat Jalan, Driver, atau Invoice..." />
          </div>

          <div className="topbar-actions">
            <div className="v-divider"></div>

            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setActivePage('settings')}
                style={{
                  width: '36px', height: '36px', borderRadius: '10px',
                  border: '1px solid var(--border)', background: activePage === 'settings' ? 'var(--accent-dim)' : 'var(--surface-dim)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', transition: '0.2s', color: activePage === 'settings' ? 'var(--accent)' : 'var(--text2)',
                  fontSize: '16px'
                }}
                title="Pengaturan"
              >
                ⚙
              </button>
            </div>
            
            <div className="profile-dropdown-wrapper">
               <div className="user-profile">
                  <div className="user-info">
                     <div className="user-name">{user.name}</div>
                     <div className="user-role">{user.role} ▾</div>
                  </div>
               </div>
               <div className="account-dropdown">
                  <div className="drop-item logout-item" onClick={() => setShowLogoutConfirm(true)}>⏻ Logout / Keluar</div>
               </div>
            </div>
          </div>
        </div>

        <div className="content">
          {renderPage()}
        </div>
      </main>

      {showLogoutConfirm && (
        <div className="macos-modal-overlay">
           <div className="macos-modal-card" style={{ maxWidth: '420px' }}>
              <div className="modal-header-macos">
                 <h2>Konfirmasi Keluar</h2>
                 <button onClick={() => setShowLogoutConfirm(false)} className="close-circle">✕</button>
              </div>
              <div className="modal-body-macos" style={{ paddingBottom: '32px' }}>
                 <p style={{ fontSize: '13px', color: 'var(--text2)', lineHeight: 1.6, marginTop: 0 }}>
                    Apakah Anda yakin ingin mengakhiri sesi pengerjaan dan keluar dari Command Center ALB Logistics?
                 </p>
                 <div style={{ display: 'flex', gap: '12px', marginTop: '32px', justifyContent: 'flex-end' }}>
                    <button className="macos-btn-secondary" style={{ padding: '10px 24px' }} onClick={() => setShowLogoutConfirm(false)}>Batal</button>
                    <button className="macos-btn-primary" style={{ background: 'var(--rust)', color: '#fff', padding: '10px 32px' }} onClick={() => { setShowLogoutConfirm(false); setUser(null); }}>Ya, Keluar</button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}

export default App;
