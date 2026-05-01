import { useState, useEffect, useRef, MouseEvent, FormEvent, ChangeEvent, ReactNode } from 'react';
import { authApi } from '../services/api/auth';

/* ===== Modern SVG Icons ===== */
const IcoBox = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" fill="currentColor" fillOpacity="0.08" />
    <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
  </svg>
);

const IcoWallet = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="6" width="20" height="14" rx="2" fill="currentColor" fillOpacity="0.08" />
    <path d="M2 10h20" />
    <circle cx="16" cy="15" r="1.5" fill="currentColor" fillOpacity="0.3" />
    <path d="M22 6V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2" />
  </svg>
);

const IcoTruck = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 17h4V5H2v12h3" />
    <path d="M20 17h2v-3.34a1 1 0 0 0-.32-.74l-3.18-2.9a1 1 0 0 0-.66-.25H14v7.23" fill="currentColor" fillOpacity="0.08" />
    <circle cx="7.5" cy="17.5" r="2.5" fill="currentColor" fillOpacity="0.12" />
    <circle cx="17.5" cy="17.5" r="2.5" fill="currentColor" fillOpacity="0.12" />
  </svg>
);

const IcoChart = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 3v18h18" />
    <rect x="7" y="13" width="3" height="5" rx="0.5" fill="currentColor" fillOpacity="0.12" />
    <rect x="12" y="9" width="3" height="9" rx="0.5" fill="currentColor" fillOpacity="0.18" />
    <rect x="17" y="5" width="3" height="13" rx="0.5" fill="currentColor" fillOpacity="0.12" />
  </svg>
);

const Login = ({ onLogin }: { onLogin: (user: any) => void }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(new Date());
  const [ready, setReady] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    const t = setTimeout(() => setReady(true), 300);
    return () => { clearInterval(interval); clearTimeout(t); };
  }, []);

  const handleMouseMove = (e: MouseEvent) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    setMousePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (mode === 'login') {
        const user = await authApi.login(username, password);
        onLogin(user);
      } else {
        await authApi.register(username, password, name);
        alert('Pendaftaran berhasil! Akun Anda sedang menunggu verifikasi oleh Admin.');
        setMode('login');
        setPassword('');
      }
    } catch (err: any) {
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const hh = time.getHours().toString().padStart(2, '0');
  const mm = time.getMinutes().toString().padStart(2, '0');
  const ss = time.getSeconds().toString().padStart(2, '0');
  const formattedDate = time.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const features = [
    { icon: <IcoBox />, title: 'Sales Order', desc: 'Entry & tracking pengiriman' },
    { icon: <IcoWallet />, title: 'Keuangan', desc: 'AR, AP, Kas Kecil, Laba Rugi' },
    { icon: <IcoTruck />, title: 'Armada', desc: 'Penugasan & monitoring driver' },
    { icon: <IcoChart />, title: 'Laporan', desc: 'Penjualan, kerja & perpajakan' },
  ];

  return (
    <div style={{
      position: 'fixed', inset: 0, display: 'flex', background: '#0a0a0f',
      fontFamily: "'Inter', -apple-system, sans-serif", zIndex: 9999
    }}>

      {/* ==================== LEFT: HERO ==================== */}
      <div
        ref={heroRef}
        onMouseMove={handleMouseMove}
        style={{
          flex: 1.4, position: 'relative', overflow: 'hidden',
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        }}
      >
        {/* BG Image */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 0,
          backgroundImage: 'url(/login-hero.png)',
          backgroundSize: 'cover', backgroundPosition: 'center',
          animation: 'loginHeroBgZoom 25s ease-in-out infinite alternate',
        }} />

        {/* Dark overlay */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 1,
          background: 'linear-gradient(160deg, rgba(6,6,14,0.88) 0%, rgba(10,18,40,0.72) 40%, rgba(6,6,14,0.85) 100%)',
        }} />

        {/* Mouse glow */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none',
          background: `radial-gradient(800px circle at ${mousePos.x}% ${mousePos.y}%, rgba(0,113,227,0.08), transparent 50%)`,
          transition: 'background 0.3s ease',
        }} />

        {/* Top: Logo only */}
        <div style={{
          position: 'relative', zIndex: 10, padding: '40px 48px',
          display: 'flex', alignItems: 'center', gap: '14px',
          opacity: ready ? 1 : 0, transform: ready ? 'translateY(0)' : 'translateY(-10px)',
          transition: 'all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}>
          <img src="/alb.svg?v=2" alt="ALB" style={{ height: '32px', filter: 'invert(1) brightness(2)' }} />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 900, color: '#fff', letterSpacing: '-0.3px' }}>ALB LOGISTICS</div>
            <div style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.15em' }}>FLEET COMMAND CENTER</div>
          </div>
        </div>

        {/* Center: Clock + Headline */}
        <div style={{
          position: 'relative', zIndex: 10, padding: '0 48px', flex: 1,
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          opacity: ready ? 1 : 0, transform: ready ? 'translateY(0)' : 'translateY(20px)',
          transition: 'all 1s cubic-bezier(0.2, 0.8, 0.2, 1) 0.2s',
        }}>
          {/* Big Clock */}
          <div style={{ marginBottom: '36px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ fontSize: '72px', fontWeight: 900, color: 'rgba(255,255,255,0.85)', letterSpacing: '-3px', lineHeight: 1 }}>
                {hh}
              </span>
              <span style={{
                fontSize: '72px', fontWeight: 900, color: 'rgba(255,255,255,0.15)', letterSpacing: '-3px', lineHeight: 1,
                animation: 'loginBlink 1s step-end infinite',
              }}>:</span>
              <span style={{ fontSize: '72px', fontWeight: 900, color: 'rgba(255,255,255,0.85)', letterSpacing: '-3px', lineHeight: 1 }}>
                {mm}
              </span>
              <span style={{ fontSize: '28px', fontWeight: 700, color: 'rgba(255,255,255,0.2)', marginLeft: '6px', alignSelf: 'flex-end', marginBottom: '8px' }}>
                {ss}
              </span>
            </div>
            <div style={{
              fontSize: '15px', fontWeight: 600, color: 'rgba(255,255,255,0.4)',
              marginTop: '10px', textTransform: 'capitalize',
            }}>
              {formattedDate}
            </div>
          </div>

          <div style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.2)', letterSpacing: '5px', marginBottom: '14px' }}>
            PT. ARMADA LINTAS BUANA
          </div>
          <h1 style={{
            fontSize: '44px', fontWeight: 900, color: '#fff',
            letterSpacing: '-2px', lineHeight: 1.1, marginBottom: '16px', maxWidth: '420px',
          }}>
            Sistem<br />Manajemen<br />
            <span style={{ color: 'rgba(255,255,255,0.3)', fontWeight: 300 }}>Logistik.</span>
          </h1>
          <p style={{
            fontSize: '13px', color: 'rgba(255,255,255,0.3)', lineHeight: 1.7, maxWidth: '340px', fontWeight: 500,
          }}>
            Kelola operasional bisnis ekspedisi Anda secara real-time dalam satu platform.
          </p>

          {/* Features 2x2 */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '36px', maxWidth: '400px',
            opacity: ready ? 1 : 0, transform: ready ? 'translateY(0)' : 'translateY(16px)',
            transition: 'all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) 0.5s',
          }}>
            {features.map((f, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '12px', padding: '10px 14px',
              }}>
                <div style={{ color: 'rgba(255,255,255,0.45)', flexShrink: 0 }}>{f.icon}</div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: 'rgba(255,255,255,0.7)' }}>{f.title}</div>
                  <div style={{ fontSize: '9px', fontWeight: 600, color: 'rgba(255,255,255,0.25)' }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Diagonal divider */}
        <svg
          viewBox="0 0 120 1000"
          preserveAspectRatio="none"
          style={{
            position: 'absolute', right: '-1px', top: 0,
            width: '120px', height: '100%', zIndex: 20,
          }}
        >
          <polygon points="120,0 120,1000 0,1000" fill="#ffffff" />
        </svg>
      </div>

      {/* ==================== RIGHT: FORM ==================== */}
      <div style={{
        width: '460px', flexShrink: 0, background: '#fff',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '48px', position: 'relative', zIndex: 25,
        opacity: ready ? 1 : 0, transform: ready ? 'translateX(0)' : 'translateX(20px)',
        transition: 'all 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) 0.15s',
      }}>
        <div style={{ width: '100%', maxWidth: '340px' }}>

          <h2 style={{ fontSize: '26px', fontWeight: 900, letterSpacing: '-0.8px', color: '#1d1d1f', marginBottom: '6px' }}>
            {mode === 'login' ? 'Masuk ke Akun' : 'Buat Akun Baru'}
          </h2>
          <p style={{ fontSize: '13px', color: '#86868b', lineHeight: 1.5, marginBottom: '28px' }}>
            {mode === 'login' ? 'Masukkan kredensial untuk mengakses sistem.' : 'Daftarkan akun baru untuk mulai menggunakan sistem.'}
          </p>

          {/* Tabs */}
          <div style={{
            display: 'flex', background: '#f8f9fa', borderRadius: '12px', padding: '3px', marginBottom: '24px',
          }}>
            {(['login', 'register'] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }} style={{
                flex: 1, textAlign: 'center', padding: '9px', fontSize: '12px', fontWeight: 700,
                color: mode === m ? '#1d1d1f' : '#86868b', border: 'none', borderRadius: '9px',
                cursor: 'pointer', transition: '0.25s', fontFamily: 'inherit',
                background: mode === m ? '#fff' : 'transparent',
                boxShadow: mode === m ? '0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04)' : 'none',
              }}>
                {m === 'login' ? 'Masuk' : 'Daftar'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {error && (
              <div style={{
                background: 'rgba(255,59,48,0.06)', color: '#ff3b30', fontSize: '11px', fontWeight: 700,
                padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(255,59,48,0.12)', textAlign: 'center',
              }}>{error}</div>
            )}

            {mode === 'register' && (
              <InputField
                icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
                type="text" placeholder="Nama Lengkap" value={name} onChange={e => setName(e.target.value)} required
              />
            )}

            <InputField
              icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>}
              type="text" placeholder="ID Pengguna / Username" value={username} onChange={e => setUsername(e.target.value)} required
            />

            <InputField
              icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
              type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required
            />

            {mode === 'login' && (
              <div style={{ textAlign: 'right', marginTop: '-6px' }}>
                <span style={{ fontSize: '11px', color: '#86868b', cursor: 'pointer', fontWeight: 600 }}>Lupa kata sandi?</span>
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              background: loading ? '#86868b' : 'linear-gradient(135deg, #0071e3, #005bb5)',
              color: '#fff', border: 'none', padding: '14px 20px', borderRadius: '12px',
              fontSize: '14px', fontWeight: 800, cursor: loading ? 'default' : 'pointer',
              transition: '0.3s', display: 'flex', alignItems: 'center', justifyContent: 'center',
              gap: '10px', height: '48px', fontFamily: 'inherit', letterSpacing: '-0.2px',
              marginTop: '4px', pointerEvents: loading ? 'none' : undefined,
            }}>
              {loading ? (
                <div style={{
                  width: '18px', height: '18px', border: '2.5px solid rgba(255,255,255,0.25)',
                  borderTopColor: '#fff', borderRadius: '50%', animation: 'loginSpin 0.7s linear infinite',
                }} />
              ) : (
                <>
                  <span>{mode === 'login' ? 'Masuk Sekarang' : 'Daftar Akun'}</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </>
              )}
            </button>
          </form>

          <div style={{
            marginTop: '40px', textAlign: 'center',
            fontSize: '10px', fontWeight: 600, color: '#86868b', opacity: 0.7,
          }}>
            <span>© {new Date().getFullYear()} PT. Armada Lintas Buana</span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes loginHeroBgZoom { from { transform: scale(1); } to { transform: scale(1.06); } }
        @keyframes loginBlink { 50% { opacity: 0; } }
        @keyframes loginSpin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

/* ===== Input Field ===== */
const InputField = ({ icon, type, placeholder, value, onChange, required }: {
  icon: ReactNode; type: string; placeholder: string;
  value: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void; required?: boolean;
}) => (
  <div style={{
    display: 'flex', alignItems: 'center', border: '1px solid rgba(0,0,0,0.06)',
    borderRadius: '12px', background: '#f8f9fa', transition: '0.2s', overflow: 'hidden',
  }}
    onFocus={e => {
      e.currentTarget.style.borderColor = '#0071e3';
      e.currentTarget.style.background = '#fff';
      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(0,113,227,0.12)';
    }}
    onBlur={e => {
      e.currentTarget.style.borderColor = 'rgba(0,0,0,0.06)';
      e.currentTarget.style.background = '#f8f9fa';
      e.currentTarget.style.boxShadow = 'none';
    }}
  >
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      width: '44px', flexShrink: 0, color: '#86868b',
    }}>{icon}</div>
    <input
      type={type} placeholder={placeholder} value={value} onChange={onChange} required={required}
      style={{
        flex: 1, border: 'none', background: 'transparent', outline: 'none',
        padding: '14px 14px 14px 0', fontSize: '13px', fontWeight: 600,
        fontFamily: "'Inter', -apple-system, sans-serif", color: '#1d1d1f',
      }}
    />
  </div>
);

export default Login;
