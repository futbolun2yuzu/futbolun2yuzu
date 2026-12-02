// Depo katmanı: oyunun kaydını nerede tuttuğumuzu tek yerde toplar.
// Şimdilik tarayıcının IndexedDB'si (558 kulüplük dünya localStorage'a sığmaz).
// Supabase aşamasında sadece bu dosya değişecek: yukle() -> select, kaydet() -> upsert, sil() -> delete.
(function (kok) {
  'use strict';
  const VT = 'f2y-menajer', TABLO = 'kayit', ANAHTAR = 'oyun-v2';
  let vtSoz = null;
  function vt() {
    if (vtSoz) return vtSoz;
    vtSoz = new Promise((coz, red) => {
      if (!kok.indexedDB) return red(new Error('IndexedDB yok'));
      const ist = kok.indexedDB.open(VT, 1);
      ist.onupgradeneeded = () => ist.result.createObjectStore(TABLO);
      ist.onsuccess = () => coz(ist.result);
      ist.onerror = () => red(ist.error);
    });
    return vtSoz;
  }
  function islem(mod, fn) {
    return vt().then(db => new Promise((coz, red) => {
      const tx = db.transaction(TABLO, mod); const st = tx.objectStore(TABLO);
      const ist = fn(st); tx.oncomplete = () => coz(ist && ist.result); tx.onerror = () => red(tx.error); tx.onabort = () => red(tx.error);
    }));
  }
  const Depo = {
    tur: 'tarayici',
    _bellek: null,
    async yukle() {
      try { const d = await islem('readonly', st => st.get(ANAHTAR)); return d || null; } catch (e) { return Depo._bellek; }
    },
    async kaydet(durum) {
      Depo._bellek = durum;
      try { await islem('readwrite', st => st.put(durum, ANAHTAR)); return true; } catch (e) { console.warn('Kayıt yazılamadı', e); return false; }
    },
    async sil() {
      Depo._bellek = null;
      try { await islem('readwrite', st => st.delete(ANAHTAR)); } catch (e) {}
      try { localStorage.removeItem('f2y-menajer-kayit-v1'); } catch (e) {}
    }
  };
  // ---- Online: Supabase ile giriş ve sunucu işlemleri
  const A = kok.F2Y_AYAR || {};
  let sb = null;
  const istemci = () => { if (!sb && kok.supabase) sb = kok.supabase.createClient(A.url, A.anahtar, { auth: { persistSession: true, autoRefreshToken: true } }); return sb; };
  const hataMetni = e => {
    const m = (e && e.message) || String(e);
    if (/Invalid login credentials/i.test(m)) return 'E-posta ya da şifre hatalı.';
    if (/already registered|already been registered/i.test(m)) return 'Bu e-posta ile zaten kayıt olunmuş. Giriş yap.';
    if (/Password should be at least/i.test(m)) return 'Şifre en az 6 karakter olmalı.';
    if (/Email not confirmed/i.test(m)) return 'E-postanı henüz onaylamadın. Gelen kutuna bak.';
    if (/rate limit/i.test(m)) return 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.';
    if (/valid email|invalid format|Unable to validate email/i.test(m)) return 'Geçerli bir e-posta adresi yaz.';
    return m;
  };
  Depo.online = {
    acik: !!A.online,
    hazir: () => !!istemci(),
    async oturum() { const c = istemci(); if (!c) return null; const { data } = await c.auth.getSession(); return data && data.session; },
    async giris(eposta, sifre) { const { data, error } = await istemci().auth.signInWithPassword({ email: eposta, password: sifre }); if (error) return { ok: false, mesaj: hataMetni(error) }; return { ok: true, oturum: data.session }; },
    async kayitOl(eposta, sifre) {
      const { data, error } = await istemci().auth.signUp({ email: eposta, password: sifre, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return { ok: false, mesaj: hataMetni(error) };
      if (!data.session) return { ok: true, onayGerekli: true, mesaj: 'Kayıt tamam! E-postana gelen onay bağlantısına tıkla, sonra buradan giriş yap.' };
      return { ok: true, oturum: data.session };
    },
    async sifreSifirla(eposta) { const { error } = await istemci().auth.resetPasswordForEmail(eposta, { redirectTo: location.origin + location.pathname }); return error ? { ok: false, mesaj: hataMetni(error) } : { ok: true, mesaj: 'Şifre sıfırlama bağlantısı e-postana gönderildi.' }; },
    async yeniSifre(sifre) { const { error } = await istemci().auth.updateUser({ password: sifre }); return error ? { ok: false, mesaj: hataMetni(error) } : { ok: true, mesaj: 'Şifren güncellendi.' }; },
    async cikis() { const c = istemci(); if (c) await c.auth.signOut(); },
    dinle(fn) { const c = istemci(); if (c) c.auth.onAuthStateChange((olay, oturum) => fn(olay, oturum)); },
    async islem(govde) {
      const o = await Depo.online.oturum();
      if (!o) return { ok: false, oturumYok: true, mesaj: 'Oturumun kapanmış. Tekrar giriş yap.' };
      try {
        const r = await fetch(A.url + '/functions/v1/oyun', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + o.access_token, apikey: A.anahtar }, body: JSON.stringify(govde) });
        const j = await r.json().catch(() => ({ ok: false, mesaj: 'Sunucudan beklenmeyen cevap (' + r.status + ').' }));
        return j;
      } catch (e) { return { ok: false, ag: true, mesaj: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.' }; }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Depo; else kok.Depo = Depo;
})(typeof window !== 'undefined' ? window : globalThis);
