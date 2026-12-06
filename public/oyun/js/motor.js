// Futbolun 2 Yüzü Menajer - maç motoru prototipi
// Bağımlılık yok. Aynı tohum (seed) her zaman aynı sonucu verir.
(function (kok) {
'use strict';

// ---------- Tohumlu rastgele sayı ----------
function rng(seed) {
  let a = seed >>> 0;
  const r = function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.normal = (m, s) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  r.weighted = (items, w) => { let t = 0; for (const x of items) t += w(x); let k = r() * t; for (const x of items) { k -= w(x); if (k <= 0) return x; } return items[items.length - 1]; };
  return r;
}
const sinir = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// ---------- Kurgusal isimler ----------
const TR_AD = ['Ahmet','Mehmet','Mustafa','Ali','Hüseyin','Hasan','İbrahim','Murat','Ömer','Yusuf','Emre','Burak','Serkan','Caner','Onur','Barış','Kaan','Berk','Efe','Mert','Doruk','Kerem','Arda','Eren','Tolga','Volkan','Selim','Taner','Cem','Uğur','Batuhan','Yiğit','Alper','Ozan','Koray','Umut','Sinan','Fatih','Orhan','Rıza','Levent','Tuna','Çağrı','Egemen','Furkan','Görkem','Halil','İlker','Kadir','Nuri','Oğuzhan','Polat','Sarp','Tarık','Ufuk','Yasin','Zafer','Bora','Deniz','Ersin','Abdullah','Anıl','Aras','Atakan','Aykut','Baran','Batu','Cenk','Can','Çınar','Dorukhan','Emir','Enes','Ercan','Erdem','Gökhan','Hakan','Harun','İsmail','Kemal','Mehmet Ali','Metin','Necati','Oğuz','Okan','Ömer Faruk','Recep','Rüzgar','Salih','Sefa','Serdar','Taha','Tayfun','Tuncay','Yunus','Zeki','Alp','Arda Can','Berkay','Cihan','Emre Can','Ertuğrul','Hamza','Kutay','Mertcan','Onurcan'];
const TR_SOY = ['Yıldırım','Aksoy','Kara','Çetin','Doğan','Kılıç','Arslan','Taş','Polat','Öztürk','Aydemir','Başaran','Coşkun','Duman','Erdem','Güler','Işık','Kaplan','Korkmaz','Özdemir','Sarı','Tekin','Uysal','Yalçınkaya','Zengin','Akbulut','Bozkurt','Cengiz','Demirci','Ekinci','Gündoğdu','Karataş','Keskin','Oral','Özkan','Savaş','Şimşek','Toprak','Ünal','Yavuz','Altıntaş','Bayram','Çakır','Durmaz','Erkan','Gök','Kocabaş','Mutlu','Narin','Soylu','Tunç','Uçar','Vural','Yücel','Akyol','Bilgin','Dinç','Ergin','Kurt','Sezer','Acar','Akın','Alkan','Aslantaş','Ateş','Avcı','Aydın','Balcı','Bayrak','Bulut','Çelik','Demir','Elmas','Erdoğdu','Eren','Gençtürk','Gürbüz','Güven','İnce','Kalkan','Karakaya','Kaya','Koç','Kurtuluş','Metin','Orhan','Ozan','Önal','Özer','Sağlam','Şahin','Şen','Tan','Tok','Türkmen','Uzun','Yaman','Yazıcı','Yener','Yıldız','Yılmaz','Zorlu','Akgün','Bakır','Cevher','Dağlı','Erçin','Güneş','Karaca','Kartal','Oruç','Sönmez'];
const YB = [
  { ulke: 'BRA', ad: ['Thiago','Rafael','Lucas','Mateus','Gabriel','Diego','Bruno','Caio','Vitor','Felipe'], soy: ['Moraes','Teixeira','Cardoso','Barbosa','Ribeiro','Campos','Freitas','Nogueira','Pacheco','Rezende'] },
  { ulke: 'SEN', ad: ['Moussa','Cheikh','Ibrahima','Abdou','Mamadou','Pape','Omar','Lamine'], soy: ['Ndiaye','Sarr','Diallo','Faye','Gueye','Mbaye','Cissé','Sow'] },
  { ulke: 'SRB', ad: ['Nikola','Stefan','Marko','Lazar','Dušan','Miloš','Filip','Uroš'], soy: ['Petrović','Jovanović','Marković','Stanković','Ilić','Đorđević','Pavlović','Radić'] },
  { ulke: 'POR', ad: ['Tiago','Rúben','Nuno','Gonçalo','Rui','Pedro','Hugo','André'], soy: ['Ferreira','Correia','Matos','Pinto','Lopes','Monteiro','Carvalho','Sousa'] },
  { ulke: 'NED', ad: ['Daan','Thijs','Sem','Jesse','Lars','Ruben','Bram','Niels'], soy: ['de Vries','Bakker','Visser','Smit','Mulder','Bos','Vos','Peters'] },
  { ulke: 'NGA', ad: ['Chidi','Emeka','Tunde','Segun','Ifeanyi','Kelechi','Obinna','Samuel'], soy: ['Okafor','Adeyemi','Eze','Nwosu','Balogun','Okeke','Ibe','Uchenna'] }
];

// ---------- Kurgusal kulüpler (gerçek kulüp adı/renk birleşimi yok) ----------
const KULUPLER = [
  { ad: 'Boğaziçi FK', kisa: 'BOĞ', renk: ['#1B3A6B', '#E8E8E8'], guc: 79 },
  { ad: 'Çukurova FK', kisa: 'ÇUK', renk: ['#F2A900', '#1A1A1A'], guc: 77 },
  { ad: 'Anadolu Kartalları', kisa: 'ANK', renk: ['#7A1E1E', '#F5D76E'], guc: 76 },
  { ad: 'Ege Rüzgarı', kisa: 'EGE', renk: ['#0E7C86', '#FFFFFF'], guc: 74 },
  { ad: 'Uludağ FK', kisa: 'ULU', renk: ['#2E7D32', '#FFFFFF'], guc: 73 },
  { ad: 'Haliç Spor', kisa: 'HAL', renk: ['#5B2C83', '#F0C808'], guc: 72 },
  { ad: 'Akdeniz Yıldızı', kisa: 'AKD', renk: ['#E85D04', '#0B3954'], guc: 71 },
  { ad: 'Toros Gücü', kisa: 'TOR', renk: ['#3D5A80', '#EE6C4D'], guc: 70 },
  { ad: 'Kapadokya SK', kisa: 'KAP', renk: ['#B5651D', '#FFF3E0'], guc: 69 },
  { ad: 'Mezopotamya FK', kisa: 'MEZ', renk: ['#C1121F', '#FDF0D5'], guc: 68 },
  { ad: 'Trakya Atlıları', kisa: 'TRA', renk: ['#264653', '#E9C46A'], guc: 68 },
  { ad: 'Argeus FK', kisa: 'ARG', renk: ['#6D597A', '#FFFFFF'], guc: 67 },
  { ad: 'Fırat Spor', kisa: 'FIR', renk: ['#118AB2', '#073B4C'], guc: 66 },
  { ad: 'Karadeniz Dalgası', kisa: 'KDZ', renk: ['#00A6A6', '#1D3557'], guc: 66 },
  { ad: 'Göller SK', kisa: 'GÖL', renk: ['#4CC9F0', '#3A0CA3'], guc: 65 },
  { ad: 'Bozkır FK', kisa: 'BOZ', renk: ['#A68A64', '#3E2C23'], guc: 64 },
  { ad: 'Van Gölü SK', kisa: 'VAN', renk: ['#2A9D8F', '#F4A261'], guc: 63 },
  { ad: 'Kızılırmak FK', kisa: 'KIZ', renk: ['#9D0208', '#FFBA08'], guc: 62 }
];

// ---------- Mevkiler ve reyting ağırlıkları ----------
// hiz, sut, pas, top (top sürme), sav (savunma), fiz (fizik); kaleci: ref, yer
const AGIRLIK = {
  KL:  { ref: .55, yer: .35, pas: .05, fiz: .05 },
  STP: { sav: .45, fiz: .30, hiz: .10, pas: .15 },
  SĞB: { sav: .35, hiz: .25, pas: .20, fiz: .15, top: .05 },
  SLB: { sav: .35, hiz: .25, pas: .20, fiz: .15, top: .05 },
  DOS: { sav: .35, pas: .30, fiz: .25, top: .10 },
  MO:  { pas: .40, top: .20, sav: .15, fiz: .10, sut: .10, hiz: .05 },
  OOS: { pas: .35, top: .30, sut: .25, hiz: .10 },
  SĞK: { hiz: .35, top: .30, sut: .20, pas: .15 },
  SLK: { hiz: .35, top: .30, sut: .20, pas: .15 },
  SNT: { sut: .50, fiz: .20, hiz: .20, top: .10 }
};
function guc(o, mevki) {
  const w = AGIRLIK[mevki || o.mevki]; let t = 0;
  for (const k in w) t += (o.oz[k] || 30) * w[k];
  // yanlış mevkide küçük ceza
  if (mevki && mevki !== o.mevki) {
    const yakin = { STP: ['DOS'], DOS: ['STP', 'MO'], MO: ['DOS', 'OOS'], OOS: ['MO', 'SĞK', 'SLK'], SĞK: ['SLK', 'OOS'], SLK: ['SĞK', 'OOS'], SĞB: ['SLB'], SLB: ['SĞB'], SNT: ['OOS'] };
    t *= (yakin[o.mevki] || []).includes(mevki) ? 0.95 : 0.85;
  }
  return Math.round(t);
}

// ---------- Oyuncu üretimi ----------
function oyuncuUret(r, mevki, hedef, id, opts) {
  const yabanci = r() < 0.35;
  let ad, soy, ulke = 'TÜR';
  if (yabanci) { const y = r.pick(YB); ad = r.pick(y.ad); soy = r.pick(y.soy); ulke = y.ulke; }
  else { ad = r.pick(TR_AD); soy = r.pick(TR_SOY); }
  const oz = {};
  const anahtar = mevki === 'KL' ? ['ref', 'yer', 'pas', 'fiz', 'hiz', 'sut', 'top', 'sav'] : ['hiz', 'sut', 'pas', 'top', 'sav', 'fiz'];
  for (const k of anahtar) oz[k] = sinir(Math.round(r.normal(hedef - 14, 9)), 20, 95);
  if (mevki !== 'KL') { oz.ref = 15; oz.yer = 15; }
  // mevkinin önemli özelliklerini hedefe çek
  const w = AGIRLIK[mevki];
  for (const k in w) if (w[k] >= 0.2) oz[k] = sinir(Math.round(r.normal(hedef + 3, 6)), 30, 97);
  const yas = opts && opts.yas ? opts.yas : sinir(Math.round(r.normal(26, 4)), 17, 36);
  const g0 = guc({ oz, mevki });
  const pot = sinir(Math.round(g0 + Math.max(0, 27 - yas) * (0.6 + r() * 2.2)), g0, 95);
  return {
    pot,
    id, ad: ad + ' ' + soy, ulke, mevki, yas, oz,
    // görünmeyen özellikler
    gizli: {
      tutarlilik: sinir(r.normal(0.6, 0.18), 0.15, 1),
      buyukMac: sinir(r.normal(0, 0.5), -1, 1),
      bitiricilik: sinir(r.normal(1, 0.13), 0.7, 1.35)
    },
    form: sinir(r.normal(0, 0.4), -1, 1), kondisyon: 1,
    sezon: { mac: 0, gol: 0, asist: 0, puanTop: 0, xg: 0, sari: 0 }, kariyer: { mac: 0, gol: 0, asist: 0 }
  };
}
const KADRO_SABLON = ['KL','KL','KL','STP','STP','STP','STP','SĞB','SĞB','SLB','SLB','DOS','DOS','MO','MO','OOS','OOS','SĞK','SĞK','SLK','SLK','SNT','SNT','SNT'];
function ligUret(seed) {
  const r = rng(seed); let id = 1;
  return KULUPLER.map((k, i) => {
    const kadro = KADRO_SABLON.map((m, j) => oyuncuUret(r, m, k.guc + (j % 3 === 2 ? -5 : 0) + r.int(-2, 2), id++));
    return { id: i, ...k, kadro, taktik: taktikSec(r, k.guc) };
  });
}
function taktikSec(r, g) {
  const diz = r.pick(['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2']);
  const anlayis = g >= 74 ? r.pick(['Hücum', 'Dengeli', 'Hücum']) : g <= 65 ? r.pick(['Savunma', 'Dengeli']) : r.pick(['Hücum', 'Dengeli', 'Savunma']);
  return { dizilis: diz, anlayis, pres: r.pick(['Yüksek', 'Orta', 'Orta', 'Düşük']) };
}

// ---------- Dizilişler: her slot için mevki ve bölge (sol / merkez / sağ) ----------
const DIZILIS = {
  '4-4-2':   ['KL','SLB:sol','STP:mer','STP:mer','SĞB:sag','SLK:sol','MO:mer','DOS:mer','SĞK:sag','SNT:mer','SNT:mer'],
  '4-3-3':   ['KL','SLB:sol','STP:mer','STP:mer','SĞB:sag','DOS:mer','MO:mer','OOS:mer','SLK:sol','SNT:mer','SĞK:sag'],
  '4-2-3-1': ['KL','SLB:sol','STP:mer','STP:mer','SĞB:sag','DOS:mer','DOS:mer','SLK:sol','OOS:mer','SĞK:sag','SNT:mer'],
  '3-5-2':   ['KL','STP:mer','STP:mer','STP:mer','SLB:sol','DOS:mer','MO:mer','OOS:mer','SĞB:sag','SNT:mer','SNT:mer'],
  '5-3-2':   ['KL','SLB:sol','STP:mer','STP:mer','STP:mer','SĞB:sag','DOS:mer','MO:mer','OOS:mer','SNT:mer','SNT:mer']
};
const ROL = { KL: 'kl', STP: 'def', SĞB: 'def', SLB: 'def', DOS: 'mid', MO: 'mid', OOS: 'mid', SĞK: 'att', SLK: 'att', SNT: 'att' };

function etkin(o, k) { // yorgunluk ve form etkisi
  return (o.oz[k] || 30) * (0.78 + 0.22 * o.kondisyon) * (1 + 0.03 * o.form);
}

// İlk 11 seçimi: kondisyonu düşük olanı dinlendir
function ilk11(takim) {
  const slotlar = DIZILIS[takim.taktik.dizilis].map(s => { const [m, b] = s.split(':'); return { mevki: m, bolge: b || 'mer' }; });
  const kullanildi = new Set(); const dizilis = new Array(slotlar.length);
  const uygun = o => o && !(o.ceza > 0) && !(o.sakat > 0);
  // menajerin seçtiği oyuncular (slot sırasına göre id listesi)
  if (Array.isArray(takim.secilen)) takim.secilen.forEach((id, i) => {
    if (i >= slotlar.length || id == null) return;
    const o = takim.kadro.find(x => x.id === id);
    if (uygun(o) && !kullanildi.has(o.id) && ((slotlar[i].mevki === 'KL') === (o.mevki === 'KL'))) { kullanildi.add(o.id); dizilis[i] = { o, ...slotlar[i], rol: ROL[slotlar[i].mevki] }; }
  });
  slotlar.forEach((s, i) => {
    if (dizilis[i]) return;
    let enIyi = null, enIyiDeger = -1;
    for (const o of takim.kadro) {
      if (kullanildi.has(o.id) || o.ceza > 0 || o.sakat > 0) continue;
      if ((s.mevki === 'KL') !== (o.mevki === 'KL')) continue;
      const d = guc(o, s.mevki) * (o.kondisyon < 0.72 ? 0.8 : 0.85 + 0.15 * o.kondisyon);
      if (d > enIyiDeger) { enIyiDeger = d; enIyi = o; }
    }
    if (!enIyi) enIyi = takim.kadro.find(o => !kullanildi.has(o.id) && uygun(o)) || takim.kadro.find(o => !kullanildi.has(o.id));
    kullanildi.add(enIyi.id); dizilis[i] = { o: enIyi, ...s, rol: ROL[s.mevki] };
  });
  const yedek = takim.kadro.filter(o => !kullanildi.has(o.id) && !(o.ceza > 0) && !(o.sakat > 0)).sort((a, b) => guc(b) - guc(a)).slice(0, 7);
  return { dizilis, yedek };
}
function takimGucu(d) { return Math.round(d.reduce((t, s) => t + guc(s.o, s.mevki), 0) / d.length); }

// ---------- Maç ----------
const ANLAYIS = { 'Hücum': { uret: 1.16, ver: 1.13 }, 'Dengeli': { uret: 1, ver: 1 }, 'Savunma': { uret: 0.84, ver: 0.84 } };
const PRES = { 'Yüksek': { kontrol: 1.06, yorgun: 1.35, arka: 1.12 }, 'Orta': { kontrol: 1, yorgun: 1, arka: 1 }, 'Düşük': { kontrol: 0.95, yorgun: 0.75, arka: 0.92 } };

function macOyna(ev, dep, seed, opts = {}) {
  const r = rng(seed);
  const T = [ev, dep].map((t, i) => {
    const { dizilis, yedek } = ilk11(t);
    const tal = Object.assign({ dk: 70, onde: 'Savunma', geride: 'Hücum', degisiklik: 60 }, t.talimat || {});
    const hizlar = dizilis.filter(s => s.rol === 'att' || s.rol === 'mid').map(s => s.o.oz.hiz);
    const hizOrt = hizlar.reduce((a, c) => a + c, 0) / (hizlar.length || 1);
    return { t, i, dizilis, yedek, tal, hizOrt, anlayis: t.taktik.anlayis, pres: t.taktik.pres, gol: 0, deg: 0,
      st: { sut: 0, isabet: 0, xg: 0, buyuk: 0, buyukKacan: 0, korner: 0, faul: 0, sari: 0, kirmizi: 0, ofsayt: 0, kontrolAn: 0, kurtaris: 0, bolgeSut: { sol: 0, mer: 0, sag: 0 }, bolgeGol: { sol: 0, mer: 0, sag: 0 } } };
  });
  const bireysel = new Map();
  const b = o => { if (!bireysel.has(o.id)) bireysel.set(o.id, { gol: 0, asist: 0, sut: 0, isabet: 0, kilit: 0, xg: 0, kurtaris: 0, top: 0, hata: 0, sari: 0, kirmizi: 0, dk: 0 }); return bireysel.get(o.id); };
  for (const x of T) for (const s of x.dizilis) { s.giris = 0; b(s.o); }
  const olaylar = [];
  const ekle = (dk, tip, takim, metin, ekstra) => olaylar.push({ dk, tip, takim, metin, ...ekstra });
  const sahada = x => x.dizilis.filter(s => !s.cikti);

  function kontrol(x) { // orta saha gücü
    let t = 0, n = 0;
    for (const s of sahada(x)) {
      const w = s.rol === 'mid' ? 1 : s.rol === 'att' ? 0.45 : s.rol === 'def' ? 0.35 : 0.1;
      t += w * (etkin(s.o, 'pas') * .45 + etkin(s.o, 'top') * .25 + etkin(s.o, 'fiz') * .15 + etkin(s.o, 'sav') * .15); n += w;
    }
    return (t / n) * PRES[x.pres].kontrol * (x.i === 0 ? 1.03 : 1);
  }
  function bolgeHucum(x, bolge) {
    const ss = sahada(x).filter(s => (s.rol === 'att' || s.rol === 'mid' || (s.rol === 'def' && s.bolge !== 'mer')) && (s.bolge === bolge || (bolge === 'mer' && s.rol !== 'def')));
    if (!ss.length) return 40;
    return ss.reduce((t, s) => t + etkin(s.o, 'sut') * .3 + etkin(s.o, 'top') * .25 + etkin(s.o, 'hiz') * .25 + etkin(s.o, 'pas') * .2, 0) / ss.length * (0.9 + 0.05 * Math.min(ss.length, 4));
  }
  function bolgeSavunma(x, bolge) {
    const ss = sahada(x).filter(s => (s.rol === 'def' || s.rol === 'mid') && (s.bolge === bolge || s.bolge === 'mer'));
    if (!ss.length) return 40;
    return ss.reduce((t, s) => t + etkin(s.o, 'sav') * .5 + etkin(s.o, 'fiz') * .25 + etkin(s.o, 'hiz') * .25, 0) / ss.length * (0.9 + 0.04 * Math.min(ss.length, 5));
  }
  const buyukMacMi = Math.abs(takimGucu(T[0].dizilis) - takimGucu(T[1].dizilis)) <= 4 && Math.min(ev.guc, dep.guc) >= 72;

  const SURE = 90 + r.int(2, 6);
  for (let dk = 1; dk <= SURE; dk++) {
    // maç içi talimatlar: 70'ten sonra skora göre anlayış değişir
    for (const x of T) if (dk === x.tal.dk) {
      const fark = x.gol - T[1 - x.i].gol;
      if (fark >= 1 && x.tal.onde !== 'Aynı' && x.anlayis !== x.tal.onde) { x.anlayis = x.tal.onde; ekle(dk, 'taktik', x.i, x.tal.onde === 'Savunma' ? `${x.t.ad} skoru korumak için geri çekildi.` : `${x.t.ad} farkı açmak için hücumu sürdürüyor.`); }
      else if (fark <= -1 && x.tal.geride !== 'Aynı' && x.anlayis !== x.tal.geride) { x.anlayis = x.tal.geride; ekle(dk, 'taktik', x.i, `${x.t.ad} skoru değiştirmek için hücuma geçti.`); }
    }
    // değişiklikler: 60, 70, 80'de yorgun oyuncular
    for (const x of T) if (dk === x.tal.degisiklik || dk === x.tal.degisiklik + 12 || dk === x.tal.degisiklik + 22) {
      if (x.deg >= 3) continue;
      const yorgun = sahada(x).filter(s => s.rol !== 'kl').sort((a, c) => a.o.kondisyon - c.o.kondisyon)[0];
      const aday = x.yedek.filter(o => !o.kullanildi && (o.mevki === yorgun.mevki || ROL[o.mevki] === yorgun.rol))[0];
      if (aday && yorgun.o.kondisyon < 0.93) {
        yorgun.cikti = dk; b(yorgun.o).dk = dk; aday.kullanildi = true; x.deg++;
        x.dizilis.push({ o: aday, mevki: yorgun.mevki, bolge: yorgun.bolge, rol: yorgun.rol, giris: dk }); b(aday);
        ekle(dk, 'degisiklik', x.i, `${da(x.t.ad, true)} değişiklik: ${yorgun.o.ad} çıktı, ${aday.ad} girdi.`);
      }
    }
    // yorgunluk
    for (const x of T) for (const s of sahada(x)) s.o.kondisyon = Math.max(0.35, s.o.kondisyon - (s.rol === 'kl' ? 0.0006 : 0.0028 * PRES[x.pres].yorgun * (1.15 - s.o.oz.fiz / 200)));

    const kA = kontrol(T[0]), kB = kontrol(T[1]);
    const pA = Math.pow(kA, 1.6) / (Math.pow(kA, 1.6) + Math.pow(kB, 1.6));
    const hx = r() < pA ? T[0] : T[1]; const dx = T[1 - hx.i];
    hx.st.kontrolAn++;
    // atak bölgesi
    const bolge = r.weighted(['sol', 'mer', 'sag'], z => bolgeHucum(hx, z));
    const oran = 1 + (bolgeHucum(hx, bolge) / bolgeSavunma(dx, bolge) - 1) * 0.75;
    // yüksek pres yapan rakibin arkası, hızlı hücumculara karşı daha açık
    const arka = dx.pres === 'Yüksek' ? sinir(1.06 + 0.3 * (hx.hizOrt - 66) / 20, 0.95, 1.4) : PRES[dx.pres].arka;
    const kontra = hx.anlayis === 'Savunma' && dx.anlayis === 'Hücum';
    const pSut = 0.225 * Math.pow(oran, 1.35) * ANLAYIS[hx.anlayis].uret * ANLAYIS[dx.anlayis].ver * arka * (kontra ? 1.05 : 1) * (hx.i === 0 ? 1.1 : 1);
    // fauller ve kartlar
    if (r() < 0.2) {
      const fs = r.pick(sahada(dx).filter(s => s.rol !== 'kl')); dx.st.faul++;
      const bo = b(fs.o);
      if (r() < 0.004) { // doğrudan kırmızı (nadir)
        fs.cikti = dk; bo.kirmizi = 1; dx.st.kirmizi++;
        ekle(dk, 'kirmizi', dx.i, r.pick([`KIRMIZI KART! ${fs.o.ad} çok sert girdi, hakem direkt kırmızıyı gösterdi. ${dx.t.ad} 10 kişi kaldı.`, `${fs.o.ad} son adam pozisyonunda rakibini düşürdü: direkt kırmızı! ${dx.t.ad} 10 kişi.`]));
      } else if (r() < (0.21 + (fs.o.oz.sav < 55 ? 0.04 : 0)) * (bo.sari ? 0.25 : 1)) { // sarı gören oyuncu daha temkinli
        bo.sari++; dx.st.sari++;
        if (bo.sari === 2) { fs.cikti = dk; dx.st.kirmizi++; ekle(dk, 'kirmizi', dx.i, `İkinci sarı kart! ${fs.o.ad} oyundan atıldı, ${dx.t.ad} 10 kişi kaldı.`); }
        else ekle(dk, 'sari', dx.i, r.pick([`${fs.o.ad} sert müdahalesi sonrası sarı kart gördü.`, `Hakem ${fs.o.ad} için sarı kartını çıkardı.`, `${fs.o.ad} taktik faul yaptı, sarı kart.`]));
      }
    }
    if (r() < 0.028) { hx.st.ofsayt++; }
    if (r() > pSut) { if (r() < 0.045) { hx.st.korner++; } continue; }

    // şut tipi
    const tipR = r(); let tip, xg;
    const pen = 0.006, buyuk = 0.1 * sinir(oran, 0.6, 1.6) * (kontra ? 1.3 : 1), uzak = 0.42 / sinir(oran, 0.7, 1.4);
    if (tipR < pen) { tip = 'penalti'; xg = 0.76; }
    else if (tipR < pen + buyuk) { tip = 'buyuk'; xg = 0.33 + r() * 0.25; }
    else if (tipR < pen + buyuk + uzak) { tip = 'uzak'; xg = 0.025 + r() * 0.05; }
    else { tip = 'ceza'; xg = 0.07 + r() * 0.13; }
    const atakci = sahada(hx).filter(s => s.rol !== 'kl');
    const sutcu = r.weighted(atakci, s => ({ att: 5, mid: 2.4, def: 0.5 }[s.rol]) * Math.pow(s.o.oz.sut / 60, 1.3) * (bolge !== 'mer' && s.bolge === bolge ? 1.5 : 1));
    const asistci = tip === 'penalti' ? null : r() < 0.78 ? r.weighted(atakci.filter(s => s !== sutcu), s => ({ att: 2, mid: 3, def: 1 }[s.rol]) * Math.pow(s.o.oz.pas / 60, 2)) : null;
    const kaleci = sahada(dx).find(s => s.rol === 'kl') || sahada(dx)[0];
    hx.st.sut++; hx.st.xg += xg; hx.st.bolgeSut[bolge]++; const bs = b(sutcu.o); bs.sut++; bs.xg += xg;
    if (asistci) b(asistci.o).kilit++;
    if (tip === 'buyuk') hx.st.buyuk++;
    // isabet ve gol
    const sutKalite = Math.pow(etkin(sutcu.o, 'sut') / 68, 0.8) * sutcu.o.gizli.bitiricilik * (buyukMacMi ? 1 + 0.08 * sutcu.o.gizli.buyukMac : 1);
    const kaleciKalite = Math.pow((etkin(kaleci.o, 'ref') * .6 + etkin(kaleci.o, 'yer') * .4) / 68, 0.9);
    const pIsabet = sinir(({ penalti: 0.82, buyuk: 0.68, ceza: 0.44, uzak: 0.3 }[tip]) * Math.pow(sutKalite, 0.5), 0.1, 0.95);
    const isabetli = r() < pIsabet;
    if (!isabetli) {
      if (tip === 'buyuk') { hx.st.buyukKacan++; ekle(dk, 'kacan', hx.i, metinKacan(r, sutcu.o, hx.t)); }
      else if (r() < 0.35) ekle(dk, 'sut', hx.i, metinAuta(r, sutcu.o, tip));
      if (r() < 0.3) hx.st.korner++;
      continue;
    }
    hx.st.isabet++; bs.isabet++;
    const pGol = sinir((xg / pIsabet) * Math.pow(sutKalite, 0.55) / Math.pow(kaleciKalite, 0.8), 0.02, 0.97);
    if (r() < pGol) {
      hx.gol++; bs.gol++; hx.st.bolgeGol[bolge]++; if (asistci) b(asistci.o).asist++;
      ekle(dk, 'gol', hx.i, metinGol(r, sutcu.o, asistci && asistci.o, tip, bolge), { skor: [T[0].gol, T[1].gol], golcu: sutcu.o.ad, asist: asistci ? asistci.o.ad : null });
    } else {
      dx.st.kurtaris++; b(kaleci.o).kurtaris++;
      if (tip === 'buyuk') hx.st.buyukKacan++;
      ekle(dk, 'kurtaris', dx.i, metinKurtaris(r, kaleci.o, sutcu.o, tip));
      if (r() < 0.4) hx.st.korner++;
    }
  }
  // maç puanları
  const puanlar = [];
  for (const x of T) {
    const kazandi = x.gol > T[1 - x.i].gol, kaybetti = x.gol < T[1 - x.i].gol, yedigi = T[1 - x.i].gol;
    for (const s of x.dizilis) {
      const o = s.o, bo = b(o), dakika = (s.cikti || SURE) - s.giris;
      if (dakika < 1) continue;
      let p = 6.3 + bo.gol * 1.05 + bo.asist * 0.65 + bo.kilit * 0.12 + (bo.isabet - bo.gol) * 0.08 - bo.sari * 0.15 - (bo.sari >= 2 || bo.kirmizi ? 1.2 : 0) + (kazandi ? 0.25 : kaybetti ? -0.2 : 0);
      if (s.rol === 'kl') p += bo.kurtaris * 0.28 - yedigi * 0.32 + (yedigi === 0 ? 0.5 : 0);
      if (s.rol === 'def') p += (yedigi === 0 ? 0.45 : 0) - yedigi * 0.18;
      p += r.normal(0, 0.55 * (1.25 - o.gizli.tutarlilik));
      p += 0.25 * o.form;
      if (dakika < 30) p = 6.3 + (p - 6.3) * 0.6;
      p = Math.round(sinir(p, 4.5, 10) * 10) / 10;
      puanlar.push({ id: o.id, ad: o.ad, takim: x.i, mevki: s.mevki, dk: dakika, puan: p, ...bo });
      o.kariyer.mac++; o.kariyer.gol += bo.gol; o.kariyer.asist = (o.kariyer.asist || 0) + bo.asist;
      if (!opts.kupa) { // kupa maçları lig istatistiklerine ve kart cezalarına sayılmaz
        o.sezon.mac++; o.sezon.gol += bo.gol; o.sezon.asist += bo.asist; o.sezon.puanTop += p; o.sezon.xg += bo.xg;
        // ikinci sarıdan kırmızı: 1 maç (o sarılar birikime sayılmaz); direkt kırmızı: 2 maç; her 4 sarıda 1 maç
        const once = o.sezon.sari || 0, ek = bo.sari >= 2 ? 0 : bo.sari;
        o.sezon.sari = once + ek;
        if (bo.sari >= 2) o.ceza = Math.max(o.ceza || 0, 1);
        if (bo.kirmizi) o.ceza = Math.max(o.ceza || 0, 2);
        if (ek && Math.floor(o.sezon.sari / 4) > Math.floor(once / 4)) o.ceza = Math.max(o.ceza || 0, 1);
      } else if (o.kupaSezon) { o.kupaSezon.mac++; o.kupaSezon.gol += bo.gol; }
      // form: iyi maç formu artırır
      o.form = sinir(o.form * 0.75 + (p - 6.6) * 0.3, -1, 1);
      // sakatlık: yorgun oyuncuda risk
      if (r() < (o.kondisyon < 0.6 ? 0.03 : 0.006)) { o.sakat = r.int(2, 8); ekle(SURE, 'sakat', x.i, `${o.ad} maçın ardından sakatlandı (${o.sakat} maç).`); }
    }
  }
  puanlar.sort((a, c) => c.puan - a.puan);
  olaylar.sort((a, c) => a.dk - c.dk);
  const toplamKontrol = T[0].st.kontrolAn + T[1].st.kontrolAn;
  return {
    ev: ev.id, dep: dep.id, skor: [T[0].gol, T[1].gol], sure: SURE,
    istatistik: T.map(x => ({ ...x.st, xg: Math.round(x.st.xg * 100) / 100, topla: Math.round(100 * x.st.kontrolAn / toplamKontrol) })),
    olaylar, puanlar, macinAdami: puanlar[0],
    ilk11: T.map(x => x.dizilis.filter(s => !s.giris).map(s => ({ ad: s.o.ad, mevki: s.mevki }))),
    taktik: [ev.taktik, dep.taktik], guc: T.map(x => takimGucu(x.dizilis))
  };
}


// ---------- Türkçe ekler (ünlü uyumu) ----------
function sonUnlu(ad) {
  const t = ad.replace(/ (FK|SK)$/, ' $1a').toLocaleLowerCase('tr').replace(/é/g, 'e');
  const u = t.match(/[aeıioöuü](?=[^aeıioöuü]*$)/); return u ? u[0] : 'e';
}
function sonHarf(ad) { if (/ (FK|SK)$/.test(ad)) return 'a'; return ad.slice(-1).toLocaleLowerCase('tr'); }
const UNLU = 'aeıioöuüé';
function nin(ad) { // ilgi eki: Ali'nin, Mert'in
  const u = sonUnlu(ad), h = sonHarf(ad); const v = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[u] || 'i';
  return ad + "'" + (UNLU.includes(h) ? 'n' : '') + v + 'n';
}
function da(ad, takim) { // bulunma eki: takım adlarında iyelikli bileşik -> 'nda
  const u = sonUnlu(ad), h = sonHarf(ad); const v = 'aıou'.includes(u) ? 'a' : 'e';
  if (takim && 'ıiuü'.includes(h) && / /.test(ad) && !/ (FK|SK)$/.test(ad)) return ad + "'n" + 'd' + v;
  return ad + "'" + ('çfhkpsşt'.includes(h) ? 't' : 'd') + v;
}

// ---------- Anlatım metinleri ----------
function metinGol(r, o, a, tip, bolge) {
  const yer = { sol: 'sol kanattan', sag: 'sağ kanattan', mer: 'merkezden' }[bolge];
  if (tip === 'penalti') return r.pick([`GOL! Penaltıda topun başına ${o.ad} geçti ve kaleciyi ters köşeye yatırdı!`, `GOL! ${o.ad} penaltıyı soğukkanlılıkla ağlara gönderdi!`]);
  const asist = a ? r.pick(bolge === 'mer' ? [`${nin(a.ad)} harika ara pasıyla`, `${nin(a.ad)} pasında`, `${nin(a.ad)} ceza sahasına bıraktığı topla`] : [`${nin(a.ad)} ${yer} gelen pasında`, `${nin(a.ad)} harika ara pasıyla`, `${nin(a.ad)} ${yer} ortasında`]) : r.pick(['Kendi çabasıyla', 'Seken topa ilk ulaşan', 'Ceza sahasındaki karambolde']);
  if (tip === 'uzak') return `GOL! ${asist} topu alan ${o.ad}, ceza sahası dışından füze gibi bir şut çıkardı! Top doksana!`;
  if (tip === 'buyuk') return `GOL! ${asist} kaleciyle karşı karşıya kalan ${o.ad} affetmedi!`;
  return r.pick([`GOL! ${asist} ${o.ad} vuruşunu yaptı, top ağlarda!`, `GOL! ${asist} ${o.ad} kafayla topu filelere gönderdi!`, `GOL! ${asist} ${o.ad} yakın direkten bitirdi!`]);
}
function metinKurtaris(r, k, o, tip) {
  if (tip === 'buyuk') return r.pick([`İnanılmaz kurtarış! ${o.ad} karşı karşıya kaldı ama ${k.ad} gole izin vermedi!`, `${k.ad} devleşti! ${nin(o.ad)} yakın mesafeden vuruşunu çıkardı!`]);
  if (tip === 'penalti') return `${k.ad} penaltıyı kurtardı! ${o.ad} üzgün!`;
  return r.pick([`${nin(o.ad)} şutunda ${k.ad} topu kontrol etti.`, `${o.ad} şansını denedi, ${k.ad} köşede topu çeldi.`, `${nin(o.ad)} sert vuruşunda ${k.ad} yerinde.`]);
}
function metinKacan(r, o, t) { return r.pick([`Büyük fırsat! ${o.ad} kaleciyle karşı karşıya kaldı ama topu auta gönderdi!`, `${o.ad} boş pozisyonda topu dışarı vurdu! Tribünler ellerini başına koydu.`, `Direk! ${nin(o.ad)} vuruşunda top direkten döndü!`]); }
function metinAuta(r, o, tip) { return tip === 'uzak' ? `${o.ad} uzaktan denedi, top auta çıktı.` : `${nin(o.ad)} vuruşu üstten auta gitti.`; }

// ---------- Fikstür ve sezon ----------
function fikstur(n, seed) {
  const r = rng(seed); const takimlar = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [takimlar[i], takimlar[j]] = [takimlar[j], takimlar[i]]; }
  const haftalar = []; const arr = [...takimlar];
  for (let h = 0; h < n - 1; h++) {
    const maclar = [];
    for (let i = 0; i < n / 2; i++) { const a = arr[i], c = arr[n - 1 - i]; maclar.push(h % 2 === 0 ? [a, c] : [c, a]); }
    haftalar.push(maclar); arr.splice(1, 0, arr.pop());
  }
  return haftalar.concat(haftalar.map(m => m.map(([a, c]) => [c, a])));
}
function sezonOyna(seed) {
  const lig = ligUret(seed); const fk = fikstur(lig.length, seed + 1);
  const tablo = lig.map(t => ({ id: t.id, o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0, xg: 0, xga: 0, form: [] }));
  const haftalar = [];
  fk.forEach((maclar, h) => {
    const sonuc = maclar.map(([e, d], k) => macOyna(lig[e], lig[d], seed * 1000 + h * 50 + k));
    for (const m of sonuc) {
      const [a, c] = [tablo[m.ev], tablo[m.dep]];
      a.o++; c.o++; a.ag += m.skor[0]; a.yg += m.skor[1]; c.ag += m.skor[1]; c.yg += m.skor[0];
      a.xg += m.istatistik[0].xg; a.xga += m.istatistik[1].xg; c.xg += m.istatistik[1].xg; c.xga += m.istatistik[0].xg;
      if (m.skor[0] > m.skor[1]) { a.g++; c.m++; a.p += 3; a.form.push('G'); c.form.push('M'); }
      else if (m.skor[0] < m.skor[1]) { c.g++; a.m++; c.p += 3; a.form.push('M'); c.form.push('G'); }
      else { a.b++; c.b++; a.p++; c.p++; a.form.push('B'); c.form.push('B'); }
    }
    // maçlar arası toparlanma, ceza ve sakatlık sayaçları
    for (const t of lig) for (const o of t.kadro) {
      o.kondisyon = Math.min(1, o.kondisyon + 0.2 + o.oz.fiz / 1000);
      if (o.ceza > 0 && !sonuc.some(m => m.puanlar.some(p => p.id === o.id))) o.ceza--;
      if (o.sakat > 0) o.sakat--;
      o.kullanildi = false;
    }
    haftalar.push(sonuc);
  });
  tablo.sort((x, y) => y.p - x.p || (y.ag - y.yg) - (x.ag - x.yg) || y.ag - x.ag);
  return { lig, tablo, haftalar };
}

const API = { nin, da, rng, sinir, ligUret, oyuncuUret, macOyna, sezonOyna, fikstur, guc, takimGucu, ilk11, KULUPLER, DIZILIS, AGIRLIK, ROL, KADRO_SABLON, TR_AD, TR_SOY, YB };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else kok.Motor = API;
})(typeof window !== 'undefined' ? window : globalThis);
