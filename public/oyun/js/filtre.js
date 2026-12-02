// Kulüp adı denetimi: küfür / hakaret ve gerçek kulüp adı engeli.
// Not: Supabase aşamasında aynı kontrol sunucuda da yapılacak (istemci kontrolü atlanabilir).
(function (kok) {
  'use strict';
  // harf benzetmelerini ve Türkçe karakterleri sadeleştir: "S1KT1R" -> "siktir"
  function sade(s) {
    return String(s).toLocaleLowerCase('tr')
      .replace(/[ıi̇]/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[âàá]/g, 'a').replace(/[îí]/g, 'i').replace(/[ûú]/g, 'u')
      .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/@/g, 'a').replace(/\$/g, 's').replace(/€/g, 'e')
      .replace(/(.)\1{2,}/g, '$1$1');
  }
  // uzun kökler: kelimenin herhangi bir yerinde geçerse engellenir (boşluklar silinerek de bakılır)
  const UZUN = ['orospu', 'orspu', 'siktir', 'sikik', 'sikis', 'sikim', 'sikerim', 'sikeyim', 'yarrak', 'amcik', 'amina', 'aminak', 'aminako', 'kahpe', 'pezevenk', 'pezeveng', 'gavat', 'yavsak', 'serefsiz', 'pust', 'dalyarak', 'tasak', 'surtuk', 'kaltak', 'ibne', 'gotveren', 'gotlek', 'yarak', 'dick', 'oc', 'pic', 'amk', 'mk', 'aq', 'sik', 'got', 'yrk', 'ananı', 'anani', 'bacini', 'bacına', 'gerizekali', 'zibidi', 'haysiyetsiz', 'fahise', 'kerhane', 'godos', 'puşt',
    'fuck', 'shit', 'bitch', 'cunt',  'pussy', 'whore', 'nazi', 'hitler', 'nigger', 'nigga', 'faggot'];
  // kısa kökler sadece tek başına kelime olarak ya da kelime başında engellenir (yanlış alarmı azaltmak için)
  const KISA = new Set(['yarak', 'dick', 'oc', 'pic', 'amk', 'mk', 'aq', 'sik', 'got', 'yrk', 'pust', 'ibne', 'gavat', 'nazi']);
  const KELIME_BASI = ['sik', 'got', 'pic', 'amk'];
  // gerçek kulüp/turnuva adları (marka karışıklığını önlemek için)
  const GERCEK = ['galatasaray', 'fenerbahce', 'besiktas', 'trabzonspor', 'basaksehir', 'bursaspor', 'goztepe', 'samsunspor', 'kasimpasa', 'konyaspor', 'kayserispor', 'sivasspor', 'antalyaspor', 'alanyaspor', 'rizespor', 'eyupspor', 'gaziantep', 'hatayspor', 'karagumruk', 'kocaelispor', 'genclerbirligi', 'ankaragucu', 'altay', 'adanaspor', 'adana demir', 'super lig', 'superlig', 'sampiyonlar ligi', 'uefa', 'fifa', 'tff',
    'real madrid', 'barcelona', 'manchester', 'liverpool', 'chelsea', 'arsenal', 'tottenham', 'juventus', 'inter', 'milan', 'bayern', 'dortmund', 'psg', 'paris saint', 'ajax', 'benfica', 'porto', 'atletico', 'napoli', 'roma'];
  function kontrol(ad, opts) {
    opts = opts || {};
    const ham = String(ad || '').replace(/\s+/g, ' ').trim();
    const en = opts.min || 3, ek = opts.max || 24;
    if (ham.length < en) return { ok: false, mesaj: `En az ${en} karakter olmalı.` };
    if (ham.length > ek) return { ok: false, mesaj: `En fazla ${ek} karakter olabilir.` };
    if (!/^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû0-9 .'\-&]+$/.test(ham)) return { ok: false, mesaj: 'Sadece harf, rakam, boşluk ve . - \' & kullanılabilir.' };
    if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(ham)) return { ok: false, mesaj: 'En az bir harf içermeli.' };
    const s = sade(ham);
    const kelimeler = s.split(/[^a-z]+/).filter(Boolean);
    const bitisik = kelimeler.join('');
    for (const k of UZUN) {
      if (KISA.has(k)) { if (kelimeler.includes(k)) return yasak(); continue; }
      if (bitisik.includes(k)) return yasak();
    }
    for (const k of KELIME_BASI) if (kelimeler.some(w => w.startsWith(k) && w.length <= k.length + 4)) return yasak();
    for (const g of GERCEK) { const gs = g.replace(/ /g, ''); if (gs.length <= 6 ? kelimeler.includes(gs) || (g.includes(' ') && bitisik.includes(gs)) : bitisik.includes(gs)) return { ok: false, mesaj: 'Gerçek bir kulüp ya da turnuva adı kullanılamaz. Kendine özgü bir ad seç.' }; }
    if (opts.kullanilan && opts.kullanilan.some(x => sade(x).replace(/[^a-z]/g, '') === bitisik)) return { ok: false, mesaj: 'Bu ad başka bir kulüpte kullanılıyor.' };
    return { ok: true, ad: ham };
  }
  const yasak = () => ({ ok: false, mesaj: 'Bu ad uygun değil. Lütfen küfür ya da hakaret içermeyen bir ad seç.' });
  const Filtre = { kontrol, sade };
  if (typeof module !== 'undefined' && module.exports) module.exports = Filtre; else kok.Filtre = Filtre;
})(typeof window !== 'undefined' ? window : globalThis);
