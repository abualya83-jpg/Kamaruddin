/**
 * SISTEM PEMINJAMAN PERALATAN CoE - PPD KUNAK (borang KEW.PA-9)
 * Data disimpan dalam Google Sheets: helaian "Pinjaman" dan "Peralatan".
 */

// Isi kata laluan di sini, contoh: 'coe1234'. Biarkan '' jika tidak perlu kata laluan.
const KATA_LALUAN = '';

const ZON_MASA = 'Asia/Kuching';

const MEDAN_BORANG = [
  'no_permohonan', 'nama_pemohon', 'jawatan', 'bahagian', 'tujuan', 'tempat', 'pengeluar', 'tarikh_permohonan',
  'pelulus_nama', 'pelulus_jawatan', 'pelulus_tarikh',
  'pemulang_nama', 'pemulang_jawatan', 'pemulang_tarikh',
  'penerima_nama', 'penerima_jawatan', 'penerima_tarikh',
];
const MEDAN_ITEM = [
  'no_siri', 'keterangan', 'tarikh_dipinjam', 'tarikh_jangka', 'kelulusan',
  'tarikh_dipulangkan', 'tarikh_diterima', 'catatan',
];
const MEDAN_ALAT = ['no_siri', 'keterangan', 'pengeluar', 'keadaan', 'catatan'];

// "senarai_peralatan" untuk dibaca manusia; sistem membaca "data_item".
const HELAIAN = {
  Pinjaman: ['id'].concat(MEDAN_BORANG, ['senarai_peralatan', 'data_item', 'dikemas_kini']),
  Peralatan: ['id'].concat(MEDAN_ALAT, ['gambar_kecil']),
  // Gambar penuh diasingkan supaya senarai peralatan kekal pantas; "id" ialah id peralatan.
  Gambar: ['id', 'data'],
};

// Had satu sel Google Sheets ialah 50,000 aksara.
const HAD_GAMBAR = 48000;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Pinjaman Peralatan CoE - PPD Kunak')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Jalankan sekali dari editor untuk memberi kebenaran dan mencipta helaian. */
function persediaan() {
  denganKunci_(function () { Object.keys(HELAIAN).forEach(helaian_); });
  Logger.log('Siap. Google Sheets: ' + buku_().getUrl());
}

/* ---------- Fungsi yang dipanggil oleh Index.html ---------- */

function muatData(kata) {
  semakKata_(kata);
  return denganKunci_(semuaData_);
}

function simpanBorang(kata, id, borang) {
  semakKata_(kata);
  return denganKunci_(function () {
    const b = bersihBorang_(borang);
    const lain = bacaBorang_().filter(function (r) { return r.id !== id; });
    semakBorang_(b, lain);
    if (!b.no_permohonan) b.no_permohonan = noBaharu_(b.tarikh_permohonan, lain);

    const baris = Object.assign({}, b, {
      id: id || Utilities.getUuid(),
      senarai_peralatan: b.items.map(function (i, n) { return (n + 1) + '. ' + i.no_siri + ' - ' + i.keterangan; }).join('\n'),
      data_item: JSON.stringify(b.items),
      dikemas_kini: Utilities.formatDate(new Date(), ZON_MASA, 'yyyy-MM-dd HH:mm'),
    });
    tulis_('Pinjaman', baris, !!id);
    return Object.assign(semuaData_(), { id: baris.id });
  });
}

function padamBorang(kata, id) {
  semakKata_(kata);
  return denganKunci_(function () { padam_('Pinjaman', id); return semuaData_(); });
}

/** gambar: null = kekalkan, '' = buang, { besar, kecil } = gambar baharu (JPEG data URL). */
function simpanAlat(kata, id, alat, gambar) {
  semakKata_(kata);
  if (gambar) { semakGambar_(gambar.besar); semakGambar_(gambar.kecil); }
  return denganKunci_(function () {
    const a = ambil_(alat, MEDAN_ALAT);
    if (!a.no_siri || !a.keterangan) throw new Error('Sila isi no. siri dan keterangan aset.');
    if (['Baik', 'Rosak', 'Dilupuskan'].indexOf(a.keadaan) < 0) a.keadaan = 'Baik';
    const semua = baca_('Peralatan');
    const sama = semua.some(function (r) { return r.id !== id && siri_(r.no_siri) === siri_(a.no_siri); });
    if (sama) throw new Error('No. siri ini sudah ada dalam inventori.');
    const asal = semua.filter(function (r) { return r.id === id; })[0];
    a.id = id || Utilities.getUuid();
    a.gambar_kecil = gambar ? gambar.kecil : gambar === '' || !asal ? '' : asal.gambar_kecil;
    tulis_('Peralatan', a, !!id);
    if (gambar) tulis_('Gambar', { id: a.id, data: gambar.besar }, ada_('Gambar', a.id));
    else if (gambar === '' && ada_('Gambar', a.id)) padam_('Gambar', a.id);
    return semuaData_();
  });
}

function padamAlat(kata, id) {
  semakKata_(kata);
  return denganKunci_(function () {
    padam_('Peralatan', id);
    if (ada_('Gambar', id)) padam_('Gambar', id);
    return semuaData_();
  });
}

function ambilGambar(kata, id) {
  semakKata_(kata);
  return denganKunci_(function () {
    const g = baca_('Gambar').filter(function (r) { return r.id === id; })[0];
    return g ? g.data : '';
  });
}

/* ---------- Semakan ---------- */

function semakKata_(kata) {
  if (KATA_LALUAN && kata !== KATA_LALUAN) {
    if (kata) Utilities.sleep(1500);
    throw new Error('PERLU_KATA_LALUAN');
  }
}

function semakGambar_(g) {
  if (typeof g !== 'string' || g.length > HAD_GAMBAR || !/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(g)) {
    throw new Error('Gambar tidak sah atau terlalu besar.');
  }
}

function hariIni_() { return Utilities.formatDate(new Date(), ZON_MASA, 'yyyy-MM-dd'); }
function siri_(s) { return String(s).replace(/\s+/g, '').toUpperCase(); }

function ambil_(sumber, medan) {
  const hasil = {};
  medan.forEach(function (m) {
    const v = sumber && sumber[m];
    hasil[m] = v === null || v === undefined ? '' : String(v).trim();
    if (/^tarikh_|_tarikh$/.test(m) && hasil[m] && !/^\d{4}-\d{2}-\d{2}$/.test(hasil[m])) {
      throw new Error('Format tarikh tidak sah: ' + hasil[m]);
    }
  });
  return hasil;
}

function bersihBorang_(borang) {
  const b = ambil_(borang, MEDAN_BORANG);
  b.items = ((borang && borang.items) || []).map(function (i) { return ambil_(i, MEDAN_ITEM); });
  return b;
}

function semakBorang_(b, lain) {
  if (!b.nama_pemohon || !b.tujuan || !b.tarikh_permohonan) throw new Error('Sila isi nama pemohon, tujuan dan tarikh permohonan.');
  if (b.no_permohonan && lain.some(function (r) { return r.no_permohonan === b.no_permohonan; })) {
    throw new Error('No. Permohonan ini telah digunakan dalam borang lain.');
  }
  if (!b.items.length) throw new Error('Sila tambah sekurang-kurangnya satu peralatan.');

  const dilihat = {};
  b.items.forEach(function (i, n) {
    const awalan = 'Peralatan ' + (n + 1) + ': ';
    if (!i.no_siri || !i.keterangan || !i.tarikh_dipinjam || !i.tarikh_jangka) {
      throw new Error(awalan + 'sila isi no. siri, keterangan, tarikh dipinjam dan tarikh dijangka pulang.');
    }
    if (dilihat[siri_(i.no_siri)]) throw new Error(awalan + i.no_siri + ' disenaraikan dua kali.');
    dilihat[siri_(i.no_siri)] = true;
    if (i.tarikh_jangka < i.tarikh_dipinjam) throw new Error(awalan + 'tarikh dijangka pulang lebih awal daripada tarikh dipinjam.');
    if (i.tarikh_dipulangkan && i.tarikh_dipulangkan < i.tarikh_dipinjam) {
      throw new Error(awalan + 'tarikh dipulangkan lebih awal daripada tarikh dipinjam.');
    }
    const tindih = pertindihan_(i, lain);
    if (tindih) {
      throw new Error(awalan + i.no_siri + ' telah dipinjam atau dimohon oleh ' + tindih.nama_pemohon +
        ' (' + tindih.no_permohonan + ') dalam tempoh ini.');
    }
  });
}

/** Borang lain yang masih memegang aset yang sama dalam tempoh yang sama. */
function pertindihan_(item, lain) {
  const hari = hariIni_();
  const terbuka = function (i) { return i.kelulusan !== 'Tidak Diluluskan' && !i.tarikh_dipulangkan; };
  // Aset yang lewat dianggap masih di luar sehingga hari ini.
  const tamat = function (i) { return i.tarikh_jangka < hari ? hari : i.tarikh_jangka; };
  if (!terbuka(item)) return null;
  return lain.filter(function (b) {
    return b.items.some(function (o) {
      return terbuka(o) && siri_(o.no_siri) === siri_(item.no_siri) &&
        o.tarikh_dipinjam <= tamat(item) && item.tarikh_dipinjam <= tamat(o);
    });
  })[0] || null;
}

function noBaharu_(tarikh, lain) {
  const simpanan = PropertiesService.getScriptProperties();
  let n = Number(simpanan.getProperty('NO_AKHIR') || 0);
  let no;
  do {
    n++;
    no = 'COE/' + tarikh.slice(0, 4) + '/' + String(n).padStart(4, '0');
  } while (lain.some(function (r) { return r.no_permohonan === no; }));
  simpanan.setProperty('NO_AKHIR', String(n));
  return no;
}

/* ---------- Google Sheets ---------- */

function denganKunci_(kerja) {
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(20000)) throw new Error('Sistem sedang sibuk. Sila cuba lagi.');
  try {
    const hasil = kerja();
    SpreadsheetApp.flush();
    return hasil;
  } finally {
    kunci.releaseLock();
  }
}

/** Sheets tempat skrip ini dibuka, atau Sheets baharu jika skrip berdiri sendiri. */
function buku_() {
  const aktif = SpreadsheetApp.getActiveSpreadsheet();
  if (aktif) return aktif;
  const simpanan = PropertiesService.getScriptProperties();
  const id = simpanan.getProperty('ID_SHEETS');
  if (id) return SpreadsheetApp.openById(id);
  const baharu = SpreadsheetApp.create('Data Pinjaman Peralatan CoE');
  simpanan.setProperty('ID_SHEETS', baharu.getId());
  return baharu;
}

function helaian_(nama) {
  const buku = buku_();
  let h = buku.getSheetByName(nama);
  if (h) return lengkapLajur_(h, nama);
  h = buku.insertSheet(nama);
  h.getRange(1, 1, 1, HELAIAN[nama].length).setValues([HELAIAN[nama]]).setFontWeight('bold');
  h.setFrozenRows(1);
  if (nama === 'Peralatan') {
    // Peralatan awal, daripada contoh borang KEW.PA-9.
    [9, 10, 11, 13, 16, 17].forEach(function (n) {
      tulis_('Peralatan', {
        id: Utilities.getUuid(), no_siri: 'KPM/JPNSAB/X072/H/23/' + n,
        keterangan: 'Komputer Riba / Laptop Acer TMP216', pengeluar: 'ACER', keadaan: 'Baik', catatan: '',
      }, false);
    });
  }
  return h;
}

/** Menambah lajur baharu pada helaian yang dicipta oleh versi lama. */
function lengkapLajur_(h, nama) {
  const lebar = h.getLastColumn();
  const tajuk = h.getRange(1, 1, 1, lebar).getDisplayValues()[0];
  const kurang = HELAIAN[nama].filter(function (t) { return tajuk.indexOf(t) < 0; });
  if (kurang.length) {
    if (h.getMaxColumns() < lebar + kurang.length) h.insertColumnsAfter(h.getMaxColumns(), lebar + kurang.length - h.getMaxColumns());
    h.getRange(1, lebar + 1, 1, kurang.length).setValues([kurang]).setFontWeight('bold');
  }
  return h;
}

function ada_(nama, id) { return baca_(nama).some(function (r) { return r.id === id; }); }

function baca_(nama) {
  const nilai = helaian_(nama).getDataRange().getDisplayValues();
  const tajuk = nilai.shift();
  return nilai.map(function (baris) {
    const o = {};
    tajuk.forEach(function (t, x) { if (t) o[t] = baris[x]; });
    return o;
  }).filter(function (o) { return o.id; });
}

function cariBaris_(h, id) {
  const nilai = h.getDataRange().getDisplayValues();
  const lajur = nilai[0].indexOf('id');
  for (let n = 1; n < nilai.length; n++) if (nilai[n][lajur] === id) return n + 1;
  throw new Error('Rekod tidak dijumpai. Mungkin telah dipadam.');
}

function tulis_(nama, rekod, sediaAda) {
  const h = helaian_(nama);
  const lebar = h.getLastColumn();
  const tajuk = h.getRange(1, 1, 1, lebar).getDisplayValues()[0];
  let baris;
  if (sediaAda) {
    baris = cariBaris_(h, rekod.id);
  } else {
    baris = h.getLastRow() + 1;
    if (baris > h.getMaxRows()) h.insertRowAfter(h.getMaxRows());
  }
  // Tanda ' di depan memaksa teks, supaya tarikh tidak ditukar dan "=..." tidak menjadi formula.
  const nilai = tajuk.map(function (t) { return rekod[t] ? "'" + rekod[t] : ''; });
  h.getRange(baris, 1, 1, lebar).setValues([nilai]);
}

function padam_(nama, id) {
  const h = helaian_(nama);
  const baris = cariBaris_(h, id);
  // Sheets tidak membenarkan semua baris tidak beku dipadam.
  if (h.getMaxRows() <= 2) h.insertRowAfter(h.getMaxRows());
  h.deleteRow(baris);
}

function bacaBorang_() {
  return baca_('Pinjaman').map(function (r) {
    const b = { id: r.id };
    MEDAN_BORANG.forEach(function (m) { b[m] = r[m] || ''; });
    b.items = JSON.parse(r.data_item || '[]');
    return b;
  });
}

function semuaData_() {
  return {
    borang: bacaBorang_().reverse(),
    alat: baca_('Peralatan').sort(function (a, b) { return a.no_siri.localeCompare(b.no_siri, 'ms', { numeric: true }); }),
  };
}
