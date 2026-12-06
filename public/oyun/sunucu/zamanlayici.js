// F2Y Menajer · maç saati işi (GitHub Actions'ta Node ile çalışır)
// Zamanı gelen maç saatlerini oynatır (12:00, 16:00 kupa, 21:00 TSİ), sezon bitince ertesi gün yeni sezonu başlatır.
'use strict';
const O = require('../js/oyun.js');
const Dunya = require('../js/dunya.js');

const TSI = 3 * 3600 * 1000; // Türkiye saati UTC+3 (yaz saati yok)
function gunBasi(isoGun) { const [y, m, d] = isoGun.split('-').map(Number); return Date.UTC(y, m - 1, d) - TSI; } // o günün 00:00 TSİ (UTC ms)
function isoGunTSI(ms) { const d = new Date(ms + TSI); return d.toISOString().slice(0, 10); }
function slotZamani(D, i) { const s = D.takvim[i]; const [hh, mm] = s.saat.split(':').map(Number); return gunBasi(D.baslangic) + s.gun * 86400000 + (hh * 60 + mm) * 60000; }
// yeni sezon: son maç gününün ertesi günü 12:00'de başlar (bir gece dinlenme)
function yeniSezonZamani(D) { return gunBasi(D.baslangic) + O.GUN_SAYISI * 86400000 + 12 * 3600000; }
function ilkGun(simdi) { const bugun = isoGunTSI(simdi); const oglen = gunBasi(bugun) + 12 * 3600000 - 15 * 60000; return simdi < oglen ? bugun : isoGunTSI(simdi + 86400000); }

async function zamanla(db, simdi, kayit = console.log) {
  let meta = await db.meta();
  if (!meta) {
    kayit('Dünya yok, kuruluyor…');
    const D = O.yeniOyun(Math.floor(Math.random() * 2e9), null);
    D.baslangic = ilkGun(simdi);
    await db.hepsiniYaz(Dunya.parcala(D), true);
    kayit(`Dünya kuruldu. İlk maç günü: ${D.baslangic} 12:00`);
    return { durum: 'kuruldu' };
  }
  if (meta.kilit && simdi - meta.kilit < 10 * 60 * 1000) { kayit('Başka bir iş çalışıyor, çıkılıyor.'); return { durum: 'kilitli' }; }
  // yapılacak iş var mı? (dünyayı yüklemeden önce hafif kontrol)
  const Dm = { ...meta };
  const isVar = (!Dm.sezonBitti && Dm.slot < Dm.takvim.length && slotZamani(Dm, Dm.slot) <= simdi) || (Dm.sezonBitti && simdi >= yeniSezonZamani(Dm));
  if (!isVar) { kayit(`Zamanı gelmiş maç yok. Sıradaki: ${Dm.sezonBitti ? 'yeni sezon' : new Date(slotZamani(Dm, Dm.slot)).toISOString()}`); return { durum: 'bos' }; }
  await db.metaYamala({ kilit: simdi });
  try {
    const p = await db.hepsiniOku();
    const D = Dunya.birlestir(p);
    O.hazirla(D);
    // menajerlerin oyuna sattığı oyuncuların kayıtları
    const tk = await db.transferKayitlari();
    for (const x of tk.reverse()) D.transferler.unshift(x.veri);
    O.transferGecmisiKur(D);
    let n = 0;
    for (let tur = 0; tur < 60; tur++) {
      if (!D.sezonBitti && D.slot < D.takvim.length && slotZamani(D, D.slot) <= simdi) { const s = O.slotOyna(D); n++; kayit(`Oynandı: ${s.gun + 1}. gün ${s.saat} (${s.tip})`); continue; }
      if (D.sezonBitti && simdi >= yeniSezonZamani(D)) { const bas = isoGunTSI(yeniSezonZamani(D)); O.yeniSezon(D); D.baslangic = bas; n++; kayit(`${D.sezonNo}. sezon başladı (${bas}).`); continue; }
      break;
    }
    D.kilit = null;
    const par = Dunya.parcala(D); par.ayar.meta.kilit = null;
    await db.hepsiniYaz(par, false);
    if (tk.length) await db.transferKayitSil(tk.map(x => x.id));
    kayit(`${n} adım işlendi.`);
    return { durum: 'tamam', adim: n };
  } catch (e) {
    await db.metaYamala({ kilit: null });
    throw e;
  }
}
module.exports = { zamanla, slotZamani, yeniSezonZamani, ilkGun, gunBasi, isoGunTSI };
