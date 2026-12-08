import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
// Import file .docx secara langsung agar terbaca oleh Vite/Webpack saat di-build
import templateDocxUrl from '../Template/TataAcara1.docx?url'
import '../styles/TemplateAcara.css'

const DAFTAR_PENYIMPAN = [
  'Erika Tampubolon',
  'Wiki Sibagariang',
  'Jona Hutabarat',
]

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]

const NAMA_HARI = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
]

// Otomatis menghitung tanggal hari Minggu terdekat
const getUpcomingSundayISO = () => {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek

  const targetSunday = new Date(today)
  targetSunday.setDate(today.getDate() + daysUntilSunday)

  const year = targetSunday.getFullYear()
  const month = String(targetSunday.getMonth() + 1).padStart(2, '0')
  const day = String(targetSunday.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatTanggalLengkap = (dateStr) => {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  const dateObj = new Date(y, m - 1, d)
  return `${NAMA_HARI[dateObj.getDay()]}, ${d} ${NAMA_BULAN[m - 1]} ${y}`
}

export default function TemplateAcara() {
  const [arsipList, setArsipList] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  // State Modal (Tambah & Edit)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)

  const [namaPenyimpan, setNamaPenyimpan] = useState(DAFTAR_PENYIMPAN[0])
  const [tanggalIbadah, setTanggalIbadah] = useState(getUpcomingSundayISO())
  const [judulAcara, setJudulAcara] = useState('Tata Acara Ibadah & Ulang Tahun')
  const [selectedFile, setSelectedFile] = useState(null)
  const [isUploading, setIsUploading] = useState(false)

  useEffect(() => {
    fetchArsip()
  }, [])

  const fetchArsip = async () => {
    setIsLoading(true)
    const { data, error } = await supabase
      .from('arsip_tata_acara')
      .select('*')
      .order('tanggal_ibadah', { ascending: false })

    if (!error && data) {
      setArsipList(data)
    }
    setIsLoading(false)
  }

  // Buka Modal untuk Tambah Karya Baru
  const openModalSimpan = () => {
    setEditingItem(null)
    setTanggalIbadah(getUpcomingSundayISO())
    setNamaPenyimpan(DAFTAR_PENYIMPAN[0])
    setJudulAcara('Tata Acara Ibadah & Ulang Tahun')
    setSelectedFile(null)
    setIsModalOpen(true)
  }

  // Buka Modal untuk Edit Karya yang Sudah Ada
  const openModalEdit = (item) => {
    setEditingItem(item)
    setNamaPenyimpan(item.nama_penyimpan)
    setTanggalIbadah(item.tanggal_ibadah)
    setJudulAcara(item.judul_acara)
    setSelectedFile(null) // Opsional: isi jika ingin mengganti file .docx
    setIsModalOpen(true)
  }

  const closeModal = () => {
    if (isUploading) return
    setIsModalOpen(false)
    setEditingItem(null)
    setSelectedFile(null)
  }

  // Unduh file secara paksa sebagai Blob agar langsung terunduh bersih & siap edit di Word
  const handleDownloadDirect = async (url, filename) => {
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error('Gagal mengambil file')
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = blobUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)
    } catch (err) {
      // Fallback jika CORS memblokir fetch
      window.open(url, '_blank')
    }
  }

  const handleSimpanAtauEditKarya = async (e) => {
    e.preventDefault()
    if (!namaPenyimpan || !tanggalIbadah || isUploading) return
    if (!editingItem && !selectedFile) return

    setIsUploading(true)
    try {
      let finalFileUrl = editingItem?.file_url || ''
      let finalFileName = editingItem?.nama_file || ''

      // Jika ada file baru yang diunggah (baik mode Tambah atau mode Edit ganti file)
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop()
        const cleanAuthor = namaPenyimpan.replace(/\s+/g, '_')
        const uniqueFileName = `${tanggalIbadah}_${cleanAuthor}_${Date.now()}.${fileExt}`

        const { error: uploadError } = await supabase.storage
          .from('arsip-tata-acara')
          .upload(uniqueFileName, selectedFile, {
            cacheControl: '3600',
            upsert: false,
            contentType:
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          })

        if (uploadError) throw uploadError

        const { data: publicUrlData } = supabase.storage
          .from('arsip-tata-acara')
          .getPublicUrl(uniqueFileName)

        finalFileUrl = publicUrlData.publicUrl
        finalFileName = selectedFile.name
      }

      if (editingItem) {
        // UPDATE DATA YANG ADA
        const { data: updatedRow, error: updateError } = await supabase
          .from('arsip_tata_acara')
          .update({
            nama_penyimpan: namaPenyimpan,
            tanggal_ibadah: tanggalIbadah,
            judul_acara: judulAcara.trim() || 'Tata Acara Ibadah',
            nama_file: finalFileName,
            file_url: finalFileUrl,
          })
          .eq('id', editingItem.id)
          .select()
          .single()

        if (updateError) throw updateError

        setArsipList((prev) =>
          prev.map((item) => (item.id === updatedRow.id ? updatedRow : item))
        )
      } else {
        // INSERT DATA BARU
        const { data: insertedRow, error: dbError } = await supabase
          .from('arsip_tata_acara')
          .insert([
            {
              nama_penyimpan: namaPenyimpan,
              tanggal_ibadah: tanggalIbadah,
              judul_acara: judulAcara.trim() || 'Tata Acara Ibadah',
              nama_file: finalFileName,
              file_url: finalFileUrl,
            },
          ])
          .select()
          .single()

        if (dbError) throw dbError

        setArsipList((prev) => [insertedRow, ...prev])
      }

      closeModal()
    } catch (err) {
      alert('Gagal menyimpan: ' + err.message)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="tpl-page">
      {/* HEADER */}
      <div className="tpl-topbar">
        <div>
          <span className="tpl-eyebrow">Dokumen Liturgi</span>
          <h1 className="tpl-title">Template Tata Acara</h1>
        </div>

        <button type="button" className="tpl-btn-primary" onClick={openModalSimpan}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span>Simpan Karya</span>
        </button>
      </div>

      {/* GLASSMORPHISM HERO CARD: TEMPLATE DOCX */}
      <div className="tpl-glass-hero">
        <span className="tpl-glass-sheen" aria-hidden="true" />
        <span className="tpl-glass-orb" aria-hidden="true" />

        <div className="tpl-hero-left">
          <div className="tpl-glass-doc-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span>DOCX</span>
          </div>

          <div className="tpl-hero-meta">
            <div className="tpl-chips">
              <span className="glass-chip">Tata Ibadah</span>
              <span className="glass-chip chip-accent">+ Ulang Tahun</span>
            </div>
            <h2>TemplateAcara.docx</h2>
          </div>
        </div>

        {/* Tombol Unduh Template Asli dari folder ./Template/TataAcara1.docx */}
        <a
          href={templateDocxUrl}
          download="TataAcara1.docx"
          className="tpl-glass-dl-btn"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Unduh Template</span>
        </a>
      </div>

      {/* GLASS ARSIP SECTION */}
      <div className="tpl-glass-panel">
        <div className="tpl-archive-head">
          <h3>Arsip Tersimpan</h3>
          <span className="tpl-count-pill">
            {isLoading ? '...' : `${arsipList.length} File`}
          </span>
        </div>

        {arsipList.length === 0 ? (
          <div className="tpl-empty">
            {isLoading ? 'Memuat data...' : 'Belum ada karya tersimpan'}
          </div>
        ) : (
          <>
            {/* TAMPILAN DESKTOP & TABLET */}
            <div className="tpl-desktop-table">
              <table className="tpl-table">
                <thead>
                  <tr>
                    <th className="w-no">No</th>
                    <th>Jadwal Ibadah</th>
                    <th>Dokumen</th>
                    <th>Penyimpan</th>
                    <th className="w-act">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {arsipList.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="w-no">{idx + 1}</td>
                      <td>
                        <span className="date-pill">
                          {formatTanggalLengkap(item.tanggal_ibadah)}
                        </span>
                      </td>
                      <td>
                        <div className="doc-title">{item.judul_acara}</div>
                        <div className="doc-sub">{item.nama_file}</div>
                      </td>
                      <td>
                        <div className="user-pill">
                          <span className="user-dot">{item.nama_penyimpan.charAt(0)}</span>
                          <span>{item.nama_penyimpan}</span>
                        </div>
                      </td>
                      <td className="w-act">
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => openModalEdit(item)}
                            className="btn-icon-dl"
                            title="Edit / Ganti Dokumen"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownloadDirect(item.file_url, item.nama_file)}
                            className="btn-icon-dl"
                            title="Unduh Dokumen (.docx)"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="7 10 12 15 17 10" />
                              <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* TAMPILAN MOBILE CARD LIST */}
            <div className="tpl-mobile-cards">
              {arsipList.map((item) => (
                <div key={item.id} className="tpl-m-card">
                  <div className="tpl-m-top">
                    <span className="date-pill">
                      {formatTanggalLengkap(item.tanggal_ibadah)}
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => openModalEdit(item)}
                        className="btn-icon-dl"
                        aria-label="Edit"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadDirect(item.file_url, item.nama_file)}
                        className="btn-icon-dl"
                        aria-label="Unduh"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="doc-title">{item.judul_acara}</div>
                  <div className="doc-sub">{item.nama_file}</div>

                  <div className="tpl-m-footer">
                    <div className="user-pill">
                      <span className="user-dot">{item.nama_penyimpan.charAt(0)}</span>
                      <span>{item.nama_penyimpan}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* GLASS MODAL SIMPAN / EDIT KARYA */}
      {isModalOpen && (
        <div className="tpl-overlay" onClick={closeModal}>
          <div className="tpl-glass-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tpl-modal-top">
              <h3>{editingItem ? 'Edit Karya Tersimpan' : 'Simpan Karya'}</h3>
              <button type="button" className="tpl-x" onClick={closeModal} aria-label="Tutup">
                ×
              </button>
            </div>

            <form onSubmit={handleSimpanAtauEditKarya} className="tpl-form">
              <div className="tpl-group">
                <label>Penyimpan</label>
                <div className="tpl-author-pills">
                  {DAFTAR_PENYIMPAN.map((nama) => (
                    <button
                      key={nama}
                      type="button"
                      className={`author-pill ${namaPenyimpan === nama ? 'active' : ''}`}
                      onClick={() => setNamaPenyimpan(nama)}
                    >
                      {nama}
                    </button>
                  ))}
                </div>
              </div>

              <div className="tpl-group">
                <div className="label-row">
                  <label htmlFor="tgl-ibadah">Tanggal Ibadah</label>
                  {!editingItem && <span className="auto-tag">Minggu Terdekat</span>}
                </div>
                <input
                  id="tgl-ibadah"
                  type="date"
                  required
                  className="tpl-input"
                  value={tanggalIbadah}
                  onChange={(e) => setTanggalIbadah(e.target.value)}
                />
                {tanggalIbadah && (
                  <div className="date-readout">
                    {formatTanggalLengkap(tanggalIbadah)}
                  </div>
                )}
              </div>

              <div className="tpl-group">
                <label htmlFor="jdl-acara">Keterangan</label>
                <input
                  id="jdl-acara"
                  type="text"
                  required
                  className="tpl-input"
                  value={judulAcara}
                  onChange={(e) => setJudulAcara(e.target.value)}
                />
              </div>

              <div className="tpl-group">
                <label>
                  {editingItem
                    ? 'Ganti File Word (.docx) — Opsional'
                    : 'File Word (.docx)'}
                </label>
                <label className={`tpl-dropzone ${selectedFile ? 'selected' : ''}`}>
                  <input
                    type="file"
                    accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    required={!editingItem}
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <span className="drop-text">
                    {selectedFile
                      ? selectedFile.name
                      : editingItem
                      ? `File saat ini: ${editingItem.nama_file} (Klik untuk ganti)`
                      : 'Pilih file .docx'}
                  </span>
                </label>
              </div>

              <div className="tpl-actions">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={closeModal}
                  disabled={isUploading}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-solid"
                  disabled={isUploading || (!editingItem && !selectedFile)}
                >
                  {isUploading
                    ? 'Menyimpan...'
                    : editingItem
                    ? 'Simpan Perubahan'
                    : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}