import { useState } from 'react'
import pptBiasa from '../TemplatePPT/Biasa.pptx?url'
import pptPutih from '../TemplatePPT/Putih.pptx?url'
import pptHitam from '../TemplatePPT/Hitam.pptx?url'
import pptNatal from '../TemplatePPT/Natal.pptx?url'
import pptTahunBaru from '../TemplatePPT/Tahun.pptx?url'
import pptMalam from '../TemplatePPT/Malam.pptx?url'
import '../styles/TemplatePPT.css'  
const TEMPLATE_PPT_LIST = [
  {
    id: 'biasa',
    number: '01',
    title: 'Minggu Biasa',
    fileName: 'Biasa.pptx',
    tag: 'Liturgi Umum',
    theme: 'theme-blue',
    fileUrl: pptBiasa,
  },
  {
    id: 'putih',
    number: '02',
    title: 'Hari Putih',
    fileName: 'Putih.pptx',
    tag: 'Perayaan Gerejawi',
    theme: 'theme-pearl',
    fileUrl: pptPutih,
  },
  {
    id: 'hitam',
    number: '03',
    title: 'Malam Tahun Baru',
    fileName: 'Hitam.pptx',
    tag: 'Penghiburan & Kedukaan',
    theme: 'theme-slate',
    fileUrl: pptHitam,
  },
  {
    id: 'Malam Natal',
    number: '06',
    title: 'Malam Natal',
    fileName: 'Hitam.pptx',
    tag: 'Malam Natal Design',
    theme: 'theme-slate',
    fileUrl: pptMalam,
  },
  {
    id: 'natal',
    number: '04',
    title: 'Hari Natal',
    fileName: 'Natal.pptx',
    tag: 'Kelahiran Kristus',
    theme: 'theme-crimson',
    fileUrl: pptNatal,
  },
  {
    id: 'tahun_baru',
    number: '05',
    title: 'Tahun Baru',
    fileName: 'Tahun.pptx',
    tag: 'Tahun Baru',
    theme: 'theme-emerald',
    fileUrl: pptTahunBaru,
  },
  // Jika sudah ada file ke-5 di folder src/TemplatePPT/, tinggal import di atas & aktifkan item ini:
  // {
  //   id: 'khusus',
  //   number: '05',
  //   title: 'Ibadah Khusus',
  //   fileName: 'Khusus.pptx',
  //   tag: 'Acara Khusus',
  //   theme: 'theme-emerald',
  //   fileUrl: pptKhusus,
  // },
]

export default function TemplatePPT() {
  const [downloadingId, setDownloadingId] = useState(null)

  const handleDownloadTrigger = (id) => {
    setDownloadingId(id)
    setTimeout(() => {
      setDownloadingId(null)
    }, 1200)
  }

  return (
    <div className="ppt-page">
      {/* HEADER RINGKAS */}
      <div className="ppt-topbar">
        <div>
          <span className="ppt-eyebrow">Multimedia Ibadah</span>
          <h1 className="ppt-title">Template PPT</h1>
        </div>
        <span className="ppt-badge-count">{TEMPLATE_PPT_LIST.length} Template</span>
      </div>

      {/* GRID GLASS CARDS */}
      <div className="ppt-grid">
        {TEMPLATE_PPT_LIST.map((item) => {
          const isDownloading = downloadingId === item.id
          return (
            <div key={item.id} className={`ppt-glass-card ${item.theme}`}>
              <span className="ppt-sheen" aria-hidden="true" />
              <span className="ppt-orb" aria-hidden="true" />

              <div className="ppt-card-top">
                <div className="ppt-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                  <span>PPTX</span>
                </div>

                <span className="ppt-num">{item.number}</span>
              </div>

              <div className="ppt-card-body">
                <span className="ppt-tag">{item.tag}</span>
                <h2>{item.title}</h2>
                <span className="ppt-filename">{item.fileName}</span>
              </div>

              <div className="ppt-card-foot">
                <a
                  href={item.fileUrl}
                  download={item.fileName}
                  className={`ppt-dl-btn ${isDownloading ? 'is-done' : ''}`}
                  onClick={() => handleDownloadTrigger(item.id)}
                >
                  {isDownloading ? (
                    <>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>Terunduh</span>
                    </>
                  ) : (
                    <>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      <span>Unduh Slide</span>
                    </>
                  )}
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}