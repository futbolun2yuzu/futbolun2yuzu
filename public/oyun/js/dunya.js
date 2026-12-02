// F2Y Menajer · dünyayı veritabanı satırlarına bölme / birleştirme ve istemci görünümü
// Hem tarayıcıda, hem Node'da (GitHub zamanlayıcısı), hem Deno'da (Supabase fonksiyonu) çalışır.
(function (kok) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./oyun.js') : kok.Oyun;

  const META_ALAN = ['v', 'seed', 'sezonNo', 'slot', 'sonId', 'takvim', 'baslangic', 'sezonBitti', 'sampiyonlar', 'serbestHavuz', 'ekipPazari', 'ekipPazariGun'];
  const hafifKulup = t => ({ id: t.id, grup: t.grup, seviye: t.seviye, ad: t.ad, kisa: t.kisa, renk1: t.renk[0], renk2: t.renk[1], amblem: t.amblem, guc: t.guc });

  // D -> satırlar
  function parcala(D) {
    const meta = {}; for (const k of META_ALAN) if (D[k] !== undefined) meta[k] = D[k];
    const teklifler = [];
    const pazar = D.pazar.map(a => {
      for (const k in (a.teklif || {})) teklifler.push({ artirma_id: a.id, kulup_id: +k, ust_limit: a.teklif[k] });
      const { teklif, ...geri } = a; return { id: a.id, kapanis: a.kapanis, veri: geri };
    });
    return {
      ayar: { meta, kupa: D.kupa, transferler: D.transferler.slice(0, 600) },
      kulupler: D.lig.map(t => ({ ...hafifKulup(t), veri: t })),
      gruplar: D.gruplar.map(g => ({ id: g.id, veri: g })),
      pazar, teklifler
    };
  }
  // satırlar -> D (sahibi olan kulüp insandır)
  function birlestir(p) {
    const D = { ...p.ayar.meta, kupa: p.ayar.kupa, transferler: p.ayar.transferler || [], benim: null };
    D.lig = []; for (const r of p.kulupler) { const t = r.veri; t.insan = !!r.sahip; if (r.sahip) t.sahip = r.sahip; else { delete t.sahip; if (t.u) delete t.u; } D.lig[t.id] = t; }
    D.gruplar = []; for (const r of p.gruplar) D.gruplar[r.id] = r.veri;
    const tk = {}; for (const x of (p.teklifler || [])) (tk[x.artirma_id] || (tk[x.artirma_id] = {}))[x.kulup_id] = +x.ust_limit;
    D.pazar = (p.pazar || []).map(r => ({ ...r.veri, teklif: tk[r.id] || {} }));
    return D;
  }

  // ---- istemciye giden görünüm: gizli alanlar (potansiyel, gizli özellikler, tohum, yapay zekâ teklif üst limitleri) çıkarılır
  function oyuncuTemiz(o, D, izleyen) {
    const { pot, gizli, ...g } = o;
    g._d = O.deger(o); g._l = O.liderlik(o);
    const e = D.benim; D.benim = izleyen; g._p = O.potansiyelAraligi(o, izleyen != null ? D : null); D.benim = e;
    return g;
  }
  function kulupTemiz(t, D, izleyen, tam) {
    const g = { ...t, kadro: t.kadro.map(o => oyuncuTemiz(o, D, izleyen)), altyapi: (t.id === izleyen ? (t.altyapi || []).map(o => oyuncuTemiz(o, D, izleyen)) : []) };
    delete g.sahip;
    if (t.id !== izleyen) { delete g.u; g.secilen = null; if (!tam) { delete g.talimat; } }
    else if (g.u) g.u = { ...g.u, gencAdaylar: (g.u.gencAdaylar || []).map(o => oyuncuTemiz(o, D, izleyen)) };
    return g;
  }
  function artirmaTemiz(a, D, izleyen) {
    const e = D.benim; D.benim = izleyen;
    const d = O.artirmaDurumu(D, { ...a, _d: undefined });
    D.benim = e;
    const benim = (a.teklif || {})[izleyen] || 0;
    return { id: a.id, oyuncu: oyuncuTemiz(a.oyuncu, D, izleyen), satici: a.satici, baslangic: a.baslangic, deger: a.deger, kapanis: a.kapanis,
      teklif: benim ? { [izleyen]: benim } : {}, ai: [], _d: { fiyat: d.fiyat, lider: d.lider === izleyen ? izleyen : (d.lider == null ? null : -1), teklifSayisi: d.teklifSayisi } };
  }
  // hafif: tüm kulüplerin kimliği (sunucuda kolonlardan gelir)
  function gorunum(D, izleyen, hafif) {
    const ben = D.lig[izleyen]; const benimG = ben.grup;
    const lig = [];
    for (const h of (hafif || D.lig.filter(Boolean).map(hafifKulup))) lig[h.id] = { id: h.id, grup: h.grup, seviye: h.seviye, ad: h.ad, kisa: h.kisa, renk: [h.renk1, h.renk2], amblem: h.amblem, guc: h.guc, insan: !!h.insan || !!h.sahip, kadro: null, taslak: true };
    for (const t of D.lig) if (t && (t.grup === benimG || t.id === izleyen)) lig[t.id] = kulupTemiz(t, D, izleyen);
    const gruplar = [];
    for (let i = 0; i < 31; i++) gruplar[i] = { id: i, seviye: 0, no: 1, takimlar: [], fikstur: [], sonuclar: [], taslak: true };
    for (const g of D.gruplar) if (g) gruplar[g.id] = g.id === benimG ? g : { id: g.id, seviye: g.seviye, no: g.no, takimlar: g.takimlar, fikstur: [], sonuclar: [], taslak: true };
    const meta = {}; for (const k of META_ALAN) if (k !== 'seed' && k !== 'serbestHavuz' && D[k] !== undefined) meta[k] = D[k];
    return { ...meta, online: true, benim: izleyen, lig, gruplar, kupa: D.kupa, pazar: D.pazar.map(a => artirmaTemiz(a, D, izleyen)), transferler: (D.transferler || []).slice(0, 120) };
  }
  // başka bir grubun tablosu için hafif sonuçlar
  function grupHafif(g) { return { id: g.id, seviye: g.seviye, no: g.no, takimlar: g.takimlar, fikstur: [], sonuclar: g.sonuclar.map(h => (h || []).map(m => ({ ev: m.ev, dep: m.dep, skor: m.skor, xg: m.xg || (m.istatistik ? [m.istatistik[0].xg, m.istatistik[1].xg] : null) }))) }; }

  const Dunya = { META_ALAN, artirmaTemiz, parcala, birlestir, gorunum, kulupTemiz, oyuncuTemiz, grupHafif, hafifKulup };
  if (typeof module !== 'undefined' && module.exports) module.exports = Dunya; else kok.Dunya = Dunya;
})(typeof window !== 'undefined' ? window : globalThis);
