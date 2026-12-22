// Halaman admin: menyimpan berita langsung ke repository GitHub.
// Ubah tiga baris ini bila nama akun, repository, atau folder berubah.
const PEMILIK = 'desabojongmekar';
const REPO = 'website-desa-bojongmekar';
const FOLDER = '';            // isi 'docs/' bila website berada di folder docs

const API = `https://api.github.com/repos/${PEMILIK}/${REPO}`;
const JENIS = {
  berita: { nama: 'Berita', tulis: 'Tulis Berita', judul: 'Judul', isi: 'Isi berita', tombol: 'Terbitkan' },
  potensi: { nama: 'Potensi', tulis: 'Tambah Potensi', judul: 'Nama potensi', isi: 'Keterangan', tombol: 'Tambahkan' }
};
let jenis = 'berita';
const berkas = () => jenis + '.json';
const $ = s => document.querySelector(s);
let token = '', cabang = '', daftar = [], ubahId = null, fotoBaru = null;

const pesan = t => { $('#status').textContent = t; };

async function gh(url, opsi = {}) {
  const r = await fetch(API + url, {
    ...opsi, cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' }
  });
  if (!r.ok) {
    const e = new Error({
      401: 'Kunci admin salah atau sudah kedaluwarsa.',
      403: 'Akses ditolak. Pastikan token punya izin Contents: Read and write.',
      404: 'Repository atau file tidak ditemukan. Periksa token dan pengaturan di admin.js.',
      409: 'Data sedang diubah dari tempat lain. Coba lagi.'
    }[r.status] || 'Gagal menghubungi GitHub (kode ' + r.status + ').');
    e.status = r.status; throw e;
  }
  return r.json();
}
const jalur = p => '/contents/' + FOLDER + p;
const keB64 = t => { let s = ''; new TextEncoder().encode(t).forEach(b => s += String.fromCharCode(b)); return btoa(s); };
const dariB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));

async function baca() {
  try {
    const f = await gh(jalur(berkas()) + '?ref=' + cabang);
    return { data: JSON.parse(dariB64(f.content)), sha: f.sha };
  } catch (e) { if (e.status === 404) return { data: [] }; throw e; }
}
// Selalu membaca versi terbaru sebelum menyimpan, agar berita admin lain tidak tertimpa
async function ubahData(fungsi, catatan) {
  for (let i = 0; ; i++) {
    const { data, sha } = await baca();
    const baru = fungsi(data);
    try {
      await gh(jalur(berkas()), { method: 'PUT', body: JSON.stringify({
        message: catatan, content: keB64(JSON.stringify(baru, null, 2)), sha, branch: cabang }) });
      daftar = baru; return;
    } catch (e) { if (e.status !== 409 || i >= 2) throw e; }
  }
}
async function hapusFoto(path) {
  if (!path || !/^(berita|potensi)\//.test(path)) return;
  try {
    const f = await gh(jalur(path) + '?ref=' + cabang);
    await gh(jalur(path), { method: 'DELETE', body: JSON.stringify({ message: 'Hapus foto', sha: f.sha, branch: cabang }) });
  } catch (e) { console.warn(e); }
}
// Foto dikecilkan agar website tetap cepat (data lokasi kamera juga ikut terbuang)
async function kecilkan(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

async function masuk() {
  pesan('Memeriksa kunci…');
  const repo = await gh('');
  if (!repo.permissions || !repo.permissions.push) throw new Error('Kunci ini tidak punya izin menulis.');
  cabang = repo.default_branch;
  daftar = (await baca()).data;
  $('#masuk').hidden = true; $('#panel').hidden = false;
  kosongkan(); tampilkan(); pesan('');
}
function tampilkan() {
  const urut = jenis === 'potensi' ? daftar : [...daftar].sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));
  $('#daftar').replaceChildren(...urut.map(b => {
    const li = document.createElement('li'), s = document.createElement('span');
    s.textContent = b.judul + (b.tanggal ? ' (' + b.tanggal + ')' : '');
    const u = document.createElement('button'); u.textContent = 'Ubah'; u.type = 'button';
    u.onclick = () => {
      kosongkan(); ubahId = b.id;
      $('#judul').value = b.judul; $('#tanggal').value = b.tanggal; $('#isi').value = b.isi;
      $('#judulForm').textContent = 'Ubah ' + JENIS[jenis].nama; $('#simpan').textContent = 'Simpan perubahan';
      $('#batal').hidden = false; $('#form').scrollIntoView();
    };
    const h = document.createElement('button'); h.textContent = 'Hapus'; h.type = 'button';
    h.onclick = () => jalankan(async () => {
      if (!confirm('Hapus "' + b.judul + '"?')) return;
      pesan('Menghapus…');
      await ubahData(d => d.filter(x => x.id !== b.id), 'Hapus ' + jenis + ': ' + b.judul);
      await hapusFoto(b.foto);
      if (ubahId === b.id) kosongkan();
      tampilkan(); pesan(JENIS[jenis].nama + ' dihapus. Website diperbarui dalam 1–2 menit.');
    });
    li.append(s, u, h); return li;
  }));
}
function kosongkan() {
  $('#form').reset(); ubahId = null; fotoBaru = null; $('#pratinjau').hidden = true;
  $('#tanggal').value = new Date().toLocaleDateString('sv-SE');
  const t = JENIS[jenis];
  $('#judulForm').textContent = t.tulis; $('#simpan').textContent = t.tombol;
  $('#labelJudul').textContent = t.judul; $('#labelIsi').textContent = t.isi; $('#judulDaftar').textContent = 'Daftar ' + t.nama;
  $('#barisTanggal').hidden = jenis !== 'berita'; $('#tanggal').required = jenis === 'berita'; $('#batal').hidden = true;
}
let sibuk = false;
async function jalankan(f) {
  if (sibuk) return;
  sibuk = true; document.querySelectorAll('button').forEach(b => b.disabled = true);
  try { await f(); } catch (e) { pesan(e.message); }
  sibuk = false; document.querySelectorAll('button').forEach(b => b.disabled = false);
}

$('#foto').onchange = async e => {
  fotoBaru = null; $('#pratinjau').hidden = true;
  if (!e.target.files[0]) return;
  try {
    fotoBaru = await kecilkan(e.target.files[0]);
    $('#pratinjau').src = fotoBaru; $('#pratinjau').hidden = false; pesan('');
  } catch { e.target.value = ''; pesan('Foto tidak bisa dibaca. Gunakan JPG atau PNG.'); }
};
$('#form').onsubmit = e => {
  e.preventDefault();
  jalankan(async () => {
    const id = ubahId || String(Date.now());
    const lama = daftar.find(x => x.id === id);
    const item = { id, judul: $('#judul').value.trim(), tanggal: jenis === 'berita' ? $('#tanggal').value : undefined, isi: $('#isi').value.trim(), foto: lama ? lama.foto : '' };
    pesan('Menyimpan…');
    if (fotoBaru) {
      item.foto = `${jenis}/${id}-${Date.now()}.jpg`;
      await gh(jalur(item.foto), { method: 'PUT', body: JSON.stringify({
        message: 'Foto ' + jenis + ': ' + item.judul, content: fotoBaru.split(',')[1], branch: cabang }) });
    }
    // Potensi tetap di posisinya; yang baru ditaruh di akhir
    await ubahData(d => jenis === 'berita' ? [item, ...d.filter(x => x.id !== id)]
      : d.some(x => x.id === id) ? d.map(x => x.id === id ? item : x) : [...d, item], JENIS[jenis].nama + ': ' + item.judul);
    if (fotoBaru && lama) await hapusFoto(lama.foto);
    kosongkan(); tampilkan();
    pesan('Berhasil disimpan! Perubahan muncul di website dalam 1–2 menit.');
  });
};
document.querySelectorAll('[data-jenis]').forEach(b => b.onclick = () => jalankan(async () => {
  const lama = jenis;
  jenis = b.dataset.jenis; pesan('Memuat…');
  try { daftar = (await baca()).data; } catch (e) { jenis = lama; throw e; }
  document.querySelectorAll('[data-jenis]').forEach(x => x.setAttribute('aria-pressed', x === b));
  kosongkan(); tampilkan(); pesan('');
}));
$('#batal').onclick = () => kosongkan();
$('#masuk').onsubmit = e => {
  e.preventDefault();
  token = $('#token').value.trim();
  jalankan(async () => {
    await masuk();
    ($('#ingat').checked ? localStorage : sessionStorage).setItem('kunciAdmin', token);
    $('#token').value = '';
  });
};
$('#keluar').onclick = () => { localStorage.removeItem('kunciAdmin'); sessionStorage.removeItem('kunciAdmin'); location.reload(); };
token = localStorage.getItem('kunciAdmin') || sessionStorage.getItem('kunciAdmin') || '';
if (token) jalankan(masuk);
