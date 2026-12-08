import { useState, useEffect, useMemo, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'
import '../styles/RekapPemasukan.css'

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]

const KATEGORI_META = {
  kurban_persembahan: { label: 'Kurban Persembahan', short: 'Kurban' },
  persembahan_bulanan: { label: 'Persembahan Bulanan', short: 'Bulanan' },
  lainnya: { label: 'Lelang / Lainnya', short: 'Lelang' },
}

const getWeekOfMonth = (dateStr) => {
  const [, , d] = dateStr.split('-').map(Number)
  return Math.ceil(d / 7)
}

const getTodayISO = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const formatRupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka || 0)

const formatAngkaSaja = (angka) =>
  new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
  }).format(angka || 0)

export default function RekapPemasukan() {
  const now = new Date()
  const [records, setRecords] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  // Filter & Sort Tampilan Utama
  const [filterKategori, setFilterKategori] = useState('all')
  const [filterMinggu, setFilterMinggu] = useState('all')
  const [filterBulan, setFilterBulan] = useState(String(now.getMonth()))
  const [filterTahun, setFilterTahun] = useState(String(now.getFullYear()))
  const [sortBy, setSortBy] = useState('newest')

  // Modal Input Kategori
  const [activeModal, setActiveModal] = useState(null)
  const [tanggal, setTanggal] = useState(getTodayISO())
  const [kurbanRows, setKurbanRows] = useState([])
  const [bulananRows, setBulananRows] = useState([])
  const [lainnyaRows, setLainnyaRows] = useState([])

  // Modal Pilihan Unduh Rekap
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [exportPreset, setExportPreset] = useState('this-week')
  const [expMinggu, setExpMinggu] = useState(String(getWeekOfMonth(getTodayISO())))
  const [expBulan, setExpBulan] = useState(String(now.getMonth()))
  const [expTahun, setExpTahun] = useState(String(now.getFullYear()))

  // Global Action Feedback Overlay ('loading' | 'success' | null)
  const [feedback, setFeedback] = useState({ status: null, title: '', sub: '' })

  const modalBodyRef = useRef(null)

  useEffect(() => {
    fetchRecords()
  }, [])

  // KUNCI SCROLL HALAMAN BELAKANG SAAT MODAL / OVERLAY TERBUKA
  useEffect(() => {
    const isAnyOverlayOpen = Boolean(activeModal || isExportModalOpen || feedback.status)

    if (isAnyOverlayOpen) {
      const scrollY = window.scrollY
      document.documentElement.style.overflow = 'hidden'
      document.body.style.overflow = 'hidden'
      document.body.style.position = 'fixed'
      document.body.style.top = `-${scrollY}px`
      document.body.style.left = '0'
      document.body.style.right = '0'
      document.body.style.width = '100%'

      return () => {
        document.documentElement.style.overflow = ''
        document.body.style.overflow = ''
        document.body.style.position = ''
        document.body.style.top = ''
        document.body.style.left = ''
        document.body.style.right = ''
        document.body.style.width = ''
        window.scrollTo(0, scrollY)
      }
    }
  }, [activeModal, isExportModalOpen, feedback.status])

  const fetchRecords = async () => {
    setIsLoading(true)
    const { data, error } = await supabase
      .from('rekap_pemasukan')
      .select('*')
      .order('tanggal', { ascending: false })
      .order('created_at', { ascending: false })

    if (!error && data) {
      setRecords(data)
    }
    setIsLoading(false)
  }

  const triggerSuccessFeedback = (title, sub, callback) => {
    setFeedback({ status: 'success', title, sub })
    setTimeout(() => {
      setFeedback({ status: null, title: '', sub: '' })
      if (callback) callback()
    }, 1350)
  }

  const availableYears = useMemo(() => {
    const years = new Set([String(now.getFullYear()), ...records.map((r) => String(r.tahun))])
    return Array.from(years).sort((a, b) => Number(b) - Number(a))
  }, [records])

  const filteredData = useMemo(() => {
    return records
      .filter((item) => {
        if (filterKategori !== 'all' && item.kategori !== filterKategori) return false
        if (filterMinggu !== 'all' && String(item.minggu_ke) !== filterMinggu) return false
        if (filterBulan !== 'all' && String(item.bulan) !== filterBulan) return false
        if (filterTahun !== 'all' && String(item.tahun) !== filterTahun) return false
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'amount-desc') return b.jumlah - a.jumlah
        if (sortBy === 'amount-asc') return a.jumlah - b.jumlah
        if (sortBy === 'oldest') return new Date(a.tanggal) - new Date(b.tanggal)
        return new Date(b.tanggal) - new Date(a.tanggal)
      })
  }, [records, filterKategori, filterMinggu, filterBulan, filterTahun, sortBy])

  const summary = useMemo(() => {
    return filteredData.reduce(
      (acc, item) => {
        const val = Number(item.jumlah || 0)
        acc.total += val
        if (item.kategori === 'kurban_persembahan') acc.kurban += val
        if (item.kategori === 'persembahan_bulanan') acc.bulanan += val
        if (item.kategori === 'lainnya') acc.lainnya += val
        return acc
      },
      { total: 0, kurban: 0, bulanan: 0, lainnya: 0 }
    )
  }, [filteredData])

  // Buka Modal Input
  const openCategoryModal = (kategori) => {
    const todayStr = getTodayISO()
    const currentMonth = String(new Date().getMonth())
    const currentYear = String(new Date().getFullYear())

    setTanggal(todayStr)

    if (kategori === 'kurban_persembahan') {
      setKurbanRows([
        { id: Date.now(), ke: 'I', keterangan: 'Partangiangan', jumlah: '' },
      ])
    } else if (kategori === 'persembahan_bulanan') {
      setBulananRows([
        { id: Date.now(), keluarga: '', bulan: currentMonth, tahun: currentYear, jumlah: '' },
      ])
    } else if (kategori === 'lainnya') {
      setLainnyaRows([
        { id: Date.now(), keluarga: '', rincian: 'Lelang', jumlah: '' },
      ])
    }

    setActiveModal(kategori)
    requestAnimationFrame(() => {
      if (modalBodyRef.current) modalBodyRef.current.scrollTop = 0
    })
  }

  const closeModal = () => {
    if (feedback.status === 'loading') return
    setActiveModal(null)
  }

  // Multi-row Kurban
  const addKurbanRow = () => {
    const romawi = ['I', 'II', 'III', 'IV', 'V']
    setKurbanRows((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        ke: romawi[prev.length] || String(prev.length + 1),
        keterangan: 'Partangiangan',
        jumlah: '',
      },
    ])
  }
  const updateKurbanRow = (id, field, value) =>
    setKurbanRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  const removeKurbanRow = (id) =>
    kurbanRows.length > 1 && setKurbanRows((prev) => prev.filter((r) => r.id !== id))

  // Multi-row Bulanan
  const addBulananRow = () => {
    setBulananRows((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        keluarga: '',
        bulan: String(new Date().getMonth()),
        tahun: String(new Date().getFullYear()),
        jumlah: '',
      },
    ])
  }
  const updateBulananRow = (id, field, value) =>
    setBulananRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  const removeBulananRow = (id) =>
    bulananRows.length > 1 && setBulananRows((prev) => prev.filter((r) => r.id !== id))

  // Multi-row Lainnya
  const addLainnyaRow = () => {
    setLainnyaRows((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), keluarga: '', rincian: 'Lelang', jumlah: '' },
    ])
  }
  const updateLainnyaRow = (id, field, value) =>
    setLainnyaRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  const removeLainnyaRow = (id) =>
    lainnyaRows.length > 1 && setLainnyaRows((prev) => prev.filter((r) => r.id !== id))

  // Simpan Batch ke Supabase
  const handleSaveBatch = async (e) => {
    e.preventDefault()
    if (feedback.status === 'loading' || !activeModal) return

    const [yStr, mStr] = tanggal.split('-')
    const tahunNum = Number(yStr)
    const bulanNum = Number(mStr) - 1
    const mingguNum = getWeekOfMonth(tanggal)

    let payload = []

    if (activeModal === 'kurban_persembahan') {
      payload = kurbanRows
        .filter((r) => Number(r.jumlah) > 0)
        .map((r) => ({
          kategori: 'kurban_persembahan',
          tanggal,
          minggu_ke: mingguNum,
          bulan: bulanNum,
          tahun: tahunNum,
          detail_utama: r.keterangan.trim() || 'Partangiangan',
          keterangan: `Persembahan ${r.ke}`,
          jumlah: Number(r.jumlah),
        }))
    } else if (activeModal === 'persembahan_bulanan') {
      payload = bulananRows
        .filter((r) => Number(r.jumlah) > 0)
        .map((r) => ({
          kategori: 'persembahan_bulanan',
          tanggal,
          minggu_ke: mingguNum,
          bulan: bulanNum,
          tahun: tahunNum,
          detail_utama: r.keluarga.trim() || 'Keluarga Jemaat',
          keterangan: `${NAMA_BULAN[Number(r.bulan)]} ${String(r.tahun).slice(-2)}`,
          jumlah: Number(r.jumlah),
        }))
    } else if (activeModal === 'lainnya') {
      payload = lainnyaRows
        .filter((r) => Number(r.jumlah) > 0)
        .map((r) => ({
          kategori: 'lainnya',
          tanggal,
          minggu_ke: mingguNum,
          bulan: bulanNum,
          tahun: tahunNum,
          detail_utama: r.keluarga.trim() || 'Jemaat',
          keterangan: r.rincian.trim() || 'Lelang',
          jumlah: Number(r.jumlah),
        }))
    }

    if (payload.length === 0) return

    setFeedback({
      status: 'loading',
      title: 'Menyimpan Data...',
      sub: `Mengirim ${payload.length} entri ke database`,
    })

    const { data, error } = await supabase
      .from('rekap_pemasukan')
      .insert(payload)
      .select()

    if (error) {
      setFeedback({ status: null, title: '', sub: '' })
      alert('Gagal menyimpan: ' + error.message)
    } else if (data) {
      setRecords((prev) => [...data, ...prev])
      triggerSuccessFeedback(
        'Data Berhasil Disimpan!',
        `${data.length} pemasukan telah tercatat`,
        () => setActiveModal(null)
      )
    }
  }

  const modalSubtotal = useMemo(() => {
    if (activeModal === 'kurban_persembahan')
      return kurbanRows.reduce((s, r) => s + Number(r.jumlah || 0), 0)
    if (activeModal === 'persembahan_bulanan')
      return bulananRows.reduce((s, r) => s + Number(r.jumlah || 0), 0)
    if (activeModal === 'lainnya')
      return lainnyaRows.reduce((s, r) => s + Number(r.jumlah || 0), 0)
    return 0
  }, [activeModal, kurbanRows, bulananRows, lainnyaRows])

  // Buka Modal Pilihan Unduh
  const openExportModal = () => {
    const todayStr = getTodayISO()
    setExportPreset('this-week')
    setExpMinggu(String(getWeekOfMonth(todayStr)))
    setExpBulan(String(new Date().getMonth()))
    setExpTahun(String(new Date().getFullYear()))
    setIsExportModalOpen(true)
  }

  // Filter Data Khusus untuk Unduhan
  const exportPreviewList = useMemo(() => {
    const todayStr = getTodayISO()
    const currentWeek = String(getWeekOfMonth(todayStr))
    const currentMonth = String(new Date().getMonth())
    const currentYear = String(new Date().getFullYear())

    return records.filter((item) => {
      if (exportPreset === 'this-week') {
        return (
          String(item.minggu_ke) === currentWeek &&
          String(item.bulan) === currentMonth &&
          String(item.tahun) === currentYear
        )
      }
      if (exportPreset === 'this-month') {
        return (
          String(item.bulan) === currentMonth &&
          String(item.tahun) === currentYear
        )
      }
      if (expMinggu !== 'all' && String(item.minggu_ke) !== expMinggu) return false
      if (expBulan !== 'all' && String(item.bulan) !== expBulan) return false
      if (expTahun !== 'all' && String(item.tahun) !== expTahun) return false
      return true
    })
  }, [records, exportPreset, expMinggu, expBulan, expTahun])

  // Eksekusi Unduh Excel 3 Tabel
  const handleDownloadFormattedExcel = (e) => {
    e.preventDefault()

    if (exportPreviewList.length === 0) {
      alert('Tidak ada data pada periode yang dipilih.')
      return
    }

    setFeedback({
      status: 'loading',
      title: 'Menyiapkan Rekap...',
      sub: 'Menyusun tabel laporan keuangan',
    })

    setTimeout(() => {
      const todayStr = getTodayISO()
      let judulPeriode = ''
      let namaFile = ''

      if (exportPreset === 'this-week') {
        const w = getWeekOfMonth(todayStr)
        const mName = NAMA_BULAN[new Date().getMonth()]
        const y = new Date().getFullYear()
        judulPeriode = `Minggu ke-${w} • Bulan ${mName} ${y}`
        namaFile = `Rekap_Keuangan_Minggu_${w}_${mName}_${y}.xls`
      } else if (exportPreset === 'this-month') {
        const mName = NAMA_BULAN[new Date().getMonth()]
        const y = new Date().getFullYear()
        judulPeriode = `Bulan ${mName} ${y}`
        namaFile = `Rekap_Keuangan_${mName}_${y}.xls`
      } else {
        const wPart = expMinggu !== 'all' ? `Minggu ke-${expMinggu}` : 'Semua Minggu'
        const mPart = expBulan !== 'all' ? NAMA_BULAN[Number(expBulan)] : 'Semua Bulan'
        const yPart = expTahun !== 'all' ? expTahun : 'Semua Tahun'
        judulPeriode = `${wPart} • ${mPart} ${yPart}`
        namaFile = `Rekap_Keuangan_${wPart}_${mPart}_${yPart}.xls`.replace(/\s+/g, '_')
      }

      const listKurban = exportPreviewList.filter((i) => i.kategori === 'kurban_persembahan')
      const listBulanan = exportPreviewList.filter((i) => i.kategori === 'persembahan_bulanan')
      const listLainnya = exportPreviewList.filter((i) => i.kategori === 'lainnya')

      const totalKurban = listKurban.reduce((s, i) => s + Number(i.jumlah || 0), 0)
      const totalBulanan = listBulanan.reduce((s, i) => s + Number(i.jumlah || 0), 0)
      const totalLainnya = listLainnya.reduce((s, i) => s + Number(i.jumlah || 0), 0)
      const grandTotal = totalKurban + totalBulanan + totalLainnya

      const rowsKurbanHtml =
        listKurban.length === 0
          ? `<tr><td colspan="4" style="border:1px solid #334155;padding:7px;text-align:center;color:#64748b;">Tidak ada data</td></tr>`
          : listKurban
              .map(
                (item, idx) => `
              <tr>
                <td style="border:1px solid #334155;padding:6px;text-align:center;">${idx + 1}.</td>
                <td style="border:1px solid #334155;padding:6px;">${item.detail_utama}</td>
                <td style="border:1px solid #334155;padding:6px;text-align:center;">${item.keterangan || '-'}</td>
                <td style="border:1px solid #334155;padding:6px;text-align:right;">${formatAngkaSaja(item.jumlah)}</td>
              </tr>`
              )
              .join('')

      const rowsBulananHtml =
        listBulanan.length === 0
          ? `<tr><td colspan="4" style="border:1px solid #334155;padding:7px;text-align:center;color:#64748b;">Tidak ada data</td></tr>`
          : listBulanan
              .map(
                (item, idx) => `
              <tr>
                <td style="border:1px solid #334155;padding:6px;text-align:center;">${idx + 1}.</td>
                <td style="border:1px solid #334155;padding:6px;">${item.detail_utama}</td>
                <td style="border:1px solid #334155;padding:6px;text-align:center;">${item.keterangan || '-'}</td>
                <td style="border:1px solid #334155;padding:6px;text-align:right;">${formatAngkaSaja(item.jumlah)}</td>
              </tr>`
              )
              .join('')

      const rowsLainnyaHtml =
        listLainnya.length === 0
          ? `<tr><td colspan="4" style="border:1px solid #334155;padding:7px;text-align:center;color:#64748b;">Tidak ada data</td></tr>`
          : listLainnya
              .map(
                (item, idx) => `
              <tr>
                <td style="border:1px solid #334155;padding:6px;text-align:center;">${idx + 1}.</td>
                <td style="border:1px solid #334155;padding:6px;">${item.detail_utama}</td>
                <td style="border:1px solid #334155;padding:6px;text-align:center;">${item.keterangan || '-'}</td>
                <td style="border:1px solid #334155;padding:6px;text-align:right;">${formatAngkaSaja(item.jumlah)}</td>
              </tr>`
              )
              .join('')

      const excelDoc = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="UTF-8" /></head>
        <body style="font-family:'Times New Roman',Calibri,serif;font-size:11pt;color:#0f172a;">
          <h3 style="margin-bottom:2px;">C. Berita Keuangan Mingguan — GKPI IMMANUEL</h3>
          <p style="margin-top:0;margin-bottom:14px;font-weight:bold;color:#1e3a8a;">Periode: ${judulPeriode}</p>

          <p style="font-weight:bold;margin-bottom:4px;">1. Kurban Persembahan Ibadah Minggu, Kebaktian, Partangiangan</p>
          <table style="border-collapse:collapse;width:680px;margin-bottom:18px;">
            <thead>
              <tr style="background:#e2e8f0;font-weight:bold;text-align:center;">
                <th style="border:1px solid #334155;padding:7px;width:45px;">No</th>
                <th style="border:1px solid #334155;padding:7px;width:320px;">Uraian / Keterangan</th>
                <th style="border:1px solid #334155;padding:7px;width:165px;">Persembahan</th>
                <th style="border:1px solid #334155;padding:7px;width:150px;">Jumlah (Rp)</th>
              </tr>
            </thead>
            <tbody>
              ${rowsKurbanHtml}
              <tr style="background:#f8fafc;font-weight:bold;">
                <td colspan="3" style="border:1px solid #334155;padding:7px;text-align:right;">Jumlah Kurban Persembahan</td>
                <td style="border:1px solid #334155;padding:7px;text-align:right;">${formatAngkaSaja(totalKurban)}</td>
              </tr>
            </tbody>
          </table>

          <p style="font-weight:bold;margin-bottom:4px;">2. Persembahan Bulanan</p>
          <table style="border-collapse:collapse;width:680px;margin-bottom:18px;">
            <thead>
              <tr style="background:#e2e8f0;font-weight:bold;text-align:center;">
                <th style="border:1px solid #334155;padding:7px;width:45px;">No</th>
                <th style="border:1px solid #334155;padding:7px;width:320px;">Keluarga</th>
                <th style="border:1px solid #334155;padding:7px;width:165px;">Keterangan</th>
                <th style="border:1px solid #334155;padding:7px;width:150px;">Jumlah (Rp)</th>
              </tr>
            </thead>
            <tbody>
              ${rowsBulananHtml}
              <tr style="background:#f8fafc;font-weight:bold;">
                <td colspan="3" style="border:1px solid #334155;padding:7px;text-align:right;">Jumlah Persembahan Bulanan</td>
                <td style="border:1px solid #334155;padding:7px;text-align:right;">${formatAngkaSaja(totalBulanan)}</td>
              </tr>
            </tbody>
          </table>

          <p style="font-weight:bold;margin-bottom:4px;">3. Lelang / Lainnya</p>
          <table style="border-collapse:collapse;width:680px;margin-bottom:18px;">
            <thead>
              <tr style="background:#e2e8f0;font-weight:bold;text-align:center;">
                <th style="border:1px solid #334155;padding:7px;width:45px;">No</th>
                <th style="border:1px solid #334155;padding:7px;width:320px;">Nama Keluarga / Keterangan</th>
                <th style="border:1px solid #334155;padding:7px;width:165px;">Jumlah Lelang / Rincian</th>
                <th style="border:1px solid #334155;padding:7px;width:150px;">Jumlah (Rp)</th>
              </tr>
            </thead>
            <tbody>
              ${rowsLainnyaHtml}
              <tr style="background:#f8fafc;font-weight:bold;">
                <td colspan="3" style="border:1px solid #334155;padding:7px;text-align:right;">Jumlah Lelang / Lainnya</td>
                <td style="border:1px solid #334155;padding:7px;text-align:right;">${formatAngkaSaja(totalLainnya)}</td>
              </tr>
            </tbody>
          </table>

          <table style="border-collapse:collapse;width:680px;">
            <tr style="background:#dbeafe;font-weight:bold;font-size:12pt;">
              <td style="border:1.5px solid #1e3a8a;padding:9px;text-align:right;width:530px;">TOTAL PEMASUKAN KESELURUHAN</td>
              <td style="border:1.5px solid #1e3a8a;padding:9px;text-align:right;width:150px;">Rp ${formatAngkaSaja(grandTotal)}</td>
            </tr>
          </table>
        </body>
        </html>
      `

      const blob = new Blob([excelDoc], { type: 'application/vnd.ms-excel' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', namaFile)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      triggerSuccessFeedback(
        'Berhasil Diunduh!',
        'File rekap 3 tabel siap dibuka',
        () => setIsExportModalOpen(false)
      )
    }, 650)
  }

  return (
    <div className="rk-page">
      {/* OVERLAY LOADER & SUKSES PROFESIONAL */}
      {feedback.status && (
        <div className="rk-feedback-overlay">
          <div className="rk-feedback-card">
            {feedback.status === 'loading' ? (
              <div className="rk-spinner-ring">
                <div />
                <div />
                <div />
              </div>
            ) : (
              <div className="rk-check-circle">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            )}
            <h4>{feedback.title}</h4>
            <p>{feedback.sub}</p>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="rk-topbar">
        <div>
          <span className="rk-eyebrow">Keuangan Gereja</span>
          <h1 className="rk-title">Rekap Pemasukan</h1>
        </div>

        <button type="button" className="rk-btn-export" onClick={openExportModal}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Unduh Rekap</span>
        </button>
      </div>

      {/* 3 TOMBOL INPUT TERPISAH */}
      <div className="rk-input-triggers">
        <button
          type="button"
          className="trigger-card trig-blue"
          onClick={() => openCategoryModal('kurban_persembahan')}
        >
          <span className="trig-sheen" aria-hidden="true" />
          <div className="trig-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
          <div className="trig-text">
            <span className="trig-tag">Input 01</span>
            <strong>Kurban Persembahan</strong>
          </div>
        </button>

        <button
          type="button"
          className="trigger-card trig-indigo"
          onClick={() => openCategoryModal('persembahan_bulanan')}
        >
          <span className="trig-sheen" aria-hidden="true" />
          <div className="trig-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
          <div className="trig-text">
            <span className="trig-tag">Input 02</span>
            <strong>Persembahan Bulanan</strong>
          </div>
        </button>

        <button
          type="button"
          className="trigger-card trig-emerald"
          onClick={() => openCategoryModal('lainnya')}
        >
          <span className="trig-sheen" aria-hidden="true" />
          <div className="trig-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
          <div className="trig-text">
            <span className="trig-tag">Input 03 • Opsional</span>
            <strong>Lelang / Lainnya</strong>
          </div>
        </button>
      </div>

      {/* SUMMARY GLASS BAR */}
      <div className="rk-summary-grid">
        <div className="rk-stat-card stat-total">
          <span className="stat-label">Total Terfilter</span>
          <div className="stat-value">{formatRupiah(summary.total)}</div>
        </div>

        <div className="rk-stat-card stat-glass">
          <span className="stat-label">Kurban Persembahan</span>
          <div className="stat-value">{formatRupiah(summary.kurban)}</div>
        </div>

        <div className="rk-stat-card stat-glass">
          <span className="stat-label">Persembahan Bulanan</span>
          <div className="stat-value">{formatRupiah(summary.bulanan)}</div>
        </div>

        <div className="rk-stat-card stat-glass">
          <span className="stat-label">Lelang / Lainnya</span>
          <div className="stat-value">{formatRupiah(summary.lainnya)}</div>
        </div>
      </div>

      {/* FILTER & SORT BAR */}
      <div className="rk-filter-glass">
        <div className="rk-filter-pills">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'kurban_persembahan', label: 'Kurban' },
            { id: 'persembahan_bulanan', label: 'Bulanan' },
            { id: 'lainnya', label: 'Lelang' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`rk-pill ${filterKategori === tab.id ? 'active' : ''}`}
              onClick={() => setFilterKategori(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="rk-filter-selects">
          <select
            className="rk-select"
            value={filterMinggu}
            onChange={(e) => setFilterMinggu(e.target.value)}
          >
            <option value="all">Semua Minggu</option>
            <option value="1">Minggu ke-1</option>
            <option value="2">Minggu ke-2</option>
            <option value="3">Minggu ke-3</option>
            <option value="4">Minggu ke-4</option>
            <option value="5">Minggu ke-5</option>
          </select>

          <select
            className="rk-select"
            value={filterBulan}
            onChange={(e) => setFilterBulan(e.target.value)}
          >
            <option value="all">Semua Bulan</option>
            {NAMA_BULAN.map((b, i) => (
              <option key={b} value={String(i)}>
                {b}
              </option>
            ))}
          </select>

          <select
            className="rk-select"
            value={filterTahun}
            onChange={(e) => setFilterTahun(e.target.value)}
          >
            <option value="all">Semua Tahun</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            className="rk-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="amount-desc">Tertinggi</option>
            <option value="amount-asc">Terendah</option>
          </select>
        </div>
      </div>

      {/* DATA TABLE & MOBILE CARDS */}
      <div className="rk-table-glass">
        <div className="rk-table-head">
          <span>{isLoading ? 'Memuat...' : `${filteredData.length} Data`}</span>
          {(filterKategori !== 'all' || filterMinggu !== 'all') && (
            <button
              type="button"
              className="rk-reset-link"
              onClick={() => {
                setFilterKategori('all')
                setFilterMinggu('all')
              }}
            >
              Reset
            </button>
          )}
        </div>

        {filteredData.length === 0 ? (
          <div className="rk-empty">
            {isLoading ? 'Memuat data...' : 'Belum ada data'}
          </div>
        ) : (
          <>
            <div className="rk-desktop-view">
              <table className="rk-table">
                <thead>
                  <tr>
                    <th className="w-no">No</th>
                    <th>Periode</th>
                    <th>Kategori</th>
                    <th>Rincian</th>
                    <th className="w-num">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredData.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="w-no">{idx + 1}</td>
                      <td>
                        <span className="week-badge">
                          Minggu ke-{item.minggu_ke} • {NAMA_BULAN[item.bulan]} {item.tahun}
                        </span>
                      </td>
                      <td>
                        <span className={`cat-badge cat-${item.kategori}`}>
                          {KATEGORI_META[item.kategori]?.short}
                        </span>
                      </td>
                      <td>
                        <div className="rk-main-text">{item.detail_utama}</div>
                        {item.keterangan && (
                          <div className="rk-sub-text">{item.keterangan}</div>
                        )}
                      </td>
                      <td className="w-num">{formatRupiah(item.jumlah)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rk-mobile-view">
              {filteredData.map((item) => (
                <div key={item.id} className="rk-m-card">
                  <div className="rk-m-row">
                    <span className={`cat-badge cat-${item.kategori}`}>
                      {KATEGORI_META[item.kategori]?.short}
                    </span>
                    <span className="rk-m-amount">{formatRupiah(item.jumlah)}</span>
                  </div>
                  <div className="rk-main-text">{item.detail_utama}</div>
                  <div className="rk-m-foot">
                    <span>{item.keterangan || '-'}</span>
                    <span>Minggu ke-{item.minggu_ke} • {NAMA_BULAN[item.bulan]} {item.tahun}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* MODAL PILIH PERIODE UNDUH REKAP */}
      {isExportModalOpen && (
        <div className="rk-overlay" onClick={() => setIsExportModalOpen(false)}>
          <div className="rk-modal rk-export-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rk-modal-top">
              <div>
                <span className="modal-cat-eyebrow">Format 3 Tabel Terpisah</span>
                <h3>Unduh Rekap Keuangan</h3>
              </div>
              <button type="button" className="rk-x" onClick={() => setIsExportModalOpen(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleDownloadFormattedExcel} className="rk-form">
              <div className="rk-modal-body">
                <div className="rk-group">
                  <label>Pilih Periode Laporan</label>
                  <div className="export-preset-grid">
                    {[
                      { id: 'this-week', label: 'Minggu Ini' },
                      { id: 'this-month', label: 'Bulan Ini' },
                      { id: 'custom', label: 'Pilih Minggu / Bulan' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`preset-pill ${exportPreset === opt.id ? 'active' : ''}`}
                        onClick={() => setExportPreset(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {exportPreset === 'custom' && (
                  <div className="export-custom-box">
                    <div className="rk-group">
                      <label>Minggu Ke-</label>
                      <select
                        className="rk-input"
                        value={expMinggu}
                        onChange={(e) => setExpMinggu(e.target.value)}
                      >
                        <option value="all">Semua Minggu</option>
                        <option value="1">Minggu ke-1</option>
                        <option value="2">Minggu ke-2</option>
                        <option value="3">Minggu ke-3</option>
                        <option value="4">Minggu ke-4</option>
                        <option value="5">Minggu ke-5</option>
                      </select>
                    </div>

                    <div className="rk-group">
                      <label>Bulan</label>
                      <select
                        className="rk-input"
                        value={expBulan}
                        onChange={(e) => setExpBulan(e.target.value)}
                      >
                        <option value="all">Semua Bulan</option>
                        {NAMA_BULAN.map((b, i) => (
                          <option key={b} value={String(i)}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rk-group">
                      <label>Tahun</label>
                      <select
                        className="rk-input"
                        value={expTahun}
                        onChange={(e) => setExpTahun(e.target.value)}
                      >
                        <option value="all">Semua Tahun</option>
                        {availableYears.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="export-summary-preview">
                  <span>Data ditemukan:</span>
                  <strong>{exportPreviewList.length} Transaksi (3 Tabel Rapi)</strong>
                </div>
              </div>

              <div className="rk-modal-foot">
                <div className="modal-btn-group full-mobile">
                  <button
                    type="button"
                    className="btn-batal"
                    onClick={() => setIsExportModalOpen(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-simpan"
                    disabled={exportPreviewList.length === 0}
                  >
                    Unduh File (.xls)
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MULTI-ROW UNTUK MASING-MASING INPUT */}
      {activeModal && (
        <div className="rk-overlay" onClick={closeModal}>
          <div className="rk-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rk-modal-top">
              <div>
                <span className="modal-cat-eyebrow">
                  {KATEGORI_META[activeModal]?.label}
                </span>
                <h3>Input Data</h3>
              </div>
              <button type="button" className="rk-x" onClick={closeModal}>
                ×
              </button>
            </div>

            <form onSubmit={handleSaveBatch} className="rk-form">
              <div className="rk-modal-body" ref={modalBodyRef}>
                <div className="rk-date-bar">
                  <label htmlFor="rk-tgl">Tanggal</label>
                  <div className="date-input-wrap">
                    <input
                      id="rk-tgl"
                      type="date"
                      required
                      className="rk-input"
                      value={tanggal}
                      onChange={(e) => setTanggal(e.target.value)}
                    />
                    <span className="week-info-tag">
                      Minggu ke-{getWeekOfMonth(tanggal)} • {NAMA_BULAN[Number(tanggal.split('-')[1]) - 1]} {tanggal.split('-')[0]}
                    </span>
                  </div>
                </div>

                {/* FORM 1: KURBAN PERSEMBAHAN */}
                {activeModal === 'kurban_persembahan' && (
                  <div className="rows-container">
                    {kurbanRows.map((row, idx) => (
                      <div key={row.id} className="entry-box box-blue">
                        <div className="entry-head">
                          <span>#{idx + 1}</span>
                          {kurbanRows.length > 1 && (
                            <button
                              type="button"
                              className="btn-del-row"
                              onClick={() => removeKurbanRow(row.id)}
                            >
                              Hapus
                            </button>
                          )}
                        </div>

                        <div className="grid-kurban">
                          <div className="rk-group">
                            <label>Persembahan</label>
                            <select
                              className="rk-input"
                              value={row.ke}
                              onChange={(e) => updateKurbanRow(row.id, 'ke', e.target.value)}
                            >
                              <option value="I">Persembahan I</option>
                              <option value="II">Persembahan II</option>
                              <option value="III">Persembahan III</option>
                              <option value="IV">Persembahan IV</option>
                            </select>
                          </div>

                          <div className="rk-group">
                            <label>Uraian / Keterangan</label>
                            <input
                              type="text"
                              required
                              className="rk-input"
                              placeholder="Partangiangan / Ibadah Umum"
                              value={row.keterangan}
                              onChange={(e) => updateKurbanRow(row.id, 'keterangan', e.target.value)}
                            />
                          </div>

                          <div className="rk-group">
                            <label>Jumlah (Rp)</label>
                            <input
                              type="number"
                              min="1"
                              required
                              className="rk-input"
                              placeholder="0"
                              value={row.jumlah}
                              onChange={(e) => updateKurbanRow(row.id, 'jumlah', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <button type="button" className="btn-add-row add-blue" onClick={addKurbanRow}>
                      + Tambah Persembahan
                    </button>
                  </div>
                )}

                {/* FORM 2: PERSEMBAHAN BULANAN */}
                {activeModal === 'persembahan_bulanan' && (
                  <div className="rows-container">
                    {bulananRows.map((row, idx) => (
                      <div key={row.id} className="entry-box box-indigo">
                        <div className="entry-head">
                          <span>Keluarga #{idx + 1}</span>
                          {bulananRows.length > 1 && (
                            <button
                              type="button"
                              className="btn-del-row"
                              onClick={() => removeBulananRow(row.id)}
                            >
                              Hapus
                            </button>
                          )}
                        </div>

                        <div className="rk-group">
                          <label>Keluarga</label>
                          <input
                            type="text"
                            required
                            className="rk-input"
                            placeholder="St E Pangaribuan – P br Damanik"
                            value={row.keluarga}
                            onChange={(e) => updateBulananRow(row.id, 'keluarga', e.target.value)}
                          />
                        </div>

                        <div className="grid-bulanan">
                          <div className="rk-group">
                            <label>Bulan</label>
                            <select
                              className="rk-input"
                              value={row.bulan}
                              onChange={(e) => updateBulananRow(row.id, 'bulan', e.target.value)}
                            >
                              {NAMA_BULAN.map((b, i) => (
                                <option key={b} value={String(i)}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="rk-group">
                            <label>Tahun</label>
                            <input
                              type="number"
                              required
                              className="rk-input"
                              value={row.tahun}
                              onChange={(e) => updateBulananRow(row.id, 'tahun', e.target.value)}
                            />
                          </div>

                          <div className="rk-group">
                            <label>Jumlah (Rp)</label>
                            <input
                              type="number"
                              min="1"
                              required
                              className="rk-input"
                              placeholder="0"
                              value={row.jumlah}
                              onChange={(e) => updateBulananRow(row.id, 'jumlah', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <button type="button" className="btn-add-row add-indigo" onClick={addBulananRow}>
                      + Tambah Keluarga
                    </button>
                  </div>
                )}

                {/* FORM 3: LELANG / LAINNYA */}
                {activeModal === 'lainnya' && (
                  <div className="rows-container">
                    {lainnyaRows.map((row, idx) => (
                      <div key={row.id} className="entry-box box-emerald">
                        <div className="entry-head">
                          <span>Item #{idx + 1}</span>
                          {lainnyaRows.length > 1 && (
                            <button
                              type="button"
                              className="btn-del-row"
                              onClick={() => removeLainnyaRow(row.id)}
                            >
                              Hapus
                            </button>
                          )}
                        </div>

                        <div className="grid-kurban">
                          <div className="rk-group">
                            <label>Nama Keluarga</label>
                            <input
                              type="text"
                              required
                              className="rk-input"
                              placeholder="Nama keluarga"
                              value={row.keluarga}
                              onChange={(e) => updateLainnyaRow(row.id, 'keluarga', e.target.value)}
                            />
                          </div>

                          <div className="rk-group">
                            <label>Jumlah Lelang / Ket.</label>
                            <input
                              type="text"
                              required
                              className="rk-input"
                              placeholder="2 Lelang"
                              value={row.rincian}
                              onChange={(e) => updateLainnyaRow(row.id, 'rincian', e.target.value)}
                            />
                          </div>

                          <div className="rk-group">
                            <label>Jumlah (Rp)</label>
                            <input
                              type="number"
                              min="1"
                              required
                              className="rk-input"
                              placeholder="0"
                              value={row.jumlah}
                              onChange={(e) => updateLainnyaRow(row.id, 'jumlah', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <button type="button" className="btn-add-row add-emerald" onClick={addLainnyaRow}>
                      + Tambah Item
                    </button>
                  </div>
                )}
              </div>

              <div className="rk-modal-foot">
                <div className="modal-total-preview">
                  <span>Total</span>
                  <strong>{formatRupiah(modalSubtotal)}</strong>
                </div>

                <div className="modal-btn-group">
                  <button
                    type="button"
                    className="btn-batal"
                    onClick={closeModal}
                    disabled={feedback.status === 'loading'}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-simpan"
                    disabled={feedback.status === 'loading' || modalSubtotal <= 0}
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}