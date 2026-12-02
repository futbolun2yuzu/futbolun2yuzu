// F2Y Menajer · Supabase veritabanı (PostgREST) bağlantısı — Node 20 ve Deno'da çalışır (fetch)
(function (kok) {
  'use strict';
  function DbRest(url, anahtar) {
    const taban = url.replace(/\/$/, '') + '/rest/v1';
    const bas = (ek) => { const h = { apikey: anahtar, 'Content-Type': 'application/json', ...(ek || {}) }; if (!anahtar.startsWith('sb_')) h.Authorization = 'Bearer ' + anahtar; return h; };
    async function istek(yol, secenek = {}) {
      const r = await fetch(taban + yol, { ...secenek, headers: bas(secenek.headers) });
      const metin = await r.text();
      if (!r.ok) throw new Error(`Veritabanı hatası ${r.status} ${yol.split('?')[0]}: ${metin.slice(0, 300)}`);
      return metin ? JSON.parse(metin) : null;
    }
    const enc = encodeURIComponent;
    const tek = a => (a && a[0]) || null;
    const parca = (a, n) => { const s = []; for (let i = 0; i < a.length; i += n) s.push(a.slice(i, i + n)); return s; };
    const kulupSatir = t => { const { sahip, ...veri } = t; return { id: t.id, grup: t.grup, seviye: t.seviye, ad: t.ad, kisa: t.kisa, renk1: t.renk[0], renk2: t.renk[1], amblem: t.amblem, guc: t.guc, veri, guncel: new Date().toISOString() }; };
    const db = {
      async ayar(k) { const r = tek(await istek(`/dunya_ayar?anahtar=eq.${k}&select=deger`)); return r ? r.deger : null; },
      meta() { return db.ayar('meta'); },
      kupa() { return db.ayar('kupa'); },
      async metaYamala(alanlar) { const m = await db.meta(); await istek('/dunya_ayar?anahtar=eq.meta', { method: 'PATCH', body: JSON.stringify({ deger: { ...m, ...alanlar }, guncel: new Date().toISOString() }) }); },
      hafifKulupler() { return istek('/kulupler?select=id,grup,seviye,ad,kisa,renk1,renk2,amblem,guc,sahip&order=id'); },
      async kulup(id) { const r = tek(await istek(`/kulupler?id=eq.${+id}&select=veri,sahip`)); if (!r) return null; const t = r.veri; if (r.sahip) { t.sahip = r.sahip; t.insan = true; } return t; },
      async kulupler(ids) { if (!ids.length) return []; const r = await istek(`/kulupler?id=in.(${ids.map(Number).join(',')})&select=veri,sahip`); return r.map(x => { const t = x.veri; if (x.sahip) { t.sahip = x.sahip; t.insan = true; } return t; }); },
      async kulupYaz(t) { const s = kulupSatir(t); delete s.id; await istek(`/kulupler?id=eq.${+t.id}`, { method: 'PATCH', body: JSON.stringify(s) }); },
      async kulupSahiplen(id, uid) { const r = await istek(`/kulupler?id=eq.${+id}&sahip=is.null`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ sahip: uid }) }); return Array.isArray(r) && r.length === 1; },
      async grup(id) { const r = tek(await istek(`/gruplar?id=eq.${+id}&select=veri`)); return r ? r.veri : null; },
      pazar() { return istek('/pazar?select=id,veri,kapanis'); },
      teklifler() { return istek('/teklifler?select=artirma_id,kulup_id,ust_limit'); },
      async teklifYaz(aId, kulup, max) { await istek('/teklifler?on_conflict=artirma_id,kulup_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ artirma_id: aId, kulup_id: kulup, ust_limit: max }) }); },
      async pazarEkle(row) { await istek('/pazar', { method: 'POST', body: JSON.stringify(row) }); },
      async pazarSil(id) { await istek(`/pazar?id=eq.${enc(id)}`, { method: 'DELETE' }); },
      async transferKayitEkle(veri) { await istek('/transfer_kayit', { method: 'POST', body: JSON.stringify({ veri }) }); },
      transferKayitlari() { return istek('/transfer_kayit?select=id,veri&order=id'); },
      async transferKayitSil(ids) { for (const p of parca(ids, 100)) await istek(`/transfer_kayit?id=in.(${p.join(',')})`, { method: 'DELETE' }); },
      async profil(uid) { return tek(await istek(`/profiller?id=eq.${enc(uid)}&select=*`)); },
      async takmaAdVar(ad) { const temiz = String(ad).replace(/[%_\\,()*]/g, ''); const r = await istek(`/profiller?takma_ad=ilike.${enc(temiz)}&select=id`); return r.length > 0; },
      async profilEkle(p) { await istek('/profiller', { method: 'POST', body: JSON.stringify(p) }); },
      // ---- zamanlayıcı için toplu okuma / yazma
      async hepsiniOku() {
        const [ayarlar, kulupler, gruplar, pazar, teklifler] = await Promise.all([
          istek('/dunya_ayar?select=anahtar,deger'), istek('/kulupler?select=veri,sahip&order=id'), istek('/gruplar?select=id,veri&order=id'), db.pazar(), db.teklifler()]);
        const ayar = {}; for (const a of ayarlar) ayar[a.anahtar] = a.deger;
        return { ayar, kulupler: kulupler.map(x => ({ veri: x.veri, sahip: x.sahip })), gruplar, pazar, teklifler };
      },
      async hepsiniYaz(par, ilk) {
        const simdi = new Date().toISOString();
        await istek('/dunya_ayar?on_conflict=anahtar', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(Object.entries(par.ayar).map(([anahtar, deger]) => ({ anahtar, deger, guncel: simdi }))) });
        for (const p of parca(par.kulupler.map(r => kulupSatir(r.veri)), 40)) await istek('/kulupler?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(p) });
        for (const p of parca(par.gruplar.map(g => ({ id: g.id, veri: g.veri, guncel: simdi })), 8)) await istek('/gruplar?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(p) });
        await istek('/pazar?id=not.is.null', { method: 'DELETE' });
        if (par.pazar.length) await istek('/pazar', { method: 'POST', body: JSON.stringify(par.pazar) });
        if (par.teklifler.length) await istek('/teklifler?on_conflict=artirma_id,kulup_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(par.teklifler) });
      }
    };
    return db;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = DbRest; else kok.DbRest = DbRest;
})(typeof window !== 'undefined' ? window : globalThis);
