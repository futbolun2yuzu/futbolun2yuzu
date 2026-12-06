// F2Y Menajer · sunucu tarafı işlemler (Supabase fonksiyonu içinde çalışır)
// Her istek: kullanıcıyı doğrula -> gerekli satırları yükle -> oyun kuralını uygula -> sadece kendi kulübünü yaz.
// db arayüzü: meta, kupa, hafifKulupler, kulup, kulupler, kulupYaz, kulupSahiplen, grup, pazar, teklifler, teklifYaz,
//             pazarEkle, pazarSil, transferKayitEkle, profil, takmaAdVar, profilEkle, metaYamala
(function (kok) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const O = node ? require('../js/oyun.js') : kok.Oyun;
  const Dunya = node ? require('../js/dunya.js') : kok.Dunya;
  const Filtre = node ? require('../js/filtre.js') : kok.Filtre;
  const METIN_SURUMU = '2026-12-02';
  const KILIT_MS = 10 * 60 * 1000;
  const OKUMA = new Set(['durum', 'saat', 'takim', 'grup', 'mac', 'hazirlik']);
  const kop = x => JSON.parse(JSON.stringify(x));

  // gruptaki maçların hafif hali (anlatımsız) + rakip analizi için özet istatistik
  function sonucHafif(m) {
    const h = { ev: m.ev, dep: m.dep, skor: m.skor, pen: m.pen };
    if (m.istatistik) h.istatistik = m.istatistik.map(s => ({ xg: s.xg, sut: s.sut, topla: s.topla, bolgeSut: s.bolgeSut, bolgeGol: s.bolgeGol }));
    else if (m.xg) h.xg = m.xg;
    if (m.olaylar) h.ayrinti = true;
    return h;
  }
  function gorunumHafif(D, id, hafif) {
    const v = Dunya.gorunum(D, id, hafif);
    const g = v.gruplar[D.lig[id].grup];
    v.gruplar[g.id] = { ...g, sonuclar: g.sonuclar.map(h => (h || []).map(sonucHafif)) };
    // kendi kupa maçları: anlatım ayrıca istenir
    const u = v.lig[id].u; if (u && u.kupaTam) { const kt = {}; for (const t in u.kupaTam) kt[t] = sonucHafif(u.kupaTam[t]); v.lig[id].u = { ...u, kupaTam: kt }; }
    return v;
  }
  function kulupYama(D, id) { return Dunya.kulupTemiz(D.lig[id], D, id); }

  async function dunyaYukle(db, id, hafif) {
    const [meta, kupa, pazar, teklifler, trAyar, trYeni] = await Promise.all([db.meta(), db.kupa(), db.pazar(), db.teklifler(), db.ayar('transferler'), db.transferKayitlari()]);
    const transferler = [...(trYeni || []).map(x => x.veri).reverse(), ...(trAyar || [])].slice(0, 600);
    const D = { ...meta, kupa, transferler, benim: null, lig: [], gruplar: [] };
    for (const h of hafif) D.lig[h.id] = { id: h.id, grup: h.grup, seviye: h.seviye, ad: h.ad, kisa: h.kisa, renk: [h.renk1, h.renk2], amblem: h.amblem, guc: h.guc, insan: !!h.sahip, kadro: [], altyapi: [], tesis: {}, ekip: {}, taktik: { dizilis: '4-4-2', anlayis: 'Dengeli', pres: 'Orta' }, taslak: true };
    const ben = await db.kulup(id); ben.insan = true; D.lig[id] = ben;
    const g = await db.grup(ben.grup); D.gruplar[g.id] = g;
    const digerleri = await db.kulupler(g.takimlar.filter(x => x !== id));
    for (const t of digerleri) { t.insan = !!hafif.find(h => h.id === t.id && h.sahip); D.lig[t.id] = t; }
    const tk = {}; for (const x of teklifler) (tk[x.artirma_id] || (tk[x.artirma_id] = {}))[x.kulup_id] = +x.ust_limit;
    D.pazar = pazar.map(r => ({ ...r.veri, teklif: tk[r.id] || {} }));
    D.benim = id; O.hazirla(D); D.benim = id;
    return D;
  }

  const DIZILISLER = ['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2'];
  function ayarUygula(t, b) {
    if (b.taktik) {
      const x = b.taktik;
      if (x.dizilis && DIZILISLER.includes(x.dizilis)) { if (t.taktik.dizilis !== x.dizilis) t.secilen = null; t.taktik.dizilis = x.dizilis; }
      if (x.anlayis && ['Hücum', 'Dengeli', 'Savunma'].includes(x.anlayis)) t.taktik.anlayis = x.anlayis;
      if (x.pres && ['Yüksek', 'Orta', 'Düşük'].includes(x.pres)) t.taktik.pres = x.pres;
    }
    if (b.talimat) {
      const x = b.talimat;
      t.talimat = { dk: [60, 70, 80].includes(+x.dk) ? +x.dk : 70, onde: ['Savunma', 'Aynı', 'Hücum'].includes(x.onde) ? x.onde : 'Savunma', geride: ['Hücum', 'Aynı'].includes(x.geride) ? x.geride : 'Hücum', degisiklik: [55, 60, 65, 70].includes(+x.degisiklik) ? +x.degisiklik : 60 };
    }
    if ('secilen' in b) {
      if (b.secilen === null) t.secilen = null;
      else if (Array.isArray(b.secilen) && b.secilen.length === 11) { const ids = new Set(t.kadro.map(o => o.id)); t.secilen = b.secilen.map(x => (x != null && ids.has(+x)) ? +x : null); }
    }
    return { ok: true, mesaj: 'Kaydedildi.' };
  }

  async function kayit(db, uid, b, hafif) {
    if (await db.profil(uid)) return { ok: false, mesaj: 'Zaten bir kulübün var.' };
    if (!b.kosullar) return { ok: false, mesaj: "Devam etmek için Kullanım Koşulları'nı kabul etmelisin." };
    const ta = Filtre.kontrol(b.takmaAd, { min: 3, max: 20 }); if (!ta.ok) return { ok: false, mesaj: 'Takma ad: ' + ta.mesaj };
    if (await db.takmaAdVar(ta.ad)) return { ok: false, mesaj: 'Bu takma ad alınmış.' };
    const adlar = { lig: hafif.map(h => ({ id: h.id, ad: h.ad })) };
    const c = O.kimlikKontrol(adlar, b.kimlik || {}, null); if (!c.ok) return c;
    let id = null;
    for (let i = 0; i < 4 && id == null; i++) {
      const aday = O.devralinacakKulup(hafif.map(h => ({ id: h.id, seviye: h.seviye, grup: h.grup, insan: !!h.sahip })), Date.now() + i * 7919);
      if (aday == null) return { ok: false, mesaj: "E Ligi'nde boş kulüp kalmadı. Yakında yeni ligler açılacak." };
      if (await db.kulupSahiplen(aday, uid)) id = aday; else { const h = hafif.find(x => x.id === aday); if (h) h.sahip = 'baskasi'; }
    }
    if (id == null) return { ok: false, mesaj: 'Kulüp ayrılamadı, tekrar dene.' };
    hafif.find(h => h.id === id).sahip = uid;
    const D = await dunyaYukle(db, id, hafif);
    D.lig[id].insan = false; // devralma fonksiyonu boş kulüp bekler
    const once = D.pazar.filter(a => a.satici === id).map(a => a.id);
    const r = O.kulupDevral(D, c.kimlik, Date.now() % 100000, id);
    if (!r.ok) return r;
    D.lig[id].u.onay = { kosullar: new Date().toISOString(), riza: !!b.riza, metinSurumu: METIN_SURUMU };
    for (const aId of once) await db.pazarSil(aId);
    await db.kulupYaz(D.lig[id]);
    await db.profilEkle({ id: uid, takma_ad: ta.ad, kulup_id: id, kosullar_onay: new Date().toISOString(), metin_surumu: METIN_SURUMU, pazarlama_riza: !!b.riza, riza_zamani: b.riza ? new Date().toISOString() : null });
    const h = hafif.find(x => x.id === id); Object.assign(h, { ad: D.lig[id].ad, kisa: D.lig[id].kisa, renk1: D.lig[id].renk[0], renk2: D.lig[id].renk[1], amblem: D.lig[id].amblem });
    return { ok: true, mesaj: r.mesaj, gorunum: gorunumHafif(D, id, hafif) };
  }

  async function islemYap(db, uid, b) {
    const islem = b && b.islem;
    const meta = await db.meta();
    if (!meta) return { ok: false, mesaj: 'Oyun dünyası henüz kurulmadı. Biraz sonra tekrar dene.' };
    if (islem === 'saat') return { ok: true, slot: meta.slot, sezonNo: meta.sezonNo, sezonBitti: !!meta.sezonBitti, kilit: !!meta.kilit };
    const profil = await db.profil(uid);
    const hafif = await db.hafifKulupler();
    if (islem === 'kayit') return kayit(db, uid, b, hafif);
    if (!profil) return { ok: false, kayitGerekli: true, mesaj: 'Önce kulübünü kur.' };
    const id = profil.kulup_id;
    if (!OKUMA.has(islem) && meta.kilit && Date.now() - meta.kilit < KILIT_MS) return { ok: false, mesaj: 'Şu an maçlar oynanıyor. Bir dakika sonra tekrar dene.' };
    const D = await dunyaYukle(db, id, hafif);
    const t = D.lig[id];
    const sonuc = (r, ekstra) => ({ ...r, ...(ekstra || {}) });
    let r, yaz = true, yama = 'kulup';
    switch (islem) {
      case 'durum': return { ok: true, takmaAd: profil.takma_ad, gorunum: gorunumHafif(D, id, hafif) };
      case 'takim': { const k = await db.kulup(+b.id); if (!k) return { ok: false, mesaj: 'Kulüp bulunamadı.' }; return { ok: true, kulup: Dunya.kulupTemiz(k, D, id) }; }
      case 'grup': { const g = await db.grup(+b.id); if (!g) return { ok: false, mesaj: 'Grup bulunamadı.' }; return { ok: true, grup: Dunya.grupHafif(g) }; }
      case 'mac': {
        let m = null;
        if (b.kupa != null) m = (t.u.kupaTam || {})[+b.kupa];
        else { const h = (D.gruplar[t.grup].sonuclar[+b.h] || []); m = h[+b.k]; }
        if (!m) return { ok: false, mesaj: 'Maç bulunamadı.' };
        return { ok: true, mac: m };
      }
      case 'hazirlik': { const k = await db.kulup(+b.rakip); if (!k) return { ok: false, mesaj: 'Rakip bulunamadı.' }; D.lig[k.id] = k; return { ok: true, mac: O.hazirlikMaci(D, k.id, Math.floor(Math.random() * 1e6)) }; }
      case 'izle': if (/^\d+-(\d+-\d+|k\d+)$/.test(String(b.anahtar))) t.u.izlenen[b.anahtar] = true; r = { ok: true }; break;
      case 'okundu': t.u.bildirim.forEach(x => { x.okundu = true; }); r = { ok: true }; break;
      case 'rehber': t.u.rehber = true; r = { ok: true }; break;
      case 'ayar': r = ayarUygula(t, b); break;
      case 'antrenman': r = O.antrenmanAyarla(D, b.plan || {}); break;
      case 'kaptan': r = O.kaptanYap(D, +b.id); break;
      case 'sozlesme': r = O.sozlesmeYenile(D, +b.id, +b.yil, +b.maas); break;
      case 'sponsor': r = O.sponsorSec(D, +b.i); break;
      case 'tesis': r = O.tesisYukselt(D, String(b.tesis)); break;
      case 'genciAl': r = O.genciAl(D, +b.id); break;
      case 'genciBirak': r = O.genciBirak(D, +b.id); break;
      case 'gencImzala': r = O.gencImzala(D, +b.id); break;
      case 'gencAra': {
        const taban = 10000000 + id * 100000; t.u.idSayac = t.u.idSayac || 0; D.sonId = taban + t.u.idSayac;
        r = O.gencAra(D); t.u.idSayac = D.sonId - taban; break;
      }
      case 'kimlik': {
        const c = O.kimlikKontrol(D, b.kimlik || {}, id); if (!c.ok) return c;
        Object.assign(t, c.kimlik); r = { ok: true, mesaj: 'Kulüp kimliği kaydedildi.' }; break;
      }
      case 'ekipAl': {
        r = O.ekipAl(D, String(b.id));
        if (r.ok) await db.metaYamala({ ekipPazari: D.ekipPazari });
        yama = 'ekip'; break;
      }
      case 'teklif': {
        r = O.teklifVer(D, String(b.id), +b.max);
        if (r.ok) await db.teklifYaz(String(b.id), id, D.pazar.find(a => a.id === String(b.id)).teklif[id]);
        yaz = false; yama = 'pazar'; break;
      }
      case 'satisaCikar': {
        const once = new Set(D.pazar.map(a => a.id));
        r = O.satisaCikar(D, +b.id, +b.fiyat);
        if (r.ok) { const a = D.pazar.find(x => !once.has(x.id)); a.ai = null; const { teklif, ...geri } = a; await db.pazarEkle({ id: a.id, kapanis: a.kapanis, veri: geri }); }
        yaz = false; yama = 'pazar'; break;
      }
      case 'satistanCek': {
        const a = D.pazar.find(x => x.id === String(b.id) && x.satici === id);
        if (a && Object.keys(a.teklif || {}).length) return { ok: false, mesaj: 'Teklif gelmiş bir oyuncuyu satıştan çekemezsin.' };
        r = O.satistanCek(D, String(b.id)); if (r.ok) await db.pazarSil(String(b.id));
        yaz = false; yama = 'pazar'; break;
      }
      case 'oyuncuSat': {
        const once = D.transferler.length; r = O.oyuncuSat(D, +b.id);
        if (r.ok && D.transferler.length > once) await db.transferKayitEkle(D.transferler[0]);
        break;
      }
      default: return { ok: false, mesaj: 'Bilinmeyen işlem.' };
    }
    if (yaz && r && (r.ok || islem === 'sozlesme')) await db.kulupYaz(t);
    const cevap = { ok: !!(r && r.ok), mesaj: r && r.mesaj, karsi: r && r.karsi };
    cevap.kulup = kulupYama(D, id);
    if (yama === 'pazar') cevap.pazar = D.pazar.map(a => Dunya.artirmaTemiz(a, D, id));
    if (yama === 'ekip') cevap.ekipPazari = D.ekipPazari;
    return cevap;
  }

  const Islem = { islemYap, METIN_SURUMU, sonucHafif };
  if (node) module.exports = Islem; else kok.Islem = Islem;
})(typeof window !== 'undefined' ? window : globalThis);
