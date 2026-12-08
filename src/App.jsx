import { useState, useEffect } from 'react'
import logoGkpi from './assets/Logo.png'
import DataUlangTahun from './pages/DataUlangTahun'
import TemplateAcara from './pages/TemplateAcara'
import TemplatePPT from './pages/TemplatePPT'
import RekapPemasukan from './pages/RekapPemasukan'
import './App.css'

const MENU_ITEMS = [
  {
    id: 'template-acara',
    number: '01',
    variant: 'glass-sapphire',
    title: 'Template Acara',
    subtitle: 'Penyusunan Tata Ibadah, Liturgi & Susunan Pelayanan',
    badge: 'Dokumen Liturgi',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
  {
    id: 'data-ulang-tahun',
    number: '02',
    variant: 'glass-azure',
    title: 'Data Ulang Tahun',
    subtitle: 'Database Hari Lahir & Pengingat Warta Jemaat',
    badge: 'Arsip Jemaat',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
        <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
      </svg>
    ),
  },
  {
    id: 'rekap-pemasukan',
    number: '03',
    variant: 'glass-cerulean',
    title: 'Rekap Pemasukan',
    subtitle: 'Pencatatan Persembahan, Ucapan Syukur & Kas Gereja',
    badge: 'Laporan Keuangan',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    id: 'template-ppt',
    number: '04',
    variant: 'glass-cyan',
    title: 'Template PPT',
    subtitle: 'Slide Multimedia Lirik Lagu & Teks Liturgi Ibadah',
    badge: 'Multimedia',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
]

const VALID_PAGES = ['home', ...MENU_ITEMS.map((item) => item.id)]
const STORAGE_KEY_PAGE = 'gkpi_active_page'
const STORAGE_KEY_SPLASH = 'gkpi_splash_shown'

function App() {
  // Ambil halaman terakhir dari sessionStorage agar tidak reset ke home saat reload
  const [activePage, setActivePage] = useState(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY_PAGE)
    return saved && VALID_PAGES.includes(saved) ? saved : 'home'
  })

  // Tampilkan splash screen hanya pada kunjungan pertama di sesi tab ini
  const [isLoading, setIsLoading] = useState(() => {
    return !sessionStorage.getItem(STORAGE_KEY_SPLASH)
  })
  const [isFadingOut, setIsFadingOut] = useState(false)

  // Simpan setiap perpindahan halaman ke sessionStorage
  const navigateTo = (pageId) => {
    setActivePage(pageId)
    sessionStorage.setItem(STORAGE_KEY_PAGE, pageId)
  }

  useEffect(() => {
    if (!isLoading) return

    const fadeTimer = setTimeout(() => setIsFadingOut(true), 1650)
    const removeTimer = setTimeout(() => {
      setIsLoading(false)
      sessionStorage.setItem(STORAGE_KEY_SPLASH, 'true')
    }, 2250)

    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(removeTimer)
    }
  }, [isLoading])

  return (
    <div className="app-root">
      {/* AMBIENT BACKGROUND LIGHTS */}
      <div className="ambient-backdrop" aria-hidden="true">
        <span className="ambient-blob blob-1"></span>
        <span className="ambient-blob blob-2"></span>
      </div>

      {/* SPLASH / LOADER SCREEN (GLASSMORPHISM ORGANIK TANPA PERSENTASE) */}
      {isLoading && (
        <div className={`loader-screen ${isFadingOut ? 'fade-out' : ''}`}>
          <div className="loader-aurora-top"></div>
          <div className="loader-aurora-bottom"></div>
          <div className="loader-aurora-center"></div>

          <div className="loader-glass-card">
            <span className="card-specular-rim" aria-hidden="true"></span>

            <div className="orbital-stage">
              <div className="orbit-halo"></div>
              <div className="orbit-ring orbit-outer"></div>
              <div className="orbit-ring orbit-middle"></div>
              <div className="orbit-glass-core">
                <img
                  src={logoGkpi}
                  alt="Logo GKPI Immanuel"
                  className="loader-logo"
                />
              </div>
            </div>

            <div className="loader-text-group">
              <span className="loader-org">Gereja Kristen Protestan Indonesia</span>
              <h1 className="loader-title">GKPI IMMANUEL</h1>
              <div className="loader-motto">
                <span className="motto-dot"></span>
                <span>Bersekutu • Bersaksi • Melayani</span>
                <span className="motto-dot"></span>
              </div>
            </div>

            {/* Shimmering Glass Light Bar */}
            <div className="glass-shimmer-track" aria-hidden="true">
              <div className="glass-shimmer-wave"></div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN APPLICATION */}
      <div className={`main-shell ${!isLoading ? 'entered' : ''}`}>
        {/* Frosted Glass Header */}
        <header className="top-navbar">
          <div className="navbar-inner">
            <button
              type="button"
              className="brand-button"
              onClick={() => navigateTo('home')}
            >
              <div className="logo-badge">
                <img src={logoGkpi} alt="Logo GKPI" className="header-logo" />
              </div>
              <div className="brand-info">
                <span className="brand-title">GKPI IMMANUEL</span>
                <span className="brand-sub">Administrasi Pelayanan Tata Ibadah</span>
              </div>
            </button>

            {activePage !== 'home' ? (
              <button
                type="button"
                className="back-glass-btn"
                onClick={() => navigateTo('home')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                <span>Kembali ke Home</span>
              </button>
            ) : (
              <div className="status-indicator">
                <span className="status-dot"></span>
                <span>Sistem Aktif</span>
              </div>
            )}
          </div>
        </header>

        {/* WORKSPACE AREA */}
        <main className="workspace">
          {activePage === 'home' && (
            <section className="home-portal">
              <div className="portal-header">
                <div className="portal-eyebrow">
                  <span className="eyebrow-line"></span>
                  <span>Dashboard Utama</span>
                </div>
                <h2 className="portal-heading">Administrasi Pelayan Tata Ibadah</h2>
                <p className="portal-desc">
                  Pilih modul operasional di bawah ini untuk mengelola kebutuhan ibadah, data jemaat, dan keuangan gereja.
                </p>
              </div>

              <div className="blue-glass-grid">
                {MENU_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`blue-glass-btn ${item.variant}`}
                    onClick={() => navigateTo(item.id)}
                  >
                    <span className="glass-sheen" aria-hidden="true"></span>
                    <span className="glass-glow-corner" aria-hidden="true"></span>
                    <span className="glass-grid-pattern" aria-hidden="true"></span>

                    <div className="btn-header-row">
                      <div className="glass-icon-wrapper">{item.icon}</div>
                      <div className="btn-meta">
                        <span className="glass-pill">{item.badge}</span>
                        <span className="glass-index">{item.number}</span>
                      </div>
                    </div>

                    <div className="btn-content">
                      <h3 className="btn-title">{item.title}</h3>
                      <p className="btn-subtitle">{item.subtitle}</p>
                    </div>

                    <div className="btn-footer">
                      <span className="btn-cta">Akses Modul</span>
                      <div className="btn-arrow-circle">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <line x1="5" y1="12" x2="19" y2="12" />
                          <polyline points="12 5 19 12 12 19" />
                        </svg>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {activePage === 'template-acara' && <TemplateAcara />}

          {activePage === 'data-ulang-tahun' && <DataUlangTahun />}

          {activePage === 'rekap-pemasukan' && <RekapPemasukan />}

          {activePage === 'template-ppt' && <TemplatePPT />}
        </main>
      </div>
    </div>
  )
}

export default App