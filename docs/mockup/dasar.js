// Pembantu bersama mockup. Aturan garis belah meniru susunGarisTanda di Ammu.
window.JENIS_TANDA = {
  waqaf: { label: 'Waqaf', tombol: 'Waqaf', warna: 'var(--waqaf)', rata: 'left', ket: 'Waqaf asli yang ada di teks mushaf' },
  waqaf_ibtida: { label: 'Waqaf', tombol: "Waqaf + Ibtida'", warna: 'var(--waqaf-ibtida)', rata: 'left', ket: "Waqaf yang diulang dengan Ibtida'" },
  washal: { label: 'Washal', tombol: 'Washal', warna: 'var(--washal)', rata: 'right', ket: 'Terus, bacaan disambung' },
  ibtida: { label: "Ibtida'", tombol: "Ibtida'", warna: 'var(--ibtida)', rata: 'right', ket: 'Titik mulai mengulang' }
}
/** Gambar semua tanda ke dalam elemen .mushaf. Mengembalikan elemen garis yang dibuat. */
window.gambarTanda = function (wadah, daftar) {
  wadah.querySelectorAll('.tanda').forEach((e) => e.remove())
  const J = window.JENIS_TANDA, terpakai = new Set(), hasil = []
  const sama = (a, b) => Math.abs(a.x1 - b.x1) <= 0.5 && Math.abs(a.x2 - b.x2) <= 0.5 && Math.abs(a.y - b.y) <= 0.6
  const buat = (t, ib) => {
    const e = document.createElement('div')
    e.className = 'tanda'
    e.dataset.id = t.id
    if (ib) e.dataset.id2 = ib.id
    e.style.cssText = `left:${t.x1}%;width:${Math.max(2, t.x2 - t.x1)}%;top:${t.y}%;--w1:${J[t.jenis].warna};--w2:${J[ib ? 'ibtida' : t.jenis].warna}`
    e.innerHTML = '<i></i>' + (ib
      ? `<span style="right:calc(50% + 3px)">${J[t.jenis].label}</span><span style="left:calc(50% + 3px)">Ibtida'</span>`
      : `<span style="${J[t.jenis].rata}:0">${J[t.jenis].label}</span>`)
    wadah.append(e); hasil.push(e)
  }
  for (const t of daftar) {
    if (terpakai.has(t.id) || J[t.jenis].rata !== 'left') continue
    const ib = daftar.find((o) => o.jenis === 'ibtida' && !terpakai.has(o.id) && sama(t, o))
    if (ib) { terpakai.add(t.id).add(ib.id); buat(t, ib) }
  }
  for (const t of daftar) if (!terpakai.has(t.id)) buat(t)
  return hasil
}
