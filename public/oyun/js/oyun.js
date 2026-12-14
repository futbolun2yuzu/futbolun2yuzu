// Futbolun 2 Yüzü Menajer - oyun mantığı (v2: A-E lig piramidi + Yıldızlar Kupası)
// A Ligi (1 grup) · B (2) · C (4) · D (8) · E (16) = 31 grup, 558 kulüp. Yeni menajer E liginden başlar.
// Günde iki lig maçı (12:00 ve 21:00), kupa günlerinde 16:00'da kupa maçı. Bir sezon 17 gün.
// Bütün durum tek bir nesnede (D) tutulur; Depo katmanı onu kaydeder.
(function (kok) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./motor.js') : kok.Motor;
  const Filtre = typeof module !== 'undefined' && module.exports ? require('./filtre.js') : kok.Filtre;
  const Amblem = typeof module !== 'undefined' && module.exports ? require('./amblem.js') : kok.Amblem;
  const { rng, sinir, guc, takimGucu, ilk11, oyuncuUret, macOyna, fikstur } = M;

  const HAFTA_SAYISI = 34, GUN_SAYISI = 17, TAKIM = 18;
  const SEVIYE = ['A', 'B', 'C', 'D', 'E'];
  const GRUP_SAYI = [1, 2, 4, 8, 16];
  const ORTA = [72, 62.5, 57, 52, 47];          // seviyenin ortalama gücü
  const ARALIK = [[62, 79], [58, 67], [53, 61], [48, 56], [43, 51]];
  const F = [1, 0.42, 0.22, 0.12, 0.07];        // ekonomi çarpanı (gelir, ödül, bütçe)
  const KUPA_GUNLERI = [0, 2, 3, 5, 6, 8, 9, 11, 13, 15];
  const KUPA_TURLARI = ['Ön eleme', '1. tur', '2. tur', '3. tur', 'Son 64', 'Son 32', 'Son 16', 'Çeyrek final', 'Yarı final', 'Final'];
  const RENKLER = ['#0E1A21', '#1A1A1A', '#FFFFFF', '#E8E8E8', '#1B3A6B', '#0B3954', '#118AB2', '#4CC9F0', '#0E7C86', '#2A9D8F', '#2E7D32', '#7BC043', '#7A1E1E', '#C1121F', '#E85D04', '#F2A900', '#F5D76E', '#FFBA08', '#5B2C83', '#B388EB', '#E75480', '#A68A64', '#3E2C23', '#264653'];
  const yuvarla = (x, b = 1) => Math.round(x * 10 ** b) / 10 ** b;

  // ---------- Para ----------
  function deger(o) {
    if (o._d != null) return o._d;
    const g = guc(o);
    const etkin = o.yas <= 23 ? Math.max(g, (g + o.pot) / 2) : g;
    const taban = 0.5 * Math.pow(1.12, etkin - 55);
    const yasC = o.yas <= 21 ? 1.25 : o.yas <= 27 ? 1 : o.yas <= 30 ? 0.8 : o.yas <= 32 ? 0.55 : 0.3;
    return yuvarla(Math.max(0.02, taban * yasC), 2);
  }
  const maasHesapla = o => yuvarla(Math.max(0.004, deger(o) * 0.18), 3);
  function para(x) {
    if (x !== 0 && Math.abs(x) < 0.001) return Math.round(x * 1e6).toLocaleString('tr-TR') + ' ₺';
    const n = Math.abs(x) < 1 ? Math.round(x * 1000) : null;
    if (n !== null) return (n === 0 ? '0' : n.toLocaleString('tr-TR')) + ' bin ₺';
    return (Math.round(x * 10) / 10).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' M₺';
  }

  // ---------- Kulüp adları (kurgusal) ----------
  const AD_ON = ['Altın', 'Gümüş', 'Demir', 'Çelik', 'Mavi', 'Kızıl', 'Yeşil', 'Beyaz', 'Ak', 'Gök', 'Yıldız', 'Bakır', 'Tunç', 'Mor', 'Lacivert', 'Boz', 'Ateş', 'Buz', 'Rüzgâr', 'Şafak', 'Deniz', 'Bulut'];
  const AD_ARKA = ['Şahinler', 'Kurtlar', 'Atlılar', 'Dalga', 'Kale', 'Çınar', 'Meşale', 'Kalkan', 'Pusula', 'Yıldırım', 'Geyikler', 'Ayılar', 'Tilkiler', 'Kule', 'Ok', 'Doruk', 'Vadi', 'Pınar', 'Kıvılcım', 'Çığ', 'Martılar', 'Baykuşlar', 'Akıncılar', 'Kırlangıçlar'];
  const AD_SON = ['FK', 'SK', 'Spor', 'Gücü', 'Gençlik'];
  const KOYU = ['#1B3A6B', '#0B3954', '#0E7C86', '#2E7D32', '#7A1E1E', '#C1121F', '#5B2C83', '#264653', '#3E2C23', '#1A1A1A', '#E85D04', '#118AB2', '#2A9D8F'];
  const ACIK = ['#FFFFFF', '#E8E8E8', '#F5D76E', '#FFBA08', '#4CC9F0', '#7BC043', '#F2A900', '#B388EB', '#E75480'];
  const kisaltma = ad => { const w = ad.toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ0-9 ]/g, '').split(' ').filter(Boolean); return (w.length > 1 ? w[0][0] + w[1].slice(0, 2) : w[0].slice(0, 3)) || 'KUL'; };

  // aynı grupta / kulüpte aynı isimde iki oyuncu olmasın
  function tekilAd(o, set, tohum) {
    if (!set.has(o.ad)) { set.add(o.ad); return o; }
    const y = M.YB.find(x => x.ulke === o.ulke); const adH = y ? y.ad : M.TR_AD, soyH = y ? y.soy : M.TR_SOY;
    for (let i = 0; i < adH.length * soyH.length; i++) { const n = (tohum * 7 + i * 13) % (adH.length * soyH.length); const ad = adH[n % adH.length] + ' ' + soyH[Math.floor(n / adH.length)]; if (!set.has(ad)) { o.ad = ad; set.add(ad); return o; } }
    return o;
  }
  const grupAdlari = (D, gi) => { const s = new Set(); for (const id of D.gruplar[gi].takimlar) { const t = D.lig[id]; t.kadro.forEach(o => s.add(o.ad)); (t.altyapi || []).forEach(o => s.add(o.ad)); } return s; };
  const pazarAdlari = D => { const s = new Set(); D.pazar.forEach(a => s.add(a.oyuncu.ad)); return s; };

  const BOT_SABLON = M.KADRO_SABLON.filter((m, i) => !(i === 2 || i === 6)); // 22 kişilik kadro
  function kulupUret(r, id, seviye, ad, D) {
    const [lo, hi] = ARALIK[seviye]; const g = r.int(lo, hi);
    const kadro = BOT_SABLON.map((m, j) => oyuncuUret(r, m, g + (j % 3 === 2 ? -4 : 0) + r.int(-2, 2), ++D.sonId));
    const set = new Set(); kadro.forEach(o => tekilAd(o, set, o.id));
    const k = KOYU[r.int(0, KOYU.length - 1)];
    return { id, ad, kisa: kisaltma(ad), renk: [k, ACIK[r.int(0, ACIK.length - 1)]], amblem: Amblem.ANAHTARLAR[r.int(0, Amblem.ANAHTARLAR.length - 1)], guc: g, kadro, taktik: taktikSec(r, g, seviye) };
  }
  function taktikSec(r, g, seviye) {
    const rel = g - ORTA[seviye];
    const diz = r.pick(['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2']);
    const anlayis = rel >= 3 ? r.pick(['Hücum', 'Dengeli', 'Hücum']) : rel <= -3 ? r.pick(['Savunma', 'Dengeli']) : r.pick(['Hücum', 'Dengeli', 'Savunma']);
    return { dizilis: diz, anlayis, pres: r.pick(['Yüksek', 'Orta', 'Orta', 'Düşük']) };
  }
  const butceHesapla = (seviye, g) => yuvarla(F[seviye] * Math.max(14, 46 + (g - ORTA[seviye]) * 2.6), 2);
  const grupAdi = g => g.seviye === 0 ? 'A Ligi' : `${SEVIYE[g.seviye]} Ligi ${g.no}. Grup`;

  // ---------- Takvim ----------
  function takvimUret() {
    const t = [];
    for (let d = 0; d < GUN_SAYISI; d++) {
      t.push({ gun: d, saat: '12:00', tip: 'lig', hafta: 2 * d });
      const kt = KUPA_GUNLERI.indexOf(d); if (kt >= 0) t.push({ gun: d, saat: '16:00', tip: 'kupa', tur: kt });
      t.push({ gun: d, saat: '21:00', tip: 'lig', hafta: 2 * d + 1 });
    }
    return t;
  }

  // ---------- Kolay erişim (kaydedilmeyen kısayollar) ----------
  // her menajerin kendi durumu kulübünün içinde (t.u) tutulur; D.izlenen gibi alanlar o anki menajerin (D.benim) verisine yönlenir
  const UALAN = ['izlenen', 'bildirim', 'finans', 'antrenman', 'antrenmanRapor', 'sponsor', 'sponsorTeklif', 'gencAdaylar', 'gencAramaGun', 'emekliler', 'sezonOzet', 'gecmis', 'onay', 'rehber'];
  const uYeni = () => ({ izlenen: {}, bildirim: [], finans: [], antrenman: { odak: 'Dengeli', yogunluk: 'Normal', asistan: true, bireysel: [] }, antrenmanRapor: null, sponsor: null, sponsorTeklif: null, gencAdaylar: [], gencAramaGun: null, emekliler: [], sezonOzet: null, gecmis: [], onay: null, rehber: false });
  const insanlar = D => D.lig.filter(t => t && t.insan && t.u);
  function herInsan(D, fn) { const e = D.benim; for (const t of insanlar(D)) { D.benim = t.id; fn(t); } D.benim = e; }
  function bildirT(D, id, ...a) { if (!D.lig[id] || !D.lig[id].u) return; const e = D.benim; D.benim = id; bildir(D, ...a); D.benim = e; }
  function hazirla(D) {
    // v2 tek oyunculu kayıtları yeni yapıya taşı (online görünümde sunucu bunları zaten yapmıştır)
    if (!D.online) {
    const ben = D.benim != null ? D.lig[D.benim] : null;
    if (ben && !ben.u) {
      ben.u = uYeni();
      for (const k of UALAN) { const d = Object.getOwnPropertyDescriptor(D, k); if (d && 'value' in d) { if (d.value !== undefined && d.value !== null) ben.u[k] = d.value; delete D[k]; } }
      ben.u.gecmis = (D.sampiyonlar || []).filter(x => x.grup).map(x => ({ sezon: x.sezon, a: x.a, kupa: x.kupa, grup: x.grup, benimSira: x.benimSira, durum: x.durum }));
    }
    }
    for (const k of UALAN) Object.defineProperty(D, k, { get: () => { const t = D.benim != null && D.lig[D.benim]; return t && t.u ? t.u[k] : undefined; }, set: v => { const t = D.lig[D.benim]; if (t && t.u) t.u[k] = v; }, enumerable: false, configurable: true });
    if (!D.online) {
    const ben = D.benim != null ? D.lig[D.benim] : null;
    for (const a of (D.pazar || [])) if (!a.teklif) { a.teklif = {}; if (a.benimMax > 0 && D.benim != null) a.teklif[D.benim] = a.benimMax; delete a.benimMax; }
    if (D.kupa && D.kupa.benim) { if (ben && ben.u) ben.u.kupaTam = D.kupa.benim; delete D.kupa.benim; delete D.kupa.elendi; }
    if (D.kupa && D.kupa.tam) { for (const id in D.kupa.tam) if (D.lig[id] && D.lig[id].u) D.lig[id].u.kupaTam = D.kupa.tam[id]; delete D.kupa.tam; }
    if (D.lig[0] && !D.lig[0].tesis) { const r = rng(D.seed + 99); D.lig.forEach(t => kulupKur(r, t)); }
    if (D.lig[0] && D.lig[0].kadro[0] && D.lig[0].kadro[0].sozlesme == null) { for (const t of D.lig) for (const o of t.kadro) { o.sozlesme = D.sezonNo + (o.id % 4); if (o.moral == null) o.moral = 70; } }
    herInsan(D, t => { if (!t.u.sponsorTeklif) sponsorTeklifleri(D); if (!t.u.gecmis) t.u.gecmis = []; });
    D.serbestHavuz = D.serbestHavuz || [];
    }
    const tanim = (ad, get) => Object.defineProperty(D, ad, { get, enumerable: false, configurable: true });
    tanim('grup', () => D.gruplar[D.lig[D.benim].grup]);
    tanim('fikstur', () => D.gruplar[D.lig[D.benim].grup].fikstur);
    tanim('sonuclar', () => D.gruplar[D.lig[D.benim].grup].sonuclar);
    tanim('hafta', () => D.gruplar[D.lig[D.benim].grup].sonuclar.length);
    tanim('gun', () => D.slot < D.takvim.length ? D.takvim[D.slot].gun : GUN_SAYISI);
    return D;
  }

  // ---------- Yeni oyun ----------
  function yeniOyun(seed, kimlik) {
    const r = rng(seed);
    const D = { v: 2, seed, sezonNo: 1, slot: 0, benim: 0, sonId: 0, lig: [], gruplar: [], takvim: takvimUret(), kupa: null,
      izlenen: {}, pazar: [], transferler: [], finans: [], bildirim: [], sampiyonlar: [], emekliler: [], sezonBitti: false, sezonOzet: null };
    // A Ligi: motorun 18 kulübü
    const a = M.ligUret(seed);
    for (const t of a) { for (const o of t.kadro) D.sonId = Math.max(D.sonId, o.id); const set = new Set(); t.kadro.forEach(o => tekilAd(o, set, o.id)); }
    a.forEach((t, i) => { t.id = i; t.amblem = Amblem.ANAHTARLAR[i % Amblem.ANAHTARLAR.length]; D.lig.push(t); });
    // B-E: üretilmiş kurgusal kulüpler
    const adlar = new Set(D.lig.map(t => t.ad));
    const yeniAd = () => { for (;;) { const w = `${r.pick(AD_ON)} ${r.pick(AD_ARKA)}`; const son = r.pick(AD_SON); const ad = `${w} ${son}`; if (!adlar.has(ad) && ![...adlar].some(x => x.startsWith(w))) { adlar.add(ad); return ad; } if (adlar.size > 520 && !adlar.has(ad)) { adlar.add(ad); return ad; } } };
    let id = 0;
    for (let L = 0; L < 5; L++) for (let no = 1; no <= GRUP_SAYI[L]; no++) {
      const g = { id: D.gruplar.length, seviye: L, no, takimlar: [], fikstur: [], sonuclar: [] };
      for (let i = 0; i < TAKIM; i++) {
        let t;
        if (L === 0) t = D.lig[id]; else { t = kulupUret(r, id, L, yeniAd(), D); D.lig.push(t); }
        t.seviye = L; t.grup = g.id; g.takimlar.push(t.id); id++;
      }
      D.gruplar.push(g);
    }
    for (const t of D.lig) {
      t.butce = butceHesapla(t.seviye, t.guc);
      t.talimat = { dk: 70, onde: 'Savunma', geride: 'Hücum', degisiklik: 60 };
      t.secilen = null; t.altyapi = []; t.antrenman = 'Dengeli'; t.insan = false; kulupKur(r, t);
      for (const o of t.kadro) { o.maas = maasHesapla(o); o.kk = { mac: 0, gol: 0, asist: 0 }; o.katilis = 1; o.kariyer.asist = o.kariyer.asist || 0; o.moral = 70; o.sozlesme = 1 + r.int(0, 3); }
    }
    for (const gr of D.gruplar) fiksturKur(D, gr);
    D.benim = null;
    hazirla(D);
    ekipPazariYenile(D);
    kupaBaslat(D);
    pazarYenile(D);
    // tek oyunculu sürüm: menajer E Ligi'nde bir kulübü devralır (online sürümde dünya boş kurulur, üyeler sonradan katılır)
    if (kimlik !== null) { const r2 = kulupDevral(D, kimlik || null, seed * 7 + 1); if (!r2.ok) throw new Error(r2.mesaj); }
    return D;
  }
  // yeni menajer: E Ligi'nde rastgele boş bir kulübü devralır
  // önce menajerlerin çok olduğu E grubu (birbirinizle oynayın), eşitse rastgele
  function devralinacakKulup(hafif, tohum) {
    const r = rng(tohum || 1);
    const say = {}; for (const t of hafif) if (t.insan && t.seviye === 4) say[t.grup] = (say[t.grup] || 0) + 1;
    const bos = hafif.filter(t => t.seviye === 4 && !t.insan); if (!bos.length) return null;
    const enCok = Math.max(...bos.map(t => say[t.grup] || 0));
    const aday = bos.filter(t => (say[t.grup] || 0) === enCok);
    return aday[r.int(0, aday.length - 1)].id;
  }
  function kulupDevral(D, kimlik, tohum, secilenId) {
    const r = rng(tohum != null ? tohum : D.seed * 13 + D.sonId);
    const id = secilenId != null ? secilenId : devralinacakKulup(D.lig.map(t => ({ id: t.id, seviye: t.seviye, grup: t.grup, insan: !!t.insan })), tohum);
    if (id == null) return { ok: false, mesaj: "E Ligi'nde boş kulüp kalmadı." };
    const t = D.lig[id]; if (!t || t.insan || !t.kadro) return { ok: false, mesaj: 'Kulüp alınamadı, tekrar dene.' };
    if (kimlik) { const c = kimlikKontrol(D, kimlik, t.id); if (!c.ok) return c; Object.assign(t, c.kimlik); }
    t.insan = true; t.u = uYeni(); t.kaptan = null; t.secilen = null;
    t.kadro.forEach(o => { o.sozlesme = Math.max(o.sozlesme || 0, D.sezonNo + 1 + r.int(0, 2)); }); // ilk sezon kimse elinden kaçmasın
    D.pazar = D.pazar.filter(a => a.satici !== t.id);
    const e = D.benim; D.benim = t.id;
    // yeni menajer kulübün geçmiş maçlarını tek tek açmak zorunda kalmasın: sadece son oynanan maç gizli kalsın
    try { const once = benimMaclar(D); for (const x of once.slice(0, -1)) t.u.izlenen[x.anahtar] = true; } catch (err) { /* dünya henüz hazır değilse geç */ }
    sponsorTeklifleri(D);
    bildir(D, `${t.ad} kuruldu! Grubun: ${grupAdi(D.gruplar[t.grup])}. Her sezon gruptaki ilk 2 takım bir üst lige çıkar. Hedef: A Ligi.`, 'bilgi');
    if (e != null && D.lig[e] && D.lig[e].insan) D.benim = e;
    return { ok: true, id: t.id, mesaj: `${t.ad} kuruldu.` };
  }
  function fiksturKur(D, g) {
    const fk = fikstur(TAKIM, D.seed + D.sezonNo * 11 + g.id * 101);
    g.fikstur = fk.map(h => h.map(([e, d]) => [g.takimlar[e], g.takimlar[d]]));
    g.sonuclar = [];
  }
  // kulüp kimliği: ad, kısaltma, renkler, amblem (küfür ve gerçek kulüp adı denetimiyle)
  function kimlikKontrol(D, k, haricId) {
    const kullanilan = D ? D.lig.filter(t => t.id !== haricId).map(t => t.ad) : [];
    const a = Filtre.kontrol(k.ad, { kullanilan }); if (!a.ok) return a;
    const kisa = String(k.kisa || kisaltma(a.ad)).toLocaleUpperCase('tr').replace(/\s/g, '');
    if (!/^[A-ZÇĞİÖŞÜ0-9]{2,4}$/.test(kisa)) return { ok: false, mesaj: 'Kısaltma 2-4 harf olmalı.' };
    const b = Filtre.kontrol(kisa + ' kisa', { min: 2 }); if (!b.ok) return { ok: false, mesaj: 'Bu kısaltma uygun değil.' };
    const renk = (k.renk || []).slice(0, 2);
    if (renk.length !== 2 || !renk.every(c => /^#[0-9A-Fa-f]{6}$/.test(c))) return { ok: false, mesaj: 'İki renk seçmelisin.' };
    if (renk[0].toLowerCase() === renk[1].toLowerCase()) return { ok: false, mesaj: 'İki farklı renk seç.' };
    if (!Amblem.A[k.amblem]) return { ok: false, mesaj: 'Bir amblem seç.' };
    return { ok: true, kimlik: { ad: a.ad, kisa, renk, amblem: k.amblem } };
  }
  function kimlikUygula(D, t, k) { const c = kimlikKontrol(D, k, t.id); if (!c.ok) return c; Object.assign(t, c.kimlik); return { ok: true, mesaj: 'Kulüp kimliği kaydedildi.' }; }
  function kimlikGuncelle(D, k) { return kimlikUygula(D, D.lig[D.benim], k); }

  function bildir(D, metin, tip, ekstra) { D.bildirim.unshift({ sezon: D.sezonNo, gun: D.gun, metin, tip, okundu: false, ...ekstra }); D.bildirim = D.bildirim.slice(0, 50); }
  function finansKaydi(D, takimId, aciklama, tutar) {
    const t = D.lig[takimId]; t.butce = yuvarla(t.butce + tutar, 3);
    if (t.insan && t.u) { t.u.finans.unshift({ sezon: D.sezonNo, gun: D.gun, aciklama, tutar: yuvarla(tutar, 3) }); if (t.u.finans.length > 80) t.u.finans.length = 80; }
  }
  const macAnahtari = (D, h, k, s) => `${s || D.sezonNo}-${h}-${k}`;
  const kupaAnahtari = (D, t, s) => `${s || D.sezonNo}-k${t}`;

  // ---------- Açık artırma ----------
  const MEVKI_HAVUZ = ['KL', 'STP', 'STP', 'SĞB', 'SLB', 'DOS', 'MO', 'OOS', 'SĞK', 'SLK', 'SNT', 'SNT'];
  function aiIlgi(D, r, o, baslangic, haric) {
    const dg = deger(o), ilgi = [], go = guc(o);
    for (const t of D.lig) {
      if (t.insan || t.id === haric || t.kadro.length >= 28 || t.butce < dg * 0.7) continue;
      const firsat = baslangic <= dg * 0.8 && t.kadro.length < 25;
      const p = r();
      if (p > 0.012) continue; // kulüplerin küçük bir kısmı bakar
      const ayni = t.kadro.filter(x => x.mevki === o.mevki).map(x => guc(x)).sort((a, b) => b - a);
      const ihtiyac = (ayni[0] || 0) < go + 2 || ayni.length < 2;
      if (ihtiyac && p < 0.008 || firsat && p < 0.004) {
        const max = yuvarla(Math.min(t.butce * 0.45, dg * (0.75 + r() * 0.55)), 2);
        if (max >= baslangic) ilgi.push({ kulup: t.id, max });
      }
    }
    return ilgi.sort((a, b) => b.max - a.max).slice(0, 4);
  }
  const satistaMi = (D, id) => D.pazar.some(a => a.oyuncu.id === id);
  function pazarYenile(D) {
    const r = rng(D.seed * 31 + D.sezonNo * 997 + D.slot * 13 + 5);
    const kap = D.gun; // bu günün 21:00 maçından önce kapanır
    // 1) yapay zekâ kulüpleri yedek oyuncularını satışa çıkarır
    for (let i = 0, deneme = 0; i < 8 && deneme < 60; deneme++) {
      const t = D.lig[r.int(0, D.lig.length - 1)];
      if (t.insan || t.kadro.length <= 20) continue;
      const ilk = new Set(ilk11(t).dizilis.map(x => x.o.id));
      const ad = t.kadro.filter(o => !ilk.has(o.id) && !satistaMi(D, o.id) && !(o.geldi && D.sezonNo * 100 + D.gun - o.geldi < 3) && (o.mevki !== 'KL' || t.kadro.filter(x => x.mevki === 'KL').length > 2));
      if (!ad.length) continue;
      const o = ad[r.int(0, ad.length - 1)];
      const dg = deger(o), bas = yuvarla(Math.max(0.01, dg * (0.5 + r() * 0.3)), 2);
      D.pazar.push({ id: 'A' + o.id + '-' + D.sezonNo + '-' + D.slot, oyuncu: o, satici: t.id, baslangic: bas, deger: dg, ai: aiIlgi(D, r, o, bas, t.id), teklif: {}, kapanis: kap });
      i++;
    }
    // 2) sözleşmesi bitip boşta kalanlar ve yeni serbest oyuncular (her seviyeden)
    const set = pazarAdlari(D);
    const havuz = D.serbestHavuz || [];
    for (let i = 0; i < 2 && havuz.length; i++) { const o = havuz.splice(r.int(0, havuz.length - 1), 1)[0]; if (set.has(o.ad)) continue; set.add(o.ad); const dg = deger(o), bas = yuvarla(Math.max(0.01, dg * 0.5), 2); D.pazar.push({ id: 'A' + o.id + '-s' + D.sezonNo + '-' + D.slot, oyuncu: o, satici: null, baslangic: bas, deger: dg, ai: aiIlgi(D, r, o, bas, null), teklif: {}, kapanis: kap }); }
    for (let i = 0; i < 6; i++) {
      const x = r(); const L = x < 0.1 ? 0 : x < 0.25 ? 1 : x < 0.45 ? 2 : x < 0.7 ? 3 : 4;
      const mevki = r.pick(MEVKI_HAVUZ);
      const yas = r() < 0.3 ? r.int(17, 20) : r.int(21, 33);
      const o = tekilAd(oyuncuUret(r, mevki, Math.round(r.normal(ORTA[L], 4)), ++D.sonId, { yas }), set, D.sonId);
      o.maas = yuvarla(maasHesapla(o) * (0.95 + r() * 0.2), 3); o.kk = { mac: 0, gol: 0, asist: 0 }; o.kariyer.asist = 0;
      const dg = deger(o), bas = yuvarla(Math.max(0.01, dg * 0.55), 2);
      D.pazar.push({ id: 'A' + o.id, oyuncu: o, satici: null, baslangic: bas, deger: dg, ai: aiIlgi(D, r, o, bas, null), teklif: {}, kapanis: kap });
    }
  }
  const adim = f => f < 0.2 ? 0.01 : f < 2 ? 0.05 : f < 10 ? 0.2 : 0.5;
  function artirmaDurumu(D, a) {
    if (a._d) return a._d;
    const teklifler = (a.ai || []).map(x => ({ kulup: x.kulup, max: x.max })).filter(x => x.max >= a.baslangic);
    for (const k in (a.teklif || {})) if (a.teklif[k] >= a.baslangic) teklifler.push({ kulup: +k, max: a.teklif[k], insan: 1 });
    teklifler.sort((x, y) => y.max - x.max || (y.insan || 0) - (x.insan || 0));
    if (!teklifler.length) return { fiyat: a.baslangic, lider: null, teklifSayisi: 0 };
    const ikinci = teklifler[1] ? teklifler[1].max : a.baslangic - adim(a.baslangic);
    const fiyat = yuvarla(Math.min(teklifler[0].max, Math.max(a.baslangic, ikinci + adim(ikinci))), 2);
    return { fiyat, lider: teklifler[0].kulup, teklifSayisi: teklifler.length };
  }
  const benimMax = (D, a) => (a.teklif && a.teklif[D.benim]) || 0;
  function rezerve(D, haric) { return D.pazar.filter(a => a.id !== haric && benimMax(D, a) > 0).reduce((t, a) => t + benimMax(D, a), 0); }
  function teklifVer(D, aId, max) {
    const a = D.pazar.find(x => x.id === aId); if (!a) return { ok: false, mesaj: 'Açık artırma bulunamadı.' };
    if (a.satici === D.benim) return { ok: false, mesaj: 'Kendi oyuncuna teklif veremezsin.' };
    max = yuvarla(+max, 3);
    if (!(max >= a.baslangic)) return { ok: false, mesaj: `En az ${para(a.baslangic)} teklif vermelisin.` };
    if (max < benimMax(D, a)) return { ok: false, mesaj: 'Üst limitini düşüremezsin.' };
    const t = D.lig[D.benim];
    if (max + rezerve(D, aId) > t.butce) return { ok: false, mesaj: `Bütçen yetmiyor. Diğer tekliflerinle birlikte en fazla ${para(Math.max(0, t.butce - rezerve(D, aId)))} verebilirsin.` };
    if (t.kadro.length >= 30) return { ok: false, mesaj: 'Kadron dolu (30 oyuncu). Önce oyuncu sat.' };
    (a.teklif || (a.teklif = {}))[D.benim] = max;
    const d = artirmaDurumu(D, a);
    return { ok: true, mesaj: d.lider === D.benim ? `En yüksek teklif sende. Şu anki fiyat ${para(d.fiyat)}.` : `Başka bir kulübün üst limiti daha yüksek. Fiyat ${para(d.fiyat)} oldu.` };
  }
  function transferKaydi(D, o, kimden, kime, fiyat, tip) {
    if (kimden != null) gecmisKapat(D, o, kimden);
    const k = { sezon: D.sezonNo, gun: D.gun, oid: o.id, ad: o.ad, mevki: o.mevki, yas: o.yas, guc: guc(o), kimden, kime, fiyat: yuvarla(fiyat, 3), tip };
    D.transferler.unshift(k);
    D.transferler = D.transferler.slice(0, 600);
    // her kulübün kendi geçmişi (sezonlar boyunca kalır)
    for (const id of [kimden, kime]) { const t = id != null ? D.lig[id] : null; if (t) t.tg = trBirlestir([k], transferGecmisi(D, id)); }
  }
  function kadrodanCikar(t, o) { t.kadro = t.kadro.filter(x => x !== o); if (t.secilen) t.secilen = t.secilen.map(x => x === o.id ? null : x); }
  function aiTamamla(D) { const r = rng(D.seed * 5 + D.slot * 17 + D.sezonNo); for (const a of D.pazar) if (a.ai == null) a.ai = aiIlgi(D, r, a.oyuncu, a.baslangic, a.satici); }
  function pazarKapat(D, hepsi) {
    aiTamamla(D);
    for (const a of D.pazar.filter(x => hepsi || x.kapanis <= D.gun)) {
      const sat = a.satici != null ? D.lig[a.satici] : null;
      // online dünyada artırmadaki oyuncu kadrodakinin kopyasıdır: kimlikle eşleştir
      const o = sat ? sat.kadro.find(x => x.id === a.oyuncu.id) : a.oyuncu;
      if (!o) continue;
      const d = artirmaDurumu(D, a);
      const t = d.lider != null ? D.lig[d.lider] : null;
      if (!t || t.butce < d.fiyat || t.kadro.length >= 30) {
        if (sat && sat.insan) bildirT(D, sat.id, `${o.ad} için açık artırmada teklif gelmedi. Oyuncu kadronda kalıyor.`, 'transfer');
        continue;
      }
      if (sat) { kadrodanCikar(sat, o); finansKaydi(D, sat.id, `Satış: ${o.ad}`, d.fiyat); }
      o.kk = { mac: 0, gol: 0, asist: 0 }; o.katilis = D.sezonNo; o.geldi = D.sezonNo * 100 + D.gun; o.moral = 75; sozlesmeVer(D, o, t.insan ? 3 : 1 + (o.id % 3));
      t.kadro.push(o); finansKaydi(D, t.id, `Transfer: ${o.ad}`, -d.fiyat);
      transferKaydi(D, o, sat ? sat.id : null, t.id, d.fiyat, 'artirma');
      if (t.insan) bildirT(D, t.id, `${o.ad} (${o.mevki}, ${o.yas}) ${para(d.fiyat)} karşılığında kadrona katıldı!`, 'transfer');
      if (sat && sat.insan) bildirT(D, sat.id, `${o.ad} açık artırmada ${t.ad} kulübüne ${para(d.fiyat)} karşılığında satıldı.`, 'transfer');
      for (const k in (a.teklif || {})) if (+k !== t.id) bildirT(D, +k, `${o.ad} için yarışı kaybettin. ${t.ad} ${para(d.fiyat)} ödedi.`, 'transfer');
      if (!t.insan && t.kadro.length > 27) {
        const zayif = t.kadro.filter(x => x.mevki !== 'KL' && !satistaMi(D, x.id)).sort((x, y) => deger(x) - deger(y))[0];
        if (zayif) { kadrodanCikar(t, zayif); transferKaydi(D, zayif, t.id, null, 0, 'serbest'); }
      }
    }
    D.pazar = D.pazar.filter(x => !hepsi && x.kapanis > D.gun);
  }
  function satisKontrol(D, o) {
    const t = D.lig[D.benim];
    const kalan = t.kadro.filter(x => x !== o && !D.pazar.some(a => a.satici === D.benim && a.oyuncu.id === x.id));
    if (kalan.length < 18) return 'Kadron en az 18 oyuncu olmalı (satıştakiler hariç).';
    if (o.mevki === 'KL' && kalan.filter(x => x.mevki === 'KL').length < 2) return 'Kadronda en az 2 kaleci kalmalı.';
    return null;
  }
  function satisaCikar(D, id, fiyat) {
    const t = D.lig[D.benim]; const o = t.kadro.find(x => x.id === id);
    if (!o) return { ok: false, mesaj: 'Oyuncu bulunamadı.' };
    if (satistaMi(D, id)) return { ok: false, mesaj: 'Bu oyuncu zaten satışta.' };
    if (D.sezonBitti) return { ok: false, mesaj: 'Sezon arasında açık artırma açılamaz. Yeni sezonu başlat.' };
    fiyat = yuvarla(+fiyat, 3);
    if (!(fiyat >= 0.01)) return { ok: false, mesaj: 'Başlangıç fiyatı en az 10 bin ₺ olmalı.' };
    const hata = satisKontrol(D, o); if (hata) return { ok: false, mesaj: hata };
    const r = rng(D.seed * 3 + id * 101 + D.slot * 7 + D.sezonNo);
    D.pazar.push({ id: 'B' + o.id + '-' + D.sezonNo + '-' + D.slot, oyuncu: o, satici: D.benim, baslangic: fiyat, deger: deger(o), ai: aiIlgi(D, r, o, fiyat, D.benim), teklif: {}, kapanis: D.gun });
    return { ok: true, mesaj: `${o.ad} ${para(fiyat)} başlangıç fiyatıyla açık artırmaya çıktı. Bugünkü 21:00 maçından önce kapanır.` };
  }
  function satistanCek(D, aId) {
    const a = D.pazar.find(x => x.id === aId && x.satici === D.benim);
    if (!a) return { ok: false, mesaj: 'Açık artırma bulunamadı.' };
    if (artirmaDurumu(D, a).teklifSayisi) return { ok: false, mesaj: 'Teklif gelmiş bir oyuncuyu satıştan çekemezsin.' };
    D.pazar = D.pazar.filter(x => x !== a);
    return { ok: true, mesaj: `${a.oyuncu.ad} satıştan çekildi.` };
  }
  function oyuncuSat(D, id) {
    const t = D.lig[D.benim]; const o = t.kadro.find(x => x.id === id);
    if (!o) return { ok: false, mesaj: 'Oyuncu bulunamadı.' };
    if (satistaMi(D, id)) return { ok: false, mesaj: 'Bu oyuncu açık artırmada. Önce satıştan çek.' };
    const hata = satisKontrol(D, o); if (hata) return { ok: false, mesaj: hata };
    const tutar = yuvarla(deger(o) * 0.7, 3);
    kadrodanCikar(t, o);
    finansKaydi(D, D.benim, `Satış: ${o.ad}`, tutar);
    transferKaydi(D, o, D.benim, null, tutar, 'oyuna');
    return { ok: true, mesaj: `${o.ad} ${para(tutar)} karşılığında satıldı.` };
  }
  const TG_SINIR = 80;
  // oyuncu kariyeri: her sezon, her kulüp için ayrı satır (s: sezon, t: kulüp, m/g/a: maç/gol/asist, p: puan toplamı)
  function gecmisAcik(D, o) {
    const once = (o.gecmis || []).filter(x => x.s === D.sezonNo).reduce((t, x) => ({ m: t.m + x.m, g: t.g + x.g, a: t.a + x.a, p: t.p + x.p }), { m: 0, g: 0, a: 0, p: 0 });
    const z = o.sezon || {};
    return { s: D.sezonNo, m: Math.max(0, (z.mac || 0) - once.m), g: Math.max(0, (z.gol || 0) - once.g), a: Math.max(0, (z.asist || 0) - once.a), p: Math.max(0, yuvarla((z.puanTop || 0) - once.p, 2)) };
  }
  function gecmisKapat(D, o, takimId) {
    const x = gecmisAcik(D, o); if (!x.m) return;
    o.gecmis = [...(o.gecmis || []), { ...x, t: takimId }].slice(-24);
  }
  // kartta gösterilecek satırlar: yeniden eskiye, bu sezonki açık satır dahil
  function oyuncuGecmisi(D, o, takimId) {
    const satirlar = [...(o.gecmis || [])];
    if (takimId != null) { const x = gecmisAcik(D, o); satirlar.push({ ...x, t: takimId, simdi: true }); }
    return satirlar.reverse();
  }
  const trAnahtar = x => [x.sezon, x.gun, x.ad, x.kimden, x.kime, x.tip].join('|');
  // kulübün kendi kaydı + genel listede olup kendi kaydında olmayanlar (yeniden eskiye)
  function trBirlestir(a, b) {
    const gor = new Set(), out = [];
    for (const x of [...a, ...b]) { const k = trAnahtar(x); if (!gor.has(k)) { gor.add(k); out.push(x); } }
    return out.sort((x, y) => (y.sezon - x.sezon) || (y.gun - x.gun)).slice(0, TG_SINIR);
  }
  const transferGecmisi = (D, takimId) => {
    const genel = (D.transferler || []).filter(x => takimId == null || x.kimden === takimId || x.kime === takimId);
    if (takimId == null) return genel;
    const t = D.lig[takimId];
    return trBirlestir((t && t.tg) || [], genel);
  };
  // kulüp geçmişlerini genel listeyle tamamla (eksikleri ekler, hiçbir kaydı silmez)
  function transferGecmisiKur(D) {
    for (const t of D.lig) if (t) t.tg = trBirlestir(t.tg || [], D.transferler.filter(x => x.kimden === t.id || x.kime === t.id));
  }

  // ---------- Tesisler ----------
  // Her tesis 1-20. seviye. Yükseltmek pahalı ve zaman alır, her seviye bakım gideri getirir; her tesisin oyuna gerçek bir etkisi var.
  const TESIS = {
    stadyum: { ad: 'Stadyum', acik: 'Kapasite ve bilet geliri' },
    yiyecek: { ad: 'Yiyecek-içecek alanları', acik: 'İç saha maçlarında ek gelir' },
    magaza: { ad: 'Taraftar mağazası', acik: 'Her gün forma ve ürün satış geliri' },
    antrenman: { ad: 'Antrenman tesisi', acik: 'Antrenmanlarda oyuncuların gelişim hızı' },
    yenilenme: { ad: 'Yenilenme merkezi', acik: 'Maçlar arasında kondisyon toparlanması' },
    saglik: { ad: 'Sağlık merkezi', acik: 'Sakatlıkları önler ve iyileşme süresini kısaltır' },
    altyapi: { ad: 'Altyapı akademisi', acik: 'Gençlerin kalitesi, sayısı ve altyapı kapasitesi' },
    gozlem: { ad: 'Gözlemci ağı', acik: 'Potansiyel tahminlerinin isabeti ve genç taramada aday kalitesi' }
  };
  const TESIS_ANAHTAR = Object.keys(TESIS);
  const sahip = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const tesisMaliyet = L => yuvarla(0.25 * Math.pow(1.33, L - 1), 3);      // L -> L+1
  const tesisSure = L => Math.max(1, Math.round(L / 2));                     // gün
  const tesisBakim = (L, sv) => F[sv == null ? 4 : sv] * 0.0008 * Math.pow(L, 1.4);  // seviye ekonomisine göre                         // her lig maçında
  const TESIS_BAS = [[8, 12], [6, 9], [4, 7], [2, 5], [1, 3]];
  const TESIS_AI_UST = [16, 13, 10, 8, 6];
  // ---------- Teknik ekip ----------
  const ROLLER = { asistan: 'Asistan menajer', antrenor: 'Antrenör', fizyo: 'Fizyoterapist', altyapi: 'Altyapı sorumlusu', gozlemci: 'Baş gözlemci' };
  const ROL_ACIK = { asistan: 'Oyuncuların formunu ve moralini yükseltir; istersen günlük antrenmanı o planlar.', antrenor: 'Antrenmanlarda gelişim hızını artırır.', fizyo: 'Sakatlık riskini ve süresini azaltır, kondisyon toparlanmasını hızlandırır.', altyapi: 'Altyapıdan gelen gençlerin ve taranan adayların kalitesini artırır.', gozlemci: 'Oyuncuların potansiyelini daha isabetli tahmin eder.' };
  const ROL_ANAHTAR = Object.keys(ROLLER);
  const EKIP_BAS = [[8, 14], [6, 11], [4, 8], [2, 6], [1, 4]];
  const ekipMaas = sv => yuvarla(0.02 * Math.pow(1.33, sv - 1), 3);
  const EKIP_UST = [20, 17, 14, 11, 8]; // iyi çalışanlar alt liglerde çalışmak istemez
  const ekipIstekli = (t, a) => a.s <= EKIP_UST[t.seviye];
  const ekipEnAzLig = a => SEVIYE[EKIP_UST.findIndex((u, i) => a.s <= u && (i === 4 || a.s > EKIP_UST[i + 1]))];
  function ekipUret(r, rol, sv) { return { rol, ad: r.pick(M.TR_AD) + ' ' + r.pick(M.TR_SOY), s: sv, maas: ekipMaas(sv) }; }
  const tl = (t, k) => (t.tesis && t.tesis[k]) || 1, el = (t, k) => (t.ekip && t.ekip[k] && t.ekip[k].s) || 1;
  const egitimCarpani = t => (0.6 + 0.03 * tl(t, 'antrenman')) * (0.7 + 0.03 * el(t, 'antrenor'));
  const toparlanmaEk = t => 0.004 * tl(t, 'yenilenme') + 0.003 * el(t, 'fizyo');
  const sakatlikIptal = t => 0.012 * tl(t, 'saglik') + 0.008 * el(t, 'fizyo');
  const sakatlikSure = t => Math.max(0.35, 1 - 0.02 * tl(t, 'saglik') - 0.012 * el(t, 'fizyo'));
  const gencKalite = t => 0.4 * tl(t, 'altyapi') + 0.3 * el(t, 'altyapi');
  const gozlemDaralt = t => Math.max(0.1, 1 - 0.03 * tl(t, 'gozlem') - 0.015 * el(t, 'gozlemci'));
  const altyapiKapasite = t => 4 + Math.floor(tl(t, 'altyapi') / 4);
  const biletCarpani = t => 0.7 + 0.05 * tl(t, 'stadyum');
  function tesisEtki(t, k, L) {
    const x = { ...t, tesis: { ...t.tesis, [k]: L } }; const f = F[t.seviye];
    return {
      stadyum: `Bilet geliri ×${biletCarpani(x).toFixed(2).replace('.', ',')}`,
      yiyecek: `İç saha maçı başına +${para(f * 0.03 * L)}`,
      magaza: `Günlük +${para(f * 0.02 * L)}`,
      antrenman: `Gelişim hızı ×${(0.6 + 0.03 * L).toFixed(2).replace('.', ',')}`,
      yenilenme: `Maç sonrası kondisyon +%${(0.4 * L).toFixed(1).replace('.', ',')}`,
      saglik: `Sakatlıkların %${(1.2 * L).toFixed(0)}'i önlenir, süre -%${(2 * L).toFixed(0)}`,
      altyapi: `Genç kalitesi +${(0.4 * L).toFixed(1).replace('.', ',')} · kapasite ${4 + Math.floor(L / 4)} · her sezon ${2 + Math.floor(L / 7)} genç`,
      gozlem: `Potansiyel tahmin aralığı -%${Math.round(3 * L)}`
    }[k];
  }
  const absGun = D => D.sezonNo * 100 + D.gun;
  function tesisYukselt(D, k) {
    const t = D.lig[D.benim]; if (!sahip(TESIS, k)) return { ok: false, mesaj: 'Tesis bulunamadı.' }; const L = tl(t, k);
    if (!sahip(TESIS, k)) return { ok: false, mesaj: 'Tesis bulunamadı.' };
    if (t.insaat) return { ok: false, mesaj: `Şu an ${TESIS[t.insaat.tesis].ad} inşaatı sürüyor. Aynı anda tek inşaat yapılabilir.` };
    if (L >= 20) return { ok: false, mesaj: 'Bu tesis zaten en üst seviyede (20).' };
    const c = tesisMaliyet(L);
    if (t.butce < c) return { ok: false, mesaj: `Bütçen yetmiyor. Gereken: ${para(c)}.` };
    finansKaydi(D, t.id, `İnşaat: ${TESIS[k].ad} ${L + 1}. seviye`, -c);
    t.insaat = { tesis: k, bitis: absGun(D) + tesisSure(L) };
    return { ok: true, mesaj: `${TESIS[k].ad} ${L + 1}. seviye inşaatı başladı. ${tesisSure(L)} gün sürecek.` };
  }
  function insaatKontrol(D, t, simdi) {
    if (t.insaat && simdi >= t.insaat.bitis) {
      const k = t.insaat.tesis; t.tesis[k] = Math.min(20, tl(t, k) + 1); t.insaat = null;
      if (t.insan) bildirT(D, t.id, `${TESIS[k].ad} ${t.tesis[k]}. seviyeye yükseldi! ${tesisEtki(t, k, t.tesis[k])}.`, 'kulup');
    }
  }
  function ekipPazariYenile(D) {
    const r = rng(D.seed * 61 + absGun(D) * 17);
    D.ekipPazari = [];
    for (let i = 0; i < 7; i++) {
      const us = i < 2 ? 2.4 : 4.2; // çoğu aday orta-alt seviye, çok iyisi nadir
      const sv = Math.min(20, 1 + Math.floor(19 * Math.pow(r(), us)));
      D.ekipPazari.push({ id: 'E' + absGun(D) + '-' + i, ...ekipUret(r, ROL_ANAHTAR[r.int(0, ROL_ANAHTAR.length - 1)], sv) });
    }
    D.ekipPazariGun = absGun(D);
  }
  function ekipAl(D, id) {
    const t = D.lig[D.benim]; const a = (D.ekipPazari || []).find(x => x.id === id);
    if (!a) return { ok: false, mesaj: 'Aday bulunamadı.' };
    if (!ekipIstekli(t, a)) return { ok: false, mesaj: `${a.ad} bu seviyede bir kulüpte çalışmak istemiyor. En az ${ekipEnAzLig(a)} Ligi'nde olmalısın.` };
    const eski = t.ekip[a.rol]; const tazminat = eski ? yuvarla(eski.maas * 0.5, 3) : 0; const imza = yuvarla(a.maas * 1.5, 3);
    if (t.butce < imza + tazminat) return { ok: false, mesaj: `Bütçen yetmiyor. İmza parası ${para(imza)}${tazminat ? ' + eski çalışanın tazminatı ' + para(tazminat) : ''}.` };
    finansKaydi(D, t.id, `İmza: ${ROLLER[a.rol]} ${a.ad}`, -imza);
    if (tazminat) finansKaydi(D, t.id, `Tazminat: ${eski.ad}`, -tazminat);
    t.ekip[a.rol] = { rol: a.rol, ad: a.ad, s: a.s, maas: a.maas };
    D.ekipPazari = D.ekipPazari.filter(x => x !== a);
    return { ok: true, mesaj: `${a.ad} yeni ${ROLLER[a.rol].toLocaleLowerCase('tr')} olarak göreve başladı (seviye ${a.s}).` };
  }
  function kulupKur(r, t) { // tesis ve ekip başlangıcı (seviyeye göre)
    const [a, b] = TESIS_BAS[t.seviye]; t.tesis = {}; for (const k of TESIS_ANAHTAR) t.tesis[k] = r.int(a, b);
    const [c, d] = EKIP_BAS[t.seviye]; t.ekip = {}; for (const k of ROL_ANAHTAR) t.ekip[k] = ekipUret(r, k, r.int(c, d));
    t.insaat = null;
  }
  // ---------- Günlük antrenman ----------
  const ODAK = { 'Dengeli': ['hiz', 'sut', 'pas', 'top', 'sav', 'fiz'], 'Hücum': ['sut', 'top', 'pas'], 'Savunma': ['sav', 'fiz'], 'Fizik': ['hiz', 'fiz'], 'Pas ve oyun kurma': ['pas', 'top'] };
  const YOGUNLUK = { 'Dinlenme': { g: 0, k: 0.12, s: 0 }, 'Hafif': { g: 0.7, k: 0.04, s: 0 }, 'Normal': { g: 1, k: -0.02, s: 0.001 }, 'Yoğun': { g: 1.6, k: -0.09, s: 0.006 } };
  const OZ_AD = { hiz: 'Hız', sut: 'Şut', pas: 'Pas', top: 'Top sürme', sav: 'Savunma', fiz: 'Fizik', ref: 'Refleks', yer: 'Yer tutma' };
  function asistanPlani(D, t) {
    const ilk = ilk11(t).dizilis.map(x => x.o); const ort = ilk.reduce((a, o) => a + o.kondisyon, 0) / ilk.length;
    if (ort < 0.72) return { odak: 'Dengeli', yogunluk: 'Dinlenme' };
    const zayif = ['hiz', 'sut', 'pas', 'top', 'sav', 'fiz'].map(k => [k, ilk.reduce((a, o) => a + (o.oz[k] || 0), 0)]).sort((a, b) => a[1] - b[1])[0][0];
    const odak = Object.keys(ODAK).find(o => o !== 'Dengeli' && ODAK[o].includes(zayif)) || 'Dengeli';
    return { odak, yogunluk: ort > 0.9 ? 'Yoğun' : 'Normal' };
  }
  function antrenmanGunu(D, gun) {
    const r = rng(D.seed * 19 + D.sezonNo * 503 + gun * 31);
    for (const t of D.lig) {
      let plan = t.insan && t.u ? (t.u.antrenman || {}) : { odak: t.antrenman || 'Dengeli', yogunluk: 'Normal' };
      if (t.insan && plan.asistan) plan = { ...plan, ...asistanPlani(D, t) };
      const odak = ODAK[plan.odak] ? plan.odak : 'Dengeli', y = YOGUNLUK[plan.yogunluk] || YOGUNLUK.Normal;
      const eg = egitimCarpani(t), iptal = sakatlikIptal(t);
      const bireysel = t.insan ? (plan.bireysel || []) : [];
      const kazanc = [], sakatlar = [];
      const gelistir = (o, cKat, oz) => {
        if (o.sakat > 0 || o.yas > 29 || guc(o) >= o.pot) return;
        if (r() < 0.07 * y.g * eg * cKat) { const k = oz || (o.mevki === 'KL' ? r.pick(['ref', 'yer']) : r.pick(ODAK[odak])); if (o.oz[k] < 97) { o.oz[k]++; kazanc.push(`${o.ad} ${OZ_AD[k]} +1`); } }
      };
      for (const o of t.kadro) {
        const b = bireysel.find(x => x.id === o.id);
        gelistir(o, b ? 3 : 1, b ? b.oz : null);
        if (o.sakat > 0) continue;
        o.kondisyon = sinir(o.kondisyon + y.k, 0.35, 1);
        if (y.s && r() < y.s * (1 - iptal)) { o.sakat = r.int(1, 3); sakatlar.push(o.ad); }
      }
      for (const o of (t.altyapi || [])) gelistir(o, 0.8 + 0.02 * el(t, 'altyapi'));
      if (t.insan && t.u) {
        const rapor = t.u.antrenmanRapor = { gun, sezon: D.sezonNo, odak, yogunluk: plan.yogunluk || 'Normal', asistan: !!plan.asistan, kazanc, sakatlar };
        bildirT(D, t.id, `Antrenman (${rapor.odak} · ${rapor.yogunluk}${rapor.asistan ? ', asistan planladı' : ''}): ${rapor.kazanc.length ? rapor.kazanc.length + ' gelişim' : 'gelişim yok'}${rapor.sakatlar.length ? ', sakatlanan: ' + rapor.sakatlar.join(', ') : ''}.`, 'antrenman');
      }
    }
  }
  function antrenmanAyarla(D, plan) {
    const t = D.lig[D.benim]; const p = { ...(D.antrenman || {}), ...plan };
    if (!sahip(ODAK, p.odak)) p.odak = 'Dengeli'; if (!sahip(YOGUNLUK, p.yogunluk)) p.yogunluk = 'Normal'; p.asistan = !!p.asistan;
    p.bireysel = (Array.isArray(p.bireysel) ? p.bireysel : []).filter(b => b && t.kadro.some(o => o.id === +b.id) && sahip(OZ_AD, b.oz)).slice(0, 3).map(b => ({ id: +b.id, oz: b.oz }));
    D.antrenman = { odak: p.odak, yogunluk: p.yogunluk, asistan: p.asistan, bireysel: p.bireysel }; t.antrenman = p.odak;
    return { ok: true, mesaj: 'Antrenman planı kaydedildi. Bugünkü 21:00 maçından sonra uygulanacak.' };
  }
  // gün sonu: antrenman, inşaatlar, mağaza geliri, ekip maaşları, ekip pazarı
  function gunSonu(D, gun) {
    antrenmanGunu(D, gun);
    const simdi = D.sezonNo * 100 + gun + 1;
    for (const t of D.lig) {
      insaatKontrol(D, t, simdi);
      finansKaydi(D, t.id, 'Mağaza geliri', yuvarla(F[t.seviye] * 0.02 * tl(t, 'magaza'), 5));
      finansKaydi(D, t.id, 'Teknik ekip maaşları', -yuvarla(ROL_ANAHTAR.reduce((a, k) => a + (t.ekip[k] ? t.ekip[k].maas : 0), 0) / GUN_SAYISI, 4));
    }
    if (!D.ekipPazari || absGun(D) - (D.ekipPazariGun || 0) >= 3) ekipPazariYenile(D);
    herInsan(D, () => { if (!D.sponsor && D.sponsorTeklif && gun >= 2) { const r = sponsorSec(D, 0); if (r.ok) bildir(D, `Sponsor seçmediğin için yönetim ${D.sponsor.ad} ile garantili anlaşmayı imzaladı.`, 'kulup'); } });
  }
  // ---------- Genç yetenek taraması ----------
  function gencUret(r, D, t, yasAralik) {
    const mevki = r.pick(MEVKI_HAVUZ); const set = grupAdlari(D, t.grup);
    const g = tekilAd(oyuncuUret(r, mevki, sinir(Math.round(r.normal(t.guc - 13 + gencKalite(t), 5)), 30, 78), ++D.sonId, { yas: r.int(yasAralik[0], yasAralik[1]) }), set, D.sonId);
    g.pot = sinir(Math.round(guc(g) + 8 + r() * 22 + gencKalite(t) * 0.6), guc(g) + 5, 94);
    g.maas = yuvarla(F[t.seviye] * 0.05, 3); g.kk = { mac: 0, gol: 0, asist: 0 }; g.genc = true; g.kariyer.asist = 0;
    return g;
  }
  const gencAramaUcreti = () => 0.03;
  function gencAra(D) {
    const t = D.lig[D.benim];
    if (D.gencAramaGun === absGun(D)) return { ok: false, mesaj: 'Gözlemciler bugün zaten taradı. Yarın tekrar dene.' };
    if (t.butce < gencAramaUcreti()) return { ok: false, mesaj: 'Bütçen yetmiyor.' };
    finansKaydi(D, t.id, 'Genç yetenek taraması', -gencAramaUcreti());
    const r = rng(D.seed * 7 + absGun(D) * 131 + 3);
    D.gencAdaylar = [0, 1, 2].map(() => { const g = gencUret(r, D, t, [15, 17]); g.katilis = D.sezonNo; return g; });
    D.gencAramaGun = absGun(D);
    return { ok: true, mesaj: 'Gözlemcilerin 3 genç yetenek buldu.' };
  }
  function gencImzala(D, id) {
    const t = D.lig[D.benim]; const g = (D.gencAdaylar || []).find(x => x.id === id);
    if (!g) return { ok: false, mesaj: 'Aday bulunamadı.' };
    if (t.altyapi.length >= altyapiKapasite(t)) return { ok: false, mesaj: `Altyapı dolu (${altyapiKapasite(t)} kişi). Akademiyi geliştir ya da bir genci bırak.` };
    const ucret = yuvarla(F[t.seviye] * 0.05 + 0.02, 3);
    if (t.butce < ucret) return { ok: false, mesaj: `Bütçen yetmiyor (${para(ucret)}).` };
    finansKaydi(D, t.id, `Altyapı imzası: ${g.ad}`, -ucret);
    t.altyapi.push(g); D.gencAdaylar = D.gencAdaylar.filter(x => x !== g);
    return { ok: true, mesaj: `${g.ad} altyapına katıldı.` };
  }

  // ---------- Sözleşmeler ----------
  const sozlesmeVer = (D, o, yil) => { o.sozlesme = D.sezonNo + yil; };
  const maxYil = o => o.yas >= 32 ? 1 : o.yas >= 30 ? 2 : 4;
  function sozlesmeTalebi(D, o) {
    const moral = o.moral == null ? 70 : o.moral;
    const m = maasHesapla(o) * (1.15 + (70 - moral) / 200 + Math.max(0, o.form) * 0.1);
    return { maas: yuvarla(Math.max(m, o.maas * 1.02), 3), maxYil: maxYil(o) };
  }
  function sozlesmeYenile(D, id, yil, maas) {
    const t = D.lig[D.benim]; const o = t.kadro.find(x => x.id === id);
    if (!o) return { ok: false, mesaj: 'Oyuncu bulunamadı.' };
    if (o.pazarlik === absGun(D)) return { ok: false, mesaj: `${o.ad} ile bugün zaten görüştün. Yarın tekrar dene.` };
    const tl_ = sozlesmeTalebi(D, o); yil = Math.round(+yil); maas = yuvarla(+maas, 3);
    if (!(yil >= 1)) return { ok: false, mesaj: 'Süre seç.' };
    if (yil > tl_.maxYil) return { ok: false, mesaj: `${o.ad} (${o.yas}) en fazla ${tl_.maxYil} yıllık sözleşme imzalar.` };
    if (!(maas > 0)) return { ok: false, mesaj: 'Maaş gir.' };
    o.pazarlik = absGun(D);
    if (maas >= tl_.maas * 0.97) {
      sozlesmeVer(D, o, yil); o.maas = maas; o.moral = Math.min(100, (o.moral == null ? 70 : o.moral) + 6);
      return { ok: true, mesaj: `${o.ad} sözleşmeyi imzaladı! ${D.sezonNo + yil - 1 >= D.sezonNo ? (D.sezonNo + yil) + '. sezon sonuna kadar' : ''} kulüpte, maaşı ${para(maas)}/sezon.` };
    }
    if (maas >= tl_.maas * 0.85) return { ok: false, karsi: tl_.maas, mesaj: `${o.ad} teklifi az buldu. Karşı teklifi: ${para(tl_.maas)}/sezon. Yarın tekrar görüşebilirsin.` };
    o.moral = Math.max(5, (o.moral == null ? 70 : o.moral) - 8);
    return { ok: false, mesaj: `${o.ad} teklifi hakaret olarak gördü ve morali bozuldu. Yarın tekrar görüşebilirsin.` };
  }
  // ---------- Moral ve kaptanlık ----------
  const liderlik = o => o._l != null ? o._l : sinir(Math.round(20 + (o.yas - 18) * 2.8 + (o.gizli ? o.gizli.tutarlilik : 0.6) * 35 + (o.id * 37) % 13), 5, 99);
  function kaptanBul(t) {
    if (t.insan && t.kaptan) { const k = t.kadro.find(o => o.id === t.kaptan); if (k) return k; }
    if (t.insan) return null;
    let en = null; for (const o of t.kadro) if (!en || liderlik(o) > liderlik(en)) en = o; return en;
  }
  function kaptanYap(D, id) {
    const t = D.lig[D.benim]; const o = t.kadro.find(x => x.id === id); if (!o) return { ok: false, mesaj: 'Oyuncu bulunamadı.' };
    const eski = t.kaptan && t.kadro.find(x => x.id === t.kaptan);
    if (eski && eski !== o) eski.moral = Math.max(5, (eski.moral == null ? 70 : eski.moral) - 8);
    t.kaptan = id; o.moral = Math.min(100, (o.moral == null ? 70 : o.moral) + 6);
    return { ok: true, mesaj: `${o.ad} yeni kaptanın (liderlik ${liderlik(o)}).${eski && eski !== o ? ` ${eski.ad} kaptanlığı kaybettiği için biraz bozuldu.` : ''}` };
  }
  function moralGuncelle(t, oynayan, sonuc) {
    const kap = kaptanBul(t); const lid = kap && oynayan.has(kap.id) ? liderlik(kap) : 0;
    const ilk = new Set([...t.kadro].sort((a, b) => guc(b) - guc(a)).slice(0, 13).map(o => o.id));
    for (const o of t.kadro) {
      if (o.moral == null) o.moral = 70;
      let d = sonuc; // galibiyet +1, beraberlik 0, mağlubiyet -1
      if (oynayan.has(o.id)) d += 1 + sonuc * 1.5; else if (ilk.has(o.id) && !(o.sakat > 0)) d -= 3; else d -= 0.3;
      if (d < 0) d *= 1 - lid / 250; // iyi bir kaptan kötü günlerde takımı toparlar
      o.moral = sinir(o.moral + d + (70 - o.moral) * 0.06, 5, 100);
      o.form = sinir(o.form + (o.moral - 60) / 400 + lid * 0.0004, -1, 1);
    }
  }
  // ---------- Sponsorlar (kurgusal firmalar) ----------
  const SPONSOR_AD = ['Yelkovan Enerji', 'Kozalak Gıda', 'Tirendaz Sigorta', 'Kervanyolu Lojistik', 'Gökbilge Teknoloji', 'Çamaltı Su', 'Demirkazık Yapı', 'Sarmaşık Tekstil', 'Pusulat Bilişim', 'Lodosta Turizm', 'Kumsaati Saat', 'Ateşböceği Elektrik', 'Mavikaya Madencilik', 'Narçiçeği Kozmetik', 'Kırçiçeği Mobilya'];
  function sponsorTeklifleri(D) {
    const t = D.lig[D.benim]; const f = F[t.seviye]; const r = rng(D.seed * 23 + D.sezonNo * 71);
    const adlar = [...SPONSOR_AD].sort(() => r() - 0.5);
    const c = () => 0.9 + r() * 0.2;
    D.sponsorTeklif = [
      { tip: 'sabit', ad: adlar[0], sabit: yuvarla(f * 7 * c(), 3), acik: 'Garantili para. Sonuç ne olursa olsun aynı ödeme.' },
      { tip: 'galibiyet', ad: adlar[1], sabit: yuvarla(f * 3.5 * c(), 3), prim: yuvarla(f * 0.4 * c(), 3), acik: 'Daha az sabit ödeme, her lig galibiyetinde prim.' },
      { tip: 'hedef', ad: adlar[2], sabit: yuvarla(f * 3 * c(), 3), bonus: yuvarla(f * 12 * c(), 3), hedefSira: t.seviye === 0 ? 4 : 2, hedefMetin: t.seviye === 0 ? 'ligi ilk 4\'te bitirmek' : 'yükselmek (grupta ilk 2)', acik: 'Az sabit ödeme, hedefe ulaşırsan büyük bonus.' }
    ];
    D.sponsor = null;
  }
  function sponsorSec(D, i) {
    if (D.sponsor) return { ok: false, mesaj: 'Bu sezonun sponsor anlaşması zaten imzalandı.' };
    const s = (D.sponsorTeklif || [])[i]; if (!s) return { ok: false, mesaj: 'Teklif bulunamadı.' };
    D.sponsor = { ...s, sezon: D.sezonNo };
    finansKaydi(D, D.benim, `Sponsor imza ödemesi: ${s.ad}`, yuvarla(s.sabit * 0.5, 4));
    return { ok: true, mesaj: `${s.ad} ile sponsorluk anlaşması imzalandı. Sabit ödemenin yarısı hemen, kalanı her lig maçında yatacak.` };
  }

  // ---------- Maç oynatma ----------
  const kucult = m => ({ ev: m.ev, dep: m.dep, skor: m.skor, sure: m.sure, istatistik: m.istatistik, taktik: m.taktik, guc: m.guc, olaylar: m.olaylar.filter(o => o.tip === 'gol' || o.tip === 'kirmizi' || o.tip === 'bilgi'), puanlar: m.puanlar.slice(0, 3), pen: m.pen, kucuk: true });
  const mini = m => ({ ev: m.ev, dep: m.dep, skor: m.skor, xg: [m.istatistik[0].xg, m.istatistik[1].xg], pen: m.pen });
  function toparlan(D, kat) {
    for (const t of D.lig) for (const o of t.kadro) o.kondisyon = Math.min(1, o.kondisyon + kat + o.oz.fiz / 1000);
  }
  function ligMaclari(D, s) {
    const h = s.hafta; const insanG = new Set(insanlar(D).map(t => t.grup)); const oynayan = new Set();
    const sponsorPrim = t => { const sp = t.insan && t.u && t.u.sponsor; if (sp && sp.tip === 'galibiyet') finansKaydi(D, t.id, `Sponsor galibiyet primi: ${sp.ad}`, sp.prim); };
    for (const g of D.gruplar) {
      if (h % 6 === 0) for (const id of g.takimlar) if (!D.lig[id].insan) yapayZekaTaktik(D, D.lig[id], g, h);
      const sonuc = g.fikstur[h].map(([e, d], k) => {
        const ev = D.lig[e], dep = D.lig[d];
        if (!ev.insan) ev.secilen = null; if (!dep.insan) dep.secilen = null;
        const once = new Set(ev.kadro.concat(dep.kadro).filter(o => o.sakat > 0).map(o => o.id));
        const m = macOyna(ev, dep, D.seed * 7919 + D.sezonNo * 1000 + g.id * 977 + h * 31 + k);
        sakatlikDuzelt(D, [ev, dep], once, D.seed + h * 13 + k + g.id * 7);
        for (const p of m.puanlar) { oynayan.add(p.id); const t = D.lig[p.takim === 0 ? m.ev : m.dep]; const o = t.kadro.find(x => x.id === p.id); if (o) { o.kk.mac++; o.kk.gol += p.gol; o.kk.asist += p.asist; } }
        const sk = Math.sign(m.skor[0] - m.skor[1]); moralGuncelle(ev, oynayan, sk); moralGuncelle(dep, oynayan, -sk);
        if (sk > 0) sponsorPrim(ev); else if (sk < 0) sponsorPrim(dep);
        const lv = ev.seviye;
        finansKaydi(D, ev.id, 'Bilet geliri', yuvarla(F[lv] * Math.max(0.15, 0.35 + (ev.guc - ORTA[lv]) * 0.035) * biletCarpani(ev), 4));
        finansKaydi(D, ev.id, 'Yiyecek-içecek geliri', yuvarla(F[lv] * 0.03 * tl(ev, 'yiyecek'), 5));
        if (m.skor[0] > m.skor[1]) finansKaydi(D, ev.id, 'Galibiyet primi', F[lv] * 0.15);
        if (m.skor[1] > m.skor[0]) finansKaydi(D, dep.id, 'Galibiyet primi', F[dep.seviye] * 0.15);
        return m;
      });
      if (insanG.has(g.id)) { // insan menajerin olduğu gruplarda ayrıntılı anlatım saklanır
        g.sonuclar[h] = sonuc;
        const insanMac = m => (D.lig[m.ev].insan || D.lig[m.dep].insan);
        if (h > 0) g.sonuclar[h - 1] = g.sonuclar[h - 1].map(m => (m.kucuk || !m.olaylar || insanMac(m)) ? m : kucult(m));
        g.fikstur[h].forEach(([e, d], k) => { for (const id of [e, d]) if (D.lig[id].insan) bildirT(D, id, `${h + 1}. hafta maçın oynandı (${s.saat}). Sonucu görmek için izle.`, 'mac', { mac: [h, k] }); });
      } else g.sonuclar[h] = sonuc.map(mini);
    }
    for (const t of insanlar(D)) if (t.u.sponsor) finansKaydi(D, t.id, `Sponsor ödemesi: ${t.u.sponsor.ad}`, yuvarla(t.u.sponsor.sabit * 0.5 / HAFTA_SAYISI, 5));
    for (const t of D.lig) {
      finansKaydi(D, t.id, 'Yayın geliri', F[t.seviye] * 0.25);
      finansKaydi(D, t.id, 'Maaşlar', -yuvarla(t.kadro.reduce((x, o) => x + o.maas, 0) / HAFTA_SAYISI, 3));
      finansKaydi(D, t.id, 'Tesis bakımı', -yuvarla(TESIS_ANAHTAR.reduce((a, k) => a + tesisBakim(tl(t, k), t.seviye), 0), 4));
    }
    for (const t of D.lig) { const ek = toparlanmaEk(t); for (const o of t.kadro) {
      o.kondisyon = Math.min(1, o.kondisyon + 0.2 + ek + o.oz.fiz / 1000);
      if (o.ceza > 0 && !oynayan.has(o.id)) o.ceza--;
      if (o.sakat > 0) o.sakat--;
      // asistan menajer: maç sonrası moral ve form desteği
      o.form = sinir(o.form + 0.004 * el(t, 'asistan'), -1, 1);
    } }
  }
  function sakatlikDuzelt(D, takimlar, once, tohum) {
    const r = rng(tohum);
    for (const t of takimlar) { const ip = sakatlikIptal(t), su = sakatlikSure(t); for (const o of t.kadro) if (o.sakat > 0 && !once.has(o.id)) { if (r() < ip) o.sakat = 0; else o.sakat = Math.max(1, Math.round(o.sakat * su)); } }
  }
  function slotOyna(D) {
    if (D.sezonBitti) return null;
    const s = D.takvim[D.slot];
    if (s.saat === '21:00') pazarKapat(D);
    if (s.tip === 'lig') ligMaclari(D, s); else { kupaTurOyna(D, s.tur); toparlan(D, 0.05); }
    if (s.saat === '21:00') gunSonu(D, s.gun);
    const gunBitti = s.saat === '21:00';
    D.slot++;
    if (D.slot >= D.takvim.length) { D.sezonBitti = true; herInsan(D, t => { t.u.sezonOzet = sezonOzeti(D, t.id); bildir(D, 'Sezon bitti! Sonuçları görmek için son maçını izle.', 'bilgi'); }); }
    else if (gunBitti) pazarYenile(D);
    return s;
  }
  // bir sonraki kendi maçına kadar oyna (araya giren kupa slotlarını da oynatır)
  function siradakiniOyna(D) { return slotOyna(D); }
  function yapayZekaTaktik(D, t, g, h) {
    const r = rng(D.seed + t.id * 17 + h + D.sezonNo * 7);
    const sira = tablo(D, g.id).findIndex(x => x.id === t.id);
    if (sira <= 3) t.taktik.anlayis = r() < 0.6 ? 'Hücum' : 'Dengeli';
    else if (sira >= 14) t.taktik.anlayis = r() < 0.6 ? 'Savunma' : 'Dengeli';
    else t.taktik.anlayis = r.pick(['Hücum', 'Dengeli', 'Savunma']);
    if (r() < 0.3) t.taktik.pres = r.pick(['Yüksek', 'Orta', 'Düşük']);
  }

  // ---------- Yıldızlar Kupası ----------
  function kupaBaslat(D) {
    D.kupa = { turlar: KUPA_TURLARI.map((ad, i) => ({ ad, gun: KUPA_GUNLERI[i], maclar: [], oynandi: false })), kalan: D.lig.map(t => t.id), sampiyon: null };
    kupaKura(D, 0);
  }
  function kupaKura(D, t) {
    const r = rng(D.seed * 41 + D.sezonNo * 313 + t * 7);
    const k = D.kupa; let oynayan;
    if (t === 0) { // 558 -> 512: en alt ligden 92 kulüp ön elemede oynar
      const eler = k.kalan.filter(id => D.lig[id].seviye === 4); for (let i = eler.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [eler[i], eler[j]] = [eler[j], eler[i]]; }
      oynayan = eler.slice(0, (k.kalan.length - 512) * 2);
    } else oynayan = [...k.kalan];
    for (let i = oynayan.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [oynayan[i], oynayan[j]] = [oynayan[j], oynayan[i]]; }
    const maclar = [];
    for (let i = 0; i + 1 < oynayan.length; i += 2) {
      let [a, b] = [oynayan[i], oynayan[i + 1]];
      if (D.lig[a].seviye < D.lig[b].seviye || (D.lig[a].seviye === D.lig[b].seviye && r() < 0.5)) [a, b] = [b, a]; // alt lig takımı ev sahibi
      maclar.push({ ev: a, dep: b });
    }
    k.turlar[t].maclar = maclar;
  }
  function penalti(r) {
    let a = 0, b = 0;
    for (let i = 0; i < 5; i++) { if (r() < 0.76) a++; if (r() < 0.76) b++; if (a > b + (4 - i) || b > a + (4 - i)) break; }
    while (a === b) { const x = r() < 0.76, y = r() < 0.76; a += x; b += y; }
    return [a, b];
  }
  function kupaTurOyna(D, t) {
    const k = D.kupa, tur = k.turlar[t]; const elenen = new Set();
    tur.maclar = tur.maclar.map((x, i) => {
      const ev = D.lig[x.ev], dep = D.lig[x.dep];
      if (!ev.insan) ev.secilen = null; if (!dep.insan) dep.secilen = null;
      const once = new Set(ev.kadro.concat(dep.kadro).filter(o => o.sakat > 0).map(o => o.id));
      const m = macOyna(ev, dep, D.seed * 6151 + D.sezonNo * 1777 + t * 409 + i, { kupa: true });
      sakatlikDuzelt(D, [ev, dep], once, D.seed + t * 911 + i);
      if (m.skor[0] === m.skor[1]) {
        m.pen = penalti(rng(D.seed + D.sezonNo * 3 + t * 101 + i));
        m.olaylar.push({ dk: m.sure, tip: 'bilgi', takim: 0, metin: `Maç berabere bitti, penaltılara gidildi. Seri ${m.pen[0]}-${m.pen[1]} sona erdi: ${(m.pen[0] > m.pen[1] ? ev : dep).ad} tur atladı!` });
      }
      const kaz = m.pen ? (m.pen[0] > m.pen[1] ? 0 : 1) : (m.skor[0] > m.skor[1] ? 0 : 1);
      const kazanan = kaz === 0 ? ev : dep, kaybeden = kaz === 0 ? dep : ev;
      elenen.add(kaybeden.id);
      finansKaydi(D, ev.id, 'Kupa bilet geliri', yuvarla(F[ev.seviye] * 0.3, 3));
      finansKaydi(D, kazanan.id, `Kupa: ${tur.ad} turu atlama primi`, yuvarla(0.1 * Math.pow(1.5, t), 3));
      for (const id of [x.ev, x.dep]) if (D.lig[id].insan) {
        const u = D.lig[id].u; if (u) (u.kupaTam || (u.kupaTam = {}))[t] = m;
        bildirT(D, id, `Yıldızlar Kupası ${tur.ad} maçın oynandı (16:00). Sonucu görmek için izle.`, 'mac', { kupa: t });
      }
      return { ev: x.ev, dep: x.dep, skor: m.skor, pen: m.pen, kazanan: kazanan.id };
    });
    tur.oynandi = true;
    k.kalan = k.kalan.filter(id => !elenen.has(id));
    if (t === KUPA_TURLARI.length - 1) { k.sampiyon = k.kalan[0]; finansKaydi(D, k.sampiyon, 'Yıldızlar Kupası şampiyonluk ödülü', 3); }
    else kupaKura(D, t + 1);
  }
  const kupaMac = (D, t, id) => { const k = D.lig[id != null ? id : D.benim]; return (k && k.u && k.u.kupaTam && k.u.kupaTam[t]) || null; };
  const kupaElendi = (D, id) => { id = id != null ? id : D.benim; return D.kupa.turlar.some(tr => tr.oynandi && tr.maclar.some(m => (m.ev === id || m.dep === id) && m.kazanan !== id)); };
  function kupaYolu(D, id) { // bir kulübün kupa maçları
    const sonuc = [];
    D.kupa.turlar.forEach((tur, t) => { const m = tur.maclar.find(x => x.ev === id || x.dep === id); if (m) sonuc.push({ t, ad: tur.ad, gun: tur.gun, oynandi: tur.oynandi, ...m }); });
    return sonuc;
  }

  // ---------- Tablolar ----------
  function tablo(D, gi, haftaSayisi) {
    const g = D.gruplar[gi == null ? D.lig[D.benim].grup : gi];
    const n = haftaSayisi == null ? g.sonuclar.length : haftaSayisi;
    const t = new Map(g.takimlar.map(id => [id, { id, o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0, form: [] }]));
    for (let h = 0; h < n; h++) for (const m of (g.sonuclar[h] || [])) {
      const a = t.get(m.ev), c = t.get(m.dep); if (!a || !c) continue;
      a.o++; c.o++; a.ag += m.skor[0]; a.yg += m.skor[1]; c.ag += m.skor[1]; c.yg += m.skor[0];
      if (m.skor[0] > m.skor[1]) { a.g++; c.m++; a.p += 3; a.form.push('G'); c.form.push('M'); }
      else if (m.skor[0] < m.skor[1]) { c.g++; a.m++; c.p += 3; a.form.push('M'); c.form.push('G'); }
      else { a.b++; c.b++; a.p++; c.p++; a.form.push('B'); c.form.push('B'); }
    }
    return [...t.values()].sort((x, y) => y.p - x.p || (y.ag - y.yg) - (x.ag - x.yg) || y.ag - x.ag || x.id - y.id).map(x => ({ ...x, form: x.form.slice(-5) }));
  }
  // bölge: ilk 2 yükselir (B-E), son 4 düşer (A-D)
  function bolge(seviye, sira) { if (seviye > 0 && sira <= 2) return 'yuksel'; if (seviye < 4 && sira > TAKIM - 4) return 'dus'; if (seviye === 0 && sira === 1) return 'sampiyon'; return null; }
  // menajerin izlemediği maçlar (kronolojik)
  function benimMaclar(D) {
    const liste = []; const g = D.grup;
    for (let i = 0; i < D.slot; i++) {
      const s = D.takvim[i];
      if (s.tip === 'lig') { const k = g.fikstur[s.hafta].findIndex(x => x.includes(D.benim)); const m = g.sonuclar[s.hafta] && g.sonuclar[s.hafta][k]; if (m) liste.push({ tip: 'lig', h: s.hafta, k, m, anahtar: macAnahtari(D, s.hafta, k), gun: s.gun, saat: s.saat }); }
      else { const m = kupaMac(D, s.tur); if (m) liste.push({ tip: 'kupa', t: s.tur, ad: KUPA_TURLARI[s.tur], m, anahtar: kupaAnahtari(D, s.tur), gun: s.gun, saat: s.saat }); }
    }
    return liste;
  }
  const izlenmemisMac = D => benimMaclar(D).find(x => !D.izlenen[x.anahtar]) || null;
  // herkes için: sadece en son oynanan maç gizli kalır, öncekiler kendiliğinden açılır
  function eskiMaclariAc(D) { const l = benimMaclar(D); for (const x of l.slice(0, -1)) D.izlenen[x.anahtar] = true; }
  function izlenmemisHafta(D) { const x = benimMaclar(D).find(x => x.tip === 'lig' && !D.izlenen[x.anahtar]); return x ? x.h : null; }
  function gorunurTablo(D, gi) {
    const benimG = D.lig[D.benim].grup; if (gi != null && gi !== benimG) return { tablo: tablo(D, gi), gizli: false, hafta: null };
    const h = izlenmemisHafta(D); return { tablo: tablo(D, benimG, h == null ? undefined : h), gizli: h != null, hafta: h };
  }
  function krallar(D, gi) {
    const g = D.gruplar[gi == null ? D.lig[D.benim].grup : gi]; const liste = [];
    for (const id of g.takimlar) for (const o of D.lig[id].kadro) if (o.sezon.mac) liste.push({ id: o.id, ad: o.ad, takim: id, mevki: o.mevki, gol: o.sezon.gol, asist: o.sezon.asist, mac: o.sezon.mac, xg: yuvarla(o.sezon.xg, 1), ort: yuvarla(o.sezon.puanTop / o.sezon.mac, 2) });
    return {
      gol: liste.filter(x => x.gol).sort((a, b) => b.gol - a.gol || b.asist - a.asist).slice(0, 15),
      asist: liste.filter(x => x.asist).sort((a, b) => b.asist - a.asist || b.gol - a.gol).slice(0, 15),
      puan: liste.filter(x => x.mac >= Math.max(3, g.sonuclar.length * 0.4)).sort((a, b) => b.ort - a.ort).slice(0, 15)
    };
  }
  function ikiYuzFarki(D, o) {
    if (!o.sezon.mac) return null;
    const beklenen = 6.55 + (guc(o) - 70) * 0.035;
    return yuvarla(o.sezon.puanTop / o.sezon.mac - beklenen, 2);
  }
  function potansiyelAraligi(o, D) {
    if (o._p) return o._p;
    const yildiz = p => sinir(Math.round((p - 41) / 10), 1, 5);
    if (o.yas >= 29) return [yildiz(guc(o)), yildiz(guc(o))];
    const w = Math.max(0, 9 - o.kariyer.mac / 4) * (D ? gozlemDaralt(D.lig[D.benim]) * 1.6 : 1);
    return [yildiz(o.pot - w), yildiz(o.pot + w)];
  }

  // ---------- Rakip analizi ----------
  function rakipAnalizi(D, takimId) {
    const t = D.lig[takimId]; const g = D.gruplar[t.grup]; const maclar = [];
    g.sonuclar.forEach(h => h && h.forEach(m => { if (m.ev === takimId || m.dep === takimId) maclar.push(m); }));
    const n = maclar.length || 1; const ist = maclar.filter(m => m.istatistik); const ni = ist.length || 1;
    const top = { ag: 0, yg: 0, xg: 0, xga: 0, sut: 0, topla: 0, bolgeSut: { sol: 0, mer: 0, sag: 0 }, bolgeGol: { sol: 0, mer: 0, sag: 0 }, form: [] };
    for (const m of maclar) {
      const i = m.ev === takimId ? 0 : 1;
      top.ag += m.skor[i]; top.yg += m.skor[1 - i];
      if (m.xg) { top.xg += m.xg[i]; top.xga += m.xg[1 - i]; }
      top.form.push(m.skor[i] > m.skor[1 - i] ? 'G' : m.skor[i] < m.skor[1 - i] ? 'M' : 'B');
    }
    for (const m of ist) {
      const i = m.ev === takimId ? 0 : 1, st = m.istatistik[i], rs = m.istatistik[1 - i];
      if (!m.xg) { top.xg += st.xg; top.xga += rs.xg; }
      top.sut += st.sut; top.topla += st.topla;
      for (const z of ['sol', 'mer', 'sag']) { top.bolgeSut[z] += (st.bolgeSut || {})[z] || 0; top.bolgeGol[z] += (st.bolgeGol || {})[z] || 0; }
    }
    const enGolcu = [...t.kadro].sort((a, b) => b.sezon.gol - a.sezon.gol)[0];
    const toplamSut = top.bolgeSut.sol + top.bolgeSut.mer + top.bolgeSut.sag;
    const tehlike = ['sol', 'mer', 'sag'].sort((a, b) => (top.bolgeGol[b] * 3 + top.bolgeSut[b]) - (top.bolgeGol[a] * 3 + top.bolgeSut[a]))[0];
    return {
      takim: takimId, mac: maclar.length, form: top.form.slice(-5), ayrinti: toplamSut > 0,
      ag: yuvarla(top.ag / n, 2), yg: yuvarla(top.yg / n, 2), xg: yuvarla(top.xg / n, 2), xga: yuvarla(top.xga / n, 2), sut: yuvarla(top.sut / ni, 1), topla: Math.round(top.topla / ni),
      bolge: { sol: Math.round(100 * top.bolgeSut.sol / (toplamSut || 1)), mer: Math.round(100 * top.bolgeSut.mer / (toplamSut || 1)), sag: Math.round(100 * top.bolgeSut.sag / (toplamSut || 1)) },
      bolgeGol: top.bolgeGol, tehlike, enGolcu: enGolcu && enGolcu.sezon.gol ? { ad: enGolcu.ad, gol: enGolcu.sezon.gol } : null,
      taktik: t.taktik, guc: takimGucu(ilk11(t).dizilis), grup: grupAdi(g)
    };
  }
  // sıradaki etkinlik (lig ya da kupa)
  function siradakiMac(D) {
    if (D.sezonBitti) return null;
    const s = D.takvim[D.slot];
    if (s.tip === 'lig') {
      const k = D.fikstur[s.hafta].findIndex(x => x.includes(D.benim)); const [e, d] = D.fikstur[s.hafta][k];
      return { tip: 'lig', hafta: s.hafta, k, ev: e, dep: d, rakip: e === D.benim ? d : e, icSaha: e === D.benim, gun: s.gun, saat: s.saat };
    }
    const tur = D.kupa.turlar[s.tur]; const m = tur.maclar.find(x => x.ev === D.benim || x.dep === D.benim);
    if (!m) return { tip: 'kupa', tur: s.tur, ad: tur.ad, yok: true, gun: s.gun, saat: s.saat, mesaj: kupaElendi(D) ? 'Kupadan elendin' : 'Bu turda maçın yok (bay geçtin)' };
    return { tip: 'kupa', tur: s.tur, ad: tur.ad, ev: m.ev, dep: m.dep, rakip: m.ev === D.benim ? m.dep : m.ev, icSaha: m.ev === D.benim, gun: s.gun, saat: s.saat };
  }
  function hazirlikMaci(D, rakipId, seed) {
    const kop = x => JSON.parse(JSON.stringify(x));
    const a = kop(D.lig[D.benim]), b = kop(D.lig[rakipId]);
    for (const t of [a, b]) for (const o of t.kadro) { o.kondisyon = Math.max(o.kondisyon, 0.9); o.ceza = 0; }
    return macOyna(a, b, seed || Date.now() % 100000, { hazirlik: true });
  }

  // ---------- Sezon sonu ----------
  function sezonOzeti(D, id) {
    id = id != null ? id : D.benim;
    const g = D.gruplar[D.lig[id].grup]; const t = tablo(D, g.id); const k = krallar(D, g.id);
    const sira = t.findIndex(x => x.id === id) + 1;
    return { sezon: D.sezonNo, grup: grupAdi(g), seviye: g.seviye, sampiyon: t[0].id, benimSira: sira, durum: bolge(g.seviye, sira), golKrali: k.gol[0] || null,
      aSampiyon: tablo(D, 0)[0].id, kupaSampiyon: D.kupa.sampiyon, kupaBenim: D.kupa.sampiyon === id ? 'Şampiyon' : ((kupaYolu(D, id).filter(x => x.oynandi).slice(-1)[0] || {}).ad || null) };
  }
  function yeniSezon(D) {
    if (!D.sezonBitti) return;
    pazarKapat(D, true);
    const aktif = D.benim;
    const ozetler = {}; herInsan(D, t => { ozetler[t.id] = t.u.sezonOzet || sezonOzeti(D, t.id); });
    const genel = { sezon: D.sezonNo, a: tablo(D, 0)[0].id, kupa: D.kupa.sampiyon };
    D.sampiyonlar.push(genel);
    const r = rng(D.seed * 977 + D.sezonNo * 59);
    const haber = {}; const H = (id, m) => (haber[id] || (haber[id] = [])).push(m);
    herInsan(D, t => {
      const oz = ozetler[t.id]; const sp = t.u.sponsor;
      t.u.gecmis.push({ ...genel, grup: oz.grup, benimSira: oz.benimSira, durum: oz.durum });
      if (sp && sp.tip === 'hedef') { if (oz.benimSira <= sp.hedefSira) { finansKaydi(D, t.id, `Sponsor hedef bonusu: ${sp.ad}`, sp.bonus); H(t.id, `${sp.ad} hedef bonusu kazandın: ${para(sp.bonus)}!`); } else H(t.id, `${sp.ad} hedefine ulaşamadın, bonus alamadın.`); }
    });
    D.serbestHavuz = D.serbestHavuz || [];
    // sıralama ödülleri ve yükselme / düşme
    const yukselen = [[], [], [], [], []], dusen = [[], [], [], [], []];
    for (const g of D.gruplar) {
      const tb = tablo(D, g.id);
      tb.forEach((x, i) => {
        finansKaydi(D, x.id, `Sezon sonu ödülü (${grupAdi(g)} ${i + 1}.)`, yuvarla(F[g.seviye] * (15 - i * 0.75), 3));
        const b = bolge(g.seviye, i + 1);
        if (b === 'yuksel') yukselen[g.seviye].push(x.id);
        if (b === 'dus') dusen[g.seviye].push(x.id);
      });
    }
    const eskiGrup = {}; herInsan(D, t => { eskiGrup[t.id] = grupAdi(D.gruplar[t.grup]); });
    for (let L = 0; L < 5; L++) {
      const gruplar = D.gruplar.filter(g => g.seviye === L);
      const gelenUst = L > 0 ? [...dusen[L - 1]] : [], gelenAlt = L < 4 ? [...yukselen[L + 1]] : [];
      const karistir = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      karistir(gelenUst); karistir(gelenAlt);
      const cikan = new Set([...yukselen[L], ...dusen[L]]);
      gruplar.forEach(g => { g.takimlar = g.takimlar.filter(id => !cikan.has(id)); });
      gruplar.forEach(g => { while (g.takimlar.length < TAKIM && gelenUst.length) g.takimlar.push(gelenUst.pop()); });
      gruplar.forEach(g => { while (g.takimlar.length < TAKIM && gelenAlt.length) g.takimlar.push(gelenAlt.pop()); });
      gruplar.forEach(g => g.takimlar.forEach(id => { D.lig[id].seviye = L; D.lig[id].grup = g.id; }));
    }
    herInsan(D, t => {
      const yeni = grupAdi(D.gruplar[t.grup]), eski = eskiGrup[t.id], oz = ozetler[t.id];
      if (oz.durum === 'yuksel') H(t.id, `TEBRİKLER, bir üst lige yükseldin! Eski grubun: ${eski}. Yeni grubun: ${yeni}. Gelirlerin de artıyor.`);
      else if (oz.durum === 'dus') H(t.id, `Küme düştün. Eski grubun: ${eski}. Yeni grubun: ${yeni}.`);
      else H(t.id, `Yeni sezonda grubun: ${yeni}.`);
    });
    // oyuncular: yaşlanma, gelişim, emeklilik; altyapı
    for (const t of D.lig) {
      const kalan = [];
      for (const o of t.kadro) {
        if (o.sozlesme != null && o.sozlesme <= genel.sezon && !o.sonSezon) {
          const yenile = !t.insan && r() < (o.yas <= 31 ? 0.8 : 0.4);
          if (yenile) { o.sozlesme = genel.sezon + 1 + r.int(0, 2); o.maas = Math.max(o.maas, maasHesapla(o)); }
          else {
            if (t.insan) H(t.id, `${o.ad} sözleşmesi bittiği için kulüpten bedelsiz ayrıldı.`);
            transferKaydi(D, o, t.id, null, 0, 'sozlesme'); o.kk = { mac: 0, gol: 0, asist: 0 }; o.sozlesme = null; o.moral = 70;
            if (o.yas < 34) D.serbestHavuz.push(o);
            continue;
          }
        }
        if (o.sonSezon) {
          if (t.insan && t.u) { t.u.emekliler.push({ ad: o.ad, mevki: o.mevki, kk: o.kk, kariyer: o.kariyer, sezon: D.sezonNo }); H(t.id, `${o.ad} futbolu bıraktı. Kulüpte ${o.kk.mac} maç, ${o.kk.gol} gol.`); }
          continue;
        }
        gecmisKapat(D, o, t.id); gelisim(r, o); o.yas++;
        o.sezon = { mac: 0, gol: 0, asist: 0, puanTop: 0, xg: 0, sari: 0 }; o.form = 0; o.kondisyon = 1; o.ceza = 0; o.sakat = 0;
        o.maas = Math.max(o.maas, yuvarla(maasHesapla(o) * 0.9, 3));
        kalan.push(o);
      }
      t.kadro = kalan;
      const set = new Set(t.kadro.map(o => o.ad));
      const gencler = [];
      const sayi = t.insan ? 2 + Math.floor(tl(t, 'altyapi') / 7) : 1 + Math.floor(tl(t, 'altyapi') / 8);
      for (let i = 0; i < sayi; i++) { const g = gencUret(r, D, t, [16, 17]); g.katilis = D.sezonNo + 1; gencler.push(g); }
      if (t.insaat) { t.tesis[t.insaat.tesis] = Math.min(20, tl(t, t.insaat.tesis) + 1); t.insaat = null; }
      if (t.insan) { t.altyapi = t.altyapi.concat(gencler).slice(-altyapiKapasite(t)); H(t.id, `Altyapından ${gencler.length} genç oyuncu geldi. Kulüp ekranından inceleyebilirsin.`); }
      else {
        gencler.sort((a, b) => b.pot - a.pot); gencler.slice(0, Math.max(1, gencler.length - 1)).forEach(g => t.kadro.push(g));
        // yapay zekâ tesis yatırımı ve ekip yenilemesi
        for (let i = 0; i < 2; i++) { const k = [...TESIS_ANAHTAR].sort((a, b) => tl(t, a) - tl(t, b))[0]; const c = tesisMaliyet(tl(t, k)); if (tl(t, k) < TESIS_AI_UST[t.seviye] && t.butce > c * 2.5) { t.tesis[k]++; t.butce = yuvarla(t.butce - c, 3); } }
        for (const k of ROL_ANAHTAR) if (el(t, k) < EKIP_BAS[t.seviye][0]) t.ekip[k] = ekipUret(r, k, r.int(EKIP_BAS[t.seviye][0], EKIP_BAS[t.seviye][1]));
        // yapay zekâ kadroyu seviyesine göre tamamlar ve güçlendirir
        const [lo, hi] = ARALIK[t.seviye];
        const hedef = sinir(Math.round(takimGucu(ilk11(t).dizilis)), lo, hi);
        if (takimGucu(ilk11(t).dizilis) < lo) {
          for (let i = 0; i < 3; i++) { const zayif = [...t.kadro].sort((a, b) => guc(a) - guc(b)).find(x => x.mevki !== 'KL'); if (zayif) t.kadro = t.kadro.filter(x => x !== zayif); }
          for (let i = 0; i < 3; i++) { const o = tekilAd(oyuncuUret(r, r.pick(MEVKI_HAVUZ.filter(m => m !== 'KL')), lo + r.int(0, 3), ++D.sonId), set, D.sonId); o.maas = maasHesapla(o); o.kk = { mac: 0, gol: 0, asist: 0 }; o.kariyer.asist = 0; t.kadro.push(o); }
        }
        while (t.kadro.length < 22) { const m = r.pick(MEVKI_HAVUZ); const o = tekilAd(oyuncuUret(r, m, hedef + r.int(-6, 0), ++D.sonId), set, D.sonId); o.maas = maasHesapla(o); o.kk = { mac: 0, gol: 0, asist: 0 }; o.kariyer.asist = 0; t.kadro.push(o); }
        t.taktik = taktikSec(r, hedef, t.seviye);
      }
      // kadro güvenliği: en az 2 kaleci ve 18 oyuncu (menajer için yönetim ucuz serbest oyuncularla tamamlar)
      { const [lo] = ARALIK[t.seviye]; let eklenen = 0;
        const ekle = m => { const o = tekilAd(oyuncuUret(r, m, lo - 3 + r.int(0, 3), ++D.sonId), set, D.sonId); o.maas = maasHesapla(o); o.kk = { mac: 0, gol: 0, asist: 0 }; o.kariyer.asist = 0; o.moral = 65; o.sozlesme = D.sezonNo + 1; t.kadro.push(o); eklenen++; };
        while (t.kadro.filter(o => o.mevki === 'KL').length < 2) ekle('KL');
        while (t.kadro.length < (t.insan ? 18 : 22)) ekle(r.pick(MEVKI_HAVUZ.filter(m => m !== 'KL')));
        if (t.insan && eklenen) H(t.id, `Kadro eksik kaldığı için yönetim ${eklenen} serbest oyuncuyla 1 yıllık sözleşme imzaladı.`); }
      t.guc = takimGucu(ilk11(t).dizilis);
      for (const o of t.kadro) {
        const p = o.yas >= 37 ? 1 : o.yas >= 35 ? 0.6 : o.yas >= 33 ? 0.3 : 0;
        if (r() < p) { o.sonSezon = true; if (t.insan) H(t.id, `${o.ad} (${o.yas}) bu sezonun son sezonu olacağını açıkladı.`); }
      }
      t.secilen = null;
    }
    D.serbestHavuz = D.serbestHavuz.slice(-80);
    D.sezonNo++; D.slot = 0; D.sezonBitti = false;
    for (const t of D.lig) for (const o of t.kadro) { if (o.sozlesme == null) o.sozlesme = D.sezonNo + (o.id % 3); if (o.moral == null) o.moral = 70; }
    herInsan(D, t => {
      t.u.izlenen = {}; t.u.sezonOzet = null; t.u.kupaTam = {};
      const biten = t.kadro.filter(o => o.sozlesme === D.sezonNo); if (biten.length) H(t.id, `${biten.length} oyuncunun sözleşmesi bu sezon sonunda bitiyor: ${biten.slice(0, 5).map(o => o.ad).join(', ')}${biten.length > 5 ? ' ve diğerleri' : ''}. Yenilemezsen bedelsiz giderler.`);
      sponsorTeklifleri(D); H(t.id, 'Yeni sezon için 3 sponsor teklifi geldi. Kulüp ekranından seç.');
    });
    for (const g of D.gruplar) fiksturKur(D, g);
    kupaBaslat(D);
    D.pazar = [];
    herInsan(D, t => { bildir(D, `${D.sezonNo}. sezon başladı! ${grupAdi(D.gruplar[t.grup])}.`, 'bilgi'); [...(haber[t.id] || [])].reverse().forEach(x => bildir(D, x, 'kulup')); });
    D.benim = aktif;
    pazarYenile(D);
    return haber[aktif] || [];
  }
  function gelisim(r, o) {
    const anahtar = o.mevki === 'KL' ? ['ref', 'yer', 'pas', 'fiz'] : ['hiz', 'sut', 'pas', 'top', 'sav', 'fiz'];
    for (const k of anahtar) {
      let d = 0;
      if (o.yas <= 23) d = guc(o) < o.pot ? r.int(0, 4) : r.int(0, 1);
      else if (o.yas <= 29) d = guc(o) < o.pot ? r.int(0, 2) : r.int(-1, 1);
      else if (o.yas <= 32) d = (k === 'hiz' || k === 'fiz') ? r.int(-3, 0) : r.int(-1, 1);
      else d = (k === 'hiz' || k === 'fiz') ? r.int(-4, -1) : r.int(-2, 0);
      o.oz[k] = sinir(o.oz[k] + d, 15, 97);
    }
  }
  function genciAl(D, id) {
    const t = D.lig[D.benim]; const g = t.altyapi.find(x => x.id === id);
    if (!g) return { ok: false, mesaj: 'Oyuncu bulunamadı.' };
    if (t.kadro.length >= 30) return { ok: false, mesaj: 'Kadron dolu.' };
    t.altyapi = t.altyapi.filter(x => x !== g); g.genc = false; g.moral = 80; sozlesmeVer(D, g, 3); t.kadro.push(g);
    return { ok: true, mesaj: `${g.ad} A takıma yükseldi!` };
  }
  function genciBirak(D, id) {
    const t = D.lig[D.benim]; const g = t.altyapi.find(x => x.id === id);
    t.altyapi = t.altyapi.filter(x => x !== g);
    return { ok: true, mesaj: `${g ? g.ad : 'Oyuncu'} serbest bırakıldı.` };
  }
  function efsaneler(D) {
    const t = D.lig[D.benim];
    const aktif = t.kadro.map(o => ({ ad: o.ad, mevki: o.mevki, mac: o.kk.mac, gol: o.kk.gol, asist: o.kk.asist, aktif: true }));
    const eski = D.emekliler.map(e => ({ ad: e.ad, mevki: e.mevki, mac: e.kk.mac, gol: e.kk.gol, asist: e.kk.asist, aktif: false }));
    return aktif.concat(eski).filter(x => x.mac > 0).sort((a, b) => b.mac - a.mac || b.gol - a.gol).slice(0, 12);
  }

  const API = { HAFTA_SAYISI, GUN_SAYISI, SEVIYE, GRUP_SAYI, KUPA_TURLARI, RENKLER, yeniOyun, hazirla, slotOyna, siradakiniOyna, yeniSezon, tablo, gorunurTablo, bolge, izlenmemisHafta, izlenmemisMac, eskiMaclariAc, benimMaclar, krallar, rakipAnalizi, siradakiMac, hazirlikMaci,
    teklifVer, artirmaDurumu, rezerve, oyuncuSat, satisaCikar, satistanCek, satistaMi, transferGecmisi, transferGecmisiKur, oyuncuGecmisi, genciAl, genciBirak, efsaneler, deger, para, ikiYuzFarki, potansiyelAraligi, macAnahtari, kupaAnahtari, kupaYolu,
    kimlikKontrol, kimlikGuncelle, kulupDevral, devralinacakKulup, aiTamamla, uYeni, maasHesapla, UALAN, insanlar, benimMax, kupaMac, kupaElendi, sezonOzeti, sozlesmeTalebi, sozlesmeYenile, liderlik, kaptanBul, kaptanYap, sponsorSec, TESIS, TESIS_ANAHTAR, ROLLER, ROL_ACIK, ROL_ANAHTAR, ODAK, YOGUNLUK, OZ_AD, tesisMaliyet, tesisSure, tesisBakim, tesisEtki, tesisYukselt, ekipAl, ekipMaas, ekipIstekli, ekipEnAzLig, antrenmanAyarla, asistanPlani, egitimCarpani, altyapiKapasite, gencAra, gencImzala, gencAramaUcreti, absGun, kisaltma, grupAdi, guc, takimGucu, ilk11 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else kok.Oyun = API;
})(typeof window !== 'undefined' ? window : globalThis);
