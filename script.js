// Website Desa Bojongmekar
document.documentElement.classList.add('js');
const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const tgl = t => t ? new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// Animasi muncul
const pengamat = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('tampil'); pengamat.unobserve(e.target); }
}), { threshold: 0.05 });
document.querySelectorAll('.reveal').forEach(e => pengamat.observe(e));

// Navigasi
const nav = $('#nav'), menu = $('#menu'), tombol = $('#tombolMenu'), atas = $('#keAtas');
function aturMenu(buka) {
  menu.classList.toggle('buka', buka); nav.classList.toggle('buka', buka);
  tombol.setAttribute('aria-expanded', buka);
}
tombol.onclick = () => aturMenu(!menu.classList.contains('buka'));
menu.onclick = e => { if (e.target.tagName === 'A') aturMenu(false); };
function saatGulir() {
  nav.classList.toggle('padat', scrollY > 40);
  atas.hidden = scrollY < 500;
  let kini = '';
  document.querySelectorAll('section').forEach(s => { if (s.getBoundingClientRect().top < 150) kini = s.id; });
  menu.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.hash === '#' + kini));
}
addEventListener('scroll', saatGulir, { passive: true }); saatGulir();
atas.onclick = () => scrollTo({ top: 0 });

// Tab sejarah
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
  document.querySelectorAll('[data-tab]').forEach(x => {
    x.setAttribute('aria-selected', x === b);
    document.getElementById(x.dataset.tab).hidden = x !== b;
  });
});

// Jendela pop-up
const modal = $('#modal'), isi = $('#modalIsi');
function buka(...node) { isi.replaceChildren(...node); modal.showModal(); modal.scrollTop = 0; }
$('.tutup').onclick = () => modal.close();
modal.onclick = e => { if (e.target === modal) modal.close(); };
document.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => {
  const img = el('img'); img.src = b.dataset.zoom; img.alt = b.querySelector('img').alt; buka(img);
});

// Berita (dibaca dari berita.json, diisi lewat admin.html)
let semua = [], tampil = 6;
function gambar(b, ikon = 'fa-newspaper') {
  if (!b.foto) { const k = el('span', 'gambar kosong'); k.innerHTML = `<i class="fa-solid ${ikon}"></i>`; return k; }
  const i = el('img', 'gambar'); i.src = b.foto; i.alt = b.judul; i.loading = 'lazy'; return i;
}
function gambarBerita() {
  const wadah = $('#daftarBerita');
  if (!semua.length) return wadah.replaceChildren(el('p', '', 'Belum ada berita.'));
  wadah.replaceChildren(...semua.slice(0, tampil).map(b => {
    const k = el('button', 'berita'); k.type = 'button';
    const t = el('div', 'teks');
    t.append(el('small', '', tgl(b.tanggal)), el('h3', '', b.judul), el('p', 'ringkas', b.isi));
    k.append(gambar(b), t);
    k.onclick = () => {
      const a = el('div', 'artikel');
      a.append(el('small', '', tgl(b.tanggal)), el('h2', '', b.judul), el('p', '', b.isi));
      buka(...(b.foto ? [gambar(b), a] : [a]));
    };
    return k;
  }));
  $('#lebih').hidden = semua.length <= tampil;
}
$('#lebih').onclick = () => { tampil += 6; gambarBerita(); };
fetch('berita.json', { cache: 'no-store' })
  .then(r => { if (!r.ok) throw 0; return r.json(); })
  .then(d => { semua = d.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '')); gambarBerita(); })
  .catch(() => $('#daftarBerita').replaceChildren(el('p', '', 'Berita belum bisa dimuat.')));

// Potensi desa (dibaca dari potensi.json, diisi lewat admin.html)
fetch('potensi.json', { cache: 'no-store' })
  .then(r => { if (!r.ok) throw 0; return r.json(); })
  .then(data => {
    const wadah = $('#daftarPotensi');
    if (!data.length) return wadah.replaceChildren(el('p', '', 'Belum ada data potensi.'));
    wadah.replaceChildren(...data.map(p => {
      const k = el('button', 'berita'); k.type = 'button';
      const t = el('div', 'teks');
      t.append(el('h3', '', p.judul), el('p', 'ringkas', p.isi));
      k.append(gambar(p, 'fa-seedling'), t);
      k.onclick = () => {
        const a = el('div', 'artikel');
        a.append(el('h2', '', p.judul), el('p', '', p.isi));
        buka(...(p.foto ? [gambar(p), a] : [a]));
      };
      return k;
    }));
  })
  .catch(() => $('#daftarPotensi').replaceChildren(el('p', '', 'Potensi desa belum bisa dimuat.')));
