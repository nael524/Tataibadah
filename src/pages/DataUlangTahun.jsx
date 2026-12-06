import { useState, useMemo, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import '../styles/DataUlangTahun.css'

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]

// Data manual/statis bawaan
const getInitialData = () => {
  const today = new Date()
  const m = String(today.getMonth() + 1).padStart(2, '0')
  const dToday = String(today.getDate()).padStart(2, '0')

  const next3Days = new Date(today)
  next3Days.setDate(today.getDate() + 3)
  const mNext = String(next3Days.getMonth() + 1).padStart(2, '0')
  const dNext = String(next3Days.getDate()).padStart(2, '0')

  return [
    { id: 'static-1', nama: 'St. Parlindungan Sihombing', tanggalLahir: `1974-${m}-${dToday}`, isStatic: true },
    { id: 'static-2', nama: 'Ruth Damayanti Simanjuntak', tanggalLahir: `1996-${mNext}-${dNext}`, isStatic: true },
    { id: 'static-3', nama: 'Tiurmaida br. Hutabarat', tanggalLahir: `1981-${m}-18`, isStatic: true },
    { id: 'static-4', nama: 'Jonathan Kristian Tobing', tanggalLahir: '2014-03-14', isStatic: true },
    { id: 'static-5', nama: 'Pdt. Hotman Marpaung, S.Th', tanggalLahir: '1979-05-22', isStatic: true },
    { id: 'static-6', nama: 'Ester Novita Siregar', tanggalLahir: '1999-08-09', isStatic: true },
    { id: 'static-7', nama: 'Mangapul Manullang', tanggalLahir: '1968-11-27', isStatic: true },
    { id: 'static-8', nama: 'Grace Natalia Panggabean', tanggalLahir: '2003-01-19', isStatic: true },
    { id: 'static-9', nama: 'Rosmawati br. Tampubolon', tanggalLahir: '1977-07-04', isStatic: true },
    { id: 'static-10', nama: 'Samuel Andreas Situmorang', tanggalLahir: '1991-09-30', isStatic: true },
  ]
}

const getBirthdayInfo = (dateStr) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [yearStr, monthStr, dayStr] = dateStr.split('-')
  const birthYear = parseInt(yearStr, 10)
  const birthMonth = parseInt(monthStr, 10) - 1
  const birthDay = parseInt(dayStr, 10)

  let nextBday = new Date(today.getFullYear(), birthMonth, birthDay)
  nextBday.setHours(0, 0, 0, 0)

  if (nextBday < today) {
    nextBday.setFullYear(today.getFullYear() + 1)
  }

  const daysUntil = Math.round((nextBday - today) / (1000 * 60 * 60 * 24))

  return {
    birthYear,
    birthMonth,
    birthDay,
    daysUntil,
    isThisWeek: daysUntil >= 0 && daysUntil <= 7,
    isThisMonth: birthMonth === today.getMonth(),
  }
}

const formatTanggalIndo = (dateStr) => {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  const bulan = NAMA_BULAN[parseInt(m, 10) - 1] || ''
  return `${parseInt(d, 10)} ${bulan} ${y}`
}

export default function DataUlangTahun() {
  const [dbList, setDbList] = useState([])
  const [staticOverrides, setStaticOverrides] = useState({})

  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [periodMode, setPeriodMode] = useState('all')
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth()))
  const [selectedYear, setSelectedYear] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('upcoming')

  // State Modal (dipakai untuk Tambah maupun Edit)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [namaInput, setNamaInput] = useState('')
  const [tanggalInput, setTanggalInput] = useState('')

  // Ambil data dari Supabase saat halaman dimuat
  useEffect(() => {
    const fetchUlangTahun = async () => {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('ulang_tahun')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Gagal mengambil data dari Supabase:', error.message)
      } else if (data) {
        const formatted = data.map((row) => ({
          id: row.id,
          nama: row.nama,
          tanggalLahir: row.tanggal_lahir,
          isStatic: false,
        }))
        setDbList(formatted)
      }
      setIsLoading(false)
    }

    fetchUlangTahun()
  }, [])

  // Gabungkan data Supabase + data manual bawaan
  const dataList = useMemo(() => {
    const staticData = getInitialData().map((item) =>
      staticOverrides[item.id] ? { ...item, ...staticOverrides[item.id] } : item
    )
    return [...dbList, ...staticData]
  }, [dbList, staticOverrides])

  const availableYears = useMemo(() => {
    const years = new Set(dataList.map((item) => item.tanggalLahir.split('-')[0]))
    return Array.from(years).sort((a, b) => b - a)
  }, [dataList])

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const enriched = dataList.map((item) => ({
      ...item,
      info: getBirthdayInfo(item.tanggalLahir),
    }))

    const filtered = enriched.filter((item) => {
      if (q && !item.nama.toLowerCase().includes(q)) return false
      if (periodMode === 'week') return item.info.isThisWeek
      if (periodMode === 'month') return item.info.isThisMonth
      if (periodMode === 'custom-month') {
        return item.info.birthMonth === parseInt(selectedMonth, 10)
      }
      if (periodMode === 'custom-year' && selectedYear !== 'all') {
        return String(item.info.birthYear) === selectedYear
      }
      return true
    })

    return filtered.sort((a, b) => {
      if (sortBy === 'name-asc') return a.nama.localeCompare(b.nama, 'id')
      if (sortBy === 'name-desc') return b.nama.localeCompare(a.nama, 'id')
      if (sortBy === 'date-asc') {
        if (a.info.birthMonth !== b.info.birthMonth) {
          return a.info.birthMonth - b.info.birthMonth
        }
        return a.info.birthDay - b.info.birthDay
      }
      return a.info.daysUntil - b.info.daysUntil
    })
  }, [dataList, searchQuery, periodMode, selectedMonth, selectedYear, sortBy])

  // Buka Modal Tambah
  const openAddModal = () => {
    setEditingItem(null)
    setNamaInput('')
    setTanggalInput('')
    setIsModalOpen(true)
  }

  // Buka Modal Edit
  const openEditModal = (item) => {
    setEditingItem(item)
    setNamaInput(item.nama)
    setTanggalInput(item.tanggalLahir)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    if (isSubmitting) return
    setIsModalOpen(false)
    setEditingItem(null)
    setNamaInput('')
    setTanggalInput('')
  }

  // Simpan Tambah atau Edit
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!namaInput.trim() || !tanggalInput || isSubmitting) return

    setIsSubmitting(true)

    if (editingItem) {
      // MODE EDIT
      if (editingItem.isStatic) {
        setStaticOverrides((prev) => ({
          ...prev,
          [editingItem.id]: {
            nama: namaInput.trim(),
            tanggalLahir: tanggalInput,
          },
        }))
        setIsSubmitting(false)
        closeModal()
      } else {
        const { data, error } = await supabase
          .from('ulang_tahun')
          .update({
            nama: namaInput.trim(),
            tanggal_lahir: tanggalInput,
          })
          .eq('id', editingItem.id)
          .select()
          .single()

        if (error) {
          alert('Gagal memperbarui data: ' + error.message)
        } else if (data) {
          setDbList((prev) =>
            prev.map((row) =>
              row.id === editingItem.id
                ? { ...row, nama: data.nama, tanggalLahir: data.tanggal_lahir }
                : row
            )
          )
          closeModal()
        }
        setIsSubmitting(false)
      }
    } else {
      // MODE TAMBAH BARU KE SUPABASE
      const { data, error } = await supabase
        .from('ulang_tahun')
        .insert([
          {
            nama: namaInput.trim(),
            tanggal_lahir: tanggalInput,
          },
        ])
        .select()
        .single()

      if (error) {
        alert('Gagal menyimpan data: ' + error.message)
      } else if (data) {
        setDbList((prev) => [
          {
            id: data.id,
            nama: data.nama,
            tanggalLahir: data.tanggal_lahir,
            isStatic: false,
          },
          ...prev,
        ])
        closeModal()
      }
      setIsSubmitting(false)
    }
  }

  const exportToCSV = () => {
    const headers = ['No', 'Nama', 'Tanggal Lahir']
    const rows = filteredAndSorted.map((item, idx) =>
      [
        idx + 1,
        `"${item.nama.replace(/"/g, '""')}"`,
        `"${formatTanggalIndo(item.tanggalLahir)}"`,
      ].join(',')
    )

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `Data_Ulang_Tahun_GKPI_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const exportToExcel = () => {
    const rowsHtml = filteredAndSorted
      .map(
        (item, idx) => `
        <tr>
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${item.nama}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${formatTanggalIndo(item.tanggalLahir)}</td>
        </tr>
      `
      )
      .join('')

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8" /></head>
      <body>
        <h3>DATA ULANG TAHUN JEMAAT - GKPI IMMANUEL</h3>
        <table style="border-collapse:collapse;font-family:Calibri,sans-serif;font-size:11pt;">
          <thead>
            <tr style="background-color:#0C44D3;color:#ffffff;font-weight:bold;">
              <th style="border:1px solid #0C44D3;padding:8px;width:50px;">No</th>
              <th style="border:1px solid #0C44D3;padding:8px;width:280px;">Nama</th>
              <th style="border:1px solid #0C44D3;padding:8px;width:180px;">Tanggal Lahir</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
      </html>
    `

    const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `Data_Ulang_Tahun_GKPI_${new Date().toISOString().slice(0, 10)}.xls`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="ultah-page">
      {/* HEADER BAR - SEJAJAR & PRESISI */}
      <div className="ultah-header-bar">
        <div className="ultah-title-block">
          <span className="ultah-eyebrow">Arsip Jemaat</span>
          <h1 className="ultah-heading">Data Ulang Tahun</h1>
        </div>

        <div className="ultah-actions">
          <button type="button" className="btn-act btn-csv" onClick={exportToCSV} title="Unduh CSV">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>CSV</span>
          </button>

          <button type="button" className="btn-act btn-xls" onClick={exportToExcel} title="Unduh Excel">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="21" x2="9" y2="9" />
            </svg>
            <span>Excel</span>
          </button>

          <button type="button" className="btn-act btn-add" onClick={openAddModal}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Tambah</span>
          </button>
        </div>
      </div>

      {/* FILTER & SORT PANEL */}
      <div className="filter-box">
        <div className="filter-top-row">
          <div className="filter-pills-scroll">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'week', label: 'Minggu Ini' },
              { id: 'month', label: 'Bulan Ini' },
              { id: 'custom-month', label: 'Per Bulan' },
              { id: 'custom-year', label: 'Per Tahun' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill-btn ${periodMode === tab.id ? 'active' : ''}`}
                onClick={() => setPeriodMode(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {periodMode === 'custom-month' && (
            <select
              className="clean-select active-select period-dropdown"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              {NAMA_BULAN.map((b, i) => (
                <option key={b} value={String(i)}>
                  {b}
                </option>
              ))}
            </select>
          )}

          {periodMode === 'custom-year' && (
            <select
              className="clean-select active-select period-dropdown"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              <option value="all">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="search-sort-bar">
          <div className="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Cari nama jemaat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="clean-select sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="upcoming">Terdekat</option>
            <option value="name-asc">Nama A–Z</option>
            <option value="name-desc">Nama Z–A</option>
            <option value="date-asc">Jan–Des</option>
          </select>
        </div>
      </div>

      {/* TABEL DATA: NO, NAMA, TANGGAL LAHIR, EDIT */}
      <div className="table-card">
        <div className="table-info-strip">
          <span>
            {isLoading ? (
              'Menyinkronkan data...'
            ) : (
              <>
                Total <strong>{filteredAndSorted.length}</strong> data jemaat
              </>
            )}
          </span>
          {(periodMode !== 'all' || searchQuery) && (
            <button
              type="button"
              className="reset-btn"
              onClick={() => {
                setPeriodMode('all')
                setSelectedYear('all')
                setSearchQuery('')
              }}
            >
              Reset Filter
            </button>
          )}
        </div>

        <div className="table-wrapper">
          <table className="simple-ultah-table">
            <thead>
              <tr>
                <th className="col-no">No</th>
                <th className="col-nama-head">Nama</th>
                <th className="col-tgl-head">Tanggal Lahir</th>
                <th className="col-action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan="4" className="empty-row">
                    {isLoading ? 'Sedang memuat data...' : 'Tidak ada data yang sesuai.'}
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((item, index) => (
                  <tr key={item.id}>
                    <td className="col-no">{index + 1}</td>
                    <td className="col-nama">{item.nama}</td>
                    <td className="col-tgl">{formatTanggalIndo(item.tanggalLahir)}</td>
                    <td className="col-action">
                      <button
                        type="button"
                        className="edit-btn"
                        onClick={() => openEditModal(item)}
                        title="Edit Data"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL ELEGAN: TAMBAH & EDIT DATA */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-card elegant-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top elegant-modal-header">
              <div className="modal-header-left">
                <div className="modal-icon-badge">
                  {editingItem ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="8.5" cy="7" r="4" />
                      <line x1="20" y1="8" x2="20" y2="14" />
                      <line x1="23" y1="11" x2="17" y2="11" />
                    </svg>
                  )}
                </div>
                <div>
                  <h3>{editingItem ? 'Edit Data Jemaat' : 'Tambah Data Jemaat'}</h3>
                  <p className="modal-subtitle">
                    {editingItem
                      ? 'Perbarui informasi nama atau tanggal lahir jemaat'
                      : 'Data baru akan tersimpan otomatis'}
                  </p>
                </div>
              </div>

              <button type="button" className="close-x" onClick={closeModal} aria-label="Tutup">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-body-form elegant-form">
              <div className="field-group">
                <label htmlFor="input-nama">
                  Nama Lengkap <span className="req-star">*</span>
                </label>
                <div className="input-with-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <input
                    id="input-nama"
                    type="text"
                    required
                    autoFocus
                    placeholder="Contoh: Natanael H Sibagariang"
                    value={namaInput}
                    onChange={(e) => setNamaInput(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="input-tanggal">
                  Tanggal Lahir <span className="req-star">*</span>
                </label>
                <div className="input-with-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <input
                    id="input-tanggal"
                    type="date"
                    required
                    value={tanggalInput}
                    onChange={(e) => setTanggalInput(e.target.value)}
                  />
                </div>
                {tanggalInput && (
                  <span className="date-preview-hint">
                    Terbaca: <strong>{formatTanggalIndo(tanggalInput)}</strong>
                  </span>
                )}
              </div>

              <div className="modal-footer-btns elegant-footer">
                <button
                  type="button"
                  className="btn-batal"
                  onClick={closeModal}
                  disabled={isSubmitting}
                >
                  Batal
                </button>
                <button type="submit" className="btn-simpan" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <span className="btn-spinner" />
                      <span>Menyimpan...</span>
                    </>
                  ) : editingItem ? (
                    'Simpan Perubahan'
                  ) : (
                    'Simpan Data'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}