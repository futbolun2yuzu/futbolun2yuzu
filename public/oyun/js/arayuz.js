// Futbolun 2 Yüzü Menajer - arayüz
{
const M = window.Motor, O = window.Oyun, Depo = window.Depo, Amblem = window.Amblem;
let D = null, secTakim = null, secMac = null, spoilerAc = false, siralama = null, siraTers = false, secGrup = null;
const $ = s => document.querySelector(s);
const kac = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const para = O.para, vir = x => String(x).replace('.', ',');
const ben = () => D.lig[D.benim];
const rozetHtml = (k, cls = '') => `<span class="rozet ${cls}" style="background:${k.renk[0]};border-color:${k.renk[1]};color:${k.renk[1]}" title="${kac(k.ad)}" aria-hidden="true">${Amblem.svg(k.amblem)}</span>`;
const roz = (id, cls = '') => rozetHtml(D.lig[id], cls);
const botEt = id => D.lig[id].insan ? (id === D.benim ? '' : '<span class="etiket insan" title="Bir menajer yönetiyor">MENAJER</span>') : '<span class="etiket bot" title="Yapay zekâ yönetiyor">BOT</span>';
const yildiz = ([a, b]) => { const s = n => `<b>${'★'.repeat(n)}</b><i>${'★'.repeat(5 - n)}</i>`; return `<span class="yildiz" title="${a === b ? a : a + '-' + b} yıldız">${a === b ? s(a) : `${s(a)} – ${s(b)}`}</span>`; };
const izlendi = (h, k) => !!D.izlenen[O.macAnahtari(D, h, k)];
const kupaIzlendi = t => !!D.izlenen[O.kupaAnahtari(D, t)];
const grupAdi = gi => O.grupAdi(D.gruplar[gi]);
// online: sunucu diğer grupların seviyesini göndermiyor; grup numaraları sabit olduğu için burada yerine koyuyoruz (0 = A, 1-2 = B, 3-6 = C, 7-14 = D, 15-30 = E)
function gruplariTamamla(d) { let id = 0; O.GRUP_SAYI.forEach((adet, L) => { for (let no = 1; no <= adet; no++, id++) { const g = d.gruplar[id]; if (g && g.taslak) { g.seviye = L; g.no = no; } } }); return d; }
const zaman = (gun, saat) => gun >= O.GUN_SAYISI ? 'sezon sonu' : `${gun + 1}. gün${saat ? ' · ' + saat : ''}`;
const haftaZaman = h => zaman(Math.floor(h / 2), h % 2 ? '21:00' : '12:00');
const skorYaz = m => m.skor.join(' - ') + (m.pen ? ` (p. ${m.pen.join('-')})` : '');
const ONLINE = !!(window.F2Y_AYAR && window.F2Y_AYAR.online);
const kaydet = () => (D && D.online) ? Promise.resolve() : Depo.kaydet(D);
let takmaAd = '';
// işlem: tek oyunculuda yerel kuralı çalıştırıp kaydeder; online'da sunucuya gönderir ve gelen yamayı uygular
async function yap(ad, govde, yerel) {
  if (!D || !D.online) { const r = yerel(); await kaydet(); return r; }
  const r = await Depo.online.islem({ islem: ad, ...(govde || {}) });
  if (r.oturumYok) { toast(r.mesaj); D = null; ciz(); return r; }
  if (r.kulup) { const eski = D.lig[D.benim]; r.kulup.insan = true; D.lig[D.benim] = r.kulup; if (eski && !r.kulup.u && eski.u) r.kulup.u = eski.u; }
  if (r.pazar) D.pazar = r.pazar;
  if (r.ekipPazari) D.ekipPazari = r.ekipPazari;
  return r;
}
const gucu = k => (k && k.kadro && k.kadro.length) ? O.takimGucu(O.ilk11(k).dizilis) : (k && k.guc) || '?';
// online: başka kulüp/grup verisini gerektiğinde sunucudan getir
async function kulupGetir(id) { if (!D.online || (D.lig[id] && D.lig[id].kadro && !D.lig[id].taslak)) return true; const r = await Depo.online.islem({ islem: 'takim', id }); if (r.ok) { r.kulup.insan = D.lig[id].insan; D.lig[id] = r.kulup; return true; } toast(r.mesaj || 'Kulüp yüklenemedi.'); return false; }
async function grupGetir(gi) { const g = D.gruplar[gi]; if (!D.online || !g || !g.taslak) return true; const r = await Depo.online.islem({ islem: 'grup', id: gi }); if (r.ok) { D.gruplar[gi] = r.grup; return true; } toast(r.mesaj || 'Grup yüklenemedi.'); return false; }
const TSI = 3 * 3600 * 1000;
function slotZamani(i) { const s = D.takvim[i]; if (!s || !D.baslangic) return null; const [y, a, g] = D.baslangic.split('-').map(Number); const [hh, mm] = s.saat.split(':').map(Number); return Date.UTC(y, a - 1, g) - TSI + s.gun * 86400000 + (hh * 60 + mm) * 60000; }
function zamanYazi(ms) { if (ms == null) return ''; const d = new Date(ms + TSI), b = new Date(Date.now() + TSI); const gunFark = Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate())) / 86400000); const saat = String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); const gun = gunFark === 0 ? 'Bugün' : gunFark === 1 ? 'Yarın' : `${d.getUTCDate()} ${['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][d.getUTCMonth()]}`; return `${gun} ${saat}`; }
function toast(m) { document.querySelectorAll('.toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
function modal(html, genis) {
  $('#modalKok').innerHTML = `<div class="perde" id="perde"><div class="modal" role="dialog" aria-modal="true" ${genis ? 'style="width:min(980px,100%)"' : ''}><button class="kapat" id="kapat" aria-label="Kapat">✕</button>${html}</div></div>`;
  $('#kapat').onclick = kapatModal; $('#perde').onclick = e => { if (e.target.id === 'perde') kapatModal(); };
  return $('#perde .modal');
}
function kapatModal() { $('#modalKok').innerHTML = ''; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') kapatModal(); });
function onay(metin, evet) {
  const m = modal(`<h3 style="margin:0 50px 10px 0">Emin misin?</h3><p>${kac(metin)}</p><div class="dugmeler" style="margin-top:14px"><button class="ana" id="evet">Evet</button><button id="hayir">Vazgeç</button></div>`);
  m.querySelector('#evet').onclick = () => { kapatModal(); evet(); }; m.querySelector('#hayir').onclick = kapatModal;
}
function bekle(metin) { $('#modalKok').innerHTML = `<div class="perde"><div class="modal" style="text-align:center"><div class="donen"></div><p>${kac(metin)}</p></div></div>`; return new Promise(r => setTimeout(r, 40)); }
const MEVKI_SIRA = ['KL', 'STP', 'SLB', 'SĞB', 'DOS', 'MO', 'OOS', 'SLK', 'SĞK', 'SNT'];
const durumEt = o => [O.satistaMi(D, o.id) ? '<span class="etiket or">Satışta</span>' : '', o.sakat > 0 ? `<span class="etiket kir">Sakat ${o.sakat}</span>` : '', o.ceza > 0 ? '<span class="etiket kir">Cezalı</span>' : '', o.sonSezon ? '<span class="etiket sar">Son sezonu</span>' : '', D.lig[D.benim].kaptan === o.id ? '<span class="etiket kaptan" title="Kaptan">C</span>' : '', o.katilis === D.sezonNo && (D.sezonNo > 1 || o.geldi) ? '<span class="etiket tk">Yeni</span>' : ''].join(' ');
const moralYaz = m => { m = m == null ? 70 : m; const [et, c] = m >= 85 ? ['Çok yüksek', 'var(--tk)'] : m >= 70 ? ['İyi', 'var(--tk)'] : m >= 50 ? ['Normal', 'var(--ink2)'] : m >= 30 ? ['Düşük', 'color-mix(in srgb,var(--sar) 65%,var(--ink))'] : ['Çok düşük', 'var(--kir)']; return `<span style="color:${c};font-weight:600" title="Moral ${Math.round(m)}">${et}</span>`; };
const sozKalan = o => o.sozlesme == null ? null : Math.max(1, o.sozlesme - D.sezonNo + 1);
const sozYaz = o => o.sozlesme == null ? '-' : o.sozlesme <= D.sezonNo ? '<span class="etiket sar">1 · son yılı</span>' : `${sozKalan(o)}`;
const kaptanMi = o => ben().kaptan === o.id;
const kondBar = k => { const p = Math.round(k * 100); const c = p >= 85 ? 'var(--tk)' : p >= 70 ? 'var(--sar)' : 'var(--kir)'; return `<div class="bar" title="Kondisyon %${p}"><i style="width:${p}%;background:${c}"></i></div>`; };
const formOk = f => f > 0.25 ? '<span style="color:var(--tk)" title="Formda">▲</span>' : f < -0.25 ? '<span style="color:var(--kir)" title="Formsuz">▼</span>' : '<span class="kucuk" title="Normal">●</span>';

// ---------- Başlangıç ----------
async function basla() {
  window.addEventListener('hashchange', ciz);
  if (ONLINE) {
    if (!Depo.online.hazir()) { $('#ekran').innerHTML = '<div class="kutu" style="max-width:560px;margin:30px auto"><h2>Bağlantı kurulamadı</h2><p>Oyun sunucusuna bağlanan kütüphane yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.</p></div>'; return; }
    Depo.online.dinle(olay => { if (olay === 'PASSWORD_RECOVERY') sifreYenileEkrani(); });
    await onlineYukle();
    setInterval(saatKontrol, 90000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) saatKontrol(); });
    return;
  }
  D = await Depo.yukle();
  if (D && D.v !== 2) D = null;
  if (D) O.hazirla(D);
  ciz();
}
async function onlineYukle(sessiz) {
  const o = await Depo.online.oturum();
  if (!o) { D = null; return ciz(); }
  if (!sessiz) $('#ekran').innerHTML = '<div class="kutu" style="max-width:420px;margin:40px auto;text-align:center"><div class="donen"></div><p>Kulübün yükleniyor…</p></div>';
  const r = await Depo.online.islem({ islem: 'durum' });
  if (r.kayitGerekli) { D = null; kurulacak = true; return ciz(); }
  if (!r.ok) { $('#ekran').innerHTML = `<div class="kutu" style="max-width:560px;margin:30px auto"><h2>Bir sorun oldu</h2><p>${kac(r.mesaj || 'Sunucuya ulaşılamadı.')}</p><div class="dugmeler"><button class="ana" id="tekrar">Tekrar dene</button><button id="cik">Çıkış yap</button></div></div>`; $('#tekrar').onclick = () => onlineYukle(); $('#cik').onclick = async () => { await Depo.online.cikis(); D = null; ciz(); }; return; }
  kurulacak = false; takmaAd = r.takmaAd || '';
  D = gruplariTamamla(r.gorunum); O.hazirla(D); saatSon = D.sezonNo + '-' + D.slot;
  ciz();
  if (!D.rehber && !sessiz) setTimeout(() => rehberBaslat(), 400);
}
let kurulacak = false, saatSon = null;
async function saatKontrol() {
  if (!ONLINE || !D || document.hidden) return;
  const r = await Depo.online.islem({ islem: 'saat' }); if (!r.ok) return;
  const k = r.sezonNo + '-' + r.slot;
  if (saatSon && saatSon !== k && !$('#perde')) { await onlineYukle(true); toast('Yeni maçlar oynandı! Sonuçlarını izleyebilirsin.'); }
  saatSon = k;
}
function girisFormu() {
  $('#ust').hidden = true;
  $('#ekran').innerHTML = `<div class="giris" style="max-width:520px"><h1>F2Y Menajer</h1><p>Futbolun 2 Yüzü'nün ücretsiz online menajerlik oyunu. 558 kulüp, 5 lig; her gün 12:00 ve 21:00'de lig, 16:00'da kupa maçları. Kendi kulübünü kur, E Ligi'nden A Ligi'ne çık.</p>
  <div class="kutu" style="margin-top:16px"><div class="altsekme" role="tablist"><button class="aktif" data-gs="giris">Giriş yap</button><button data-gs="kayit">Kayıt ol</button></div>
  <form id="gForm" style="display:grid;gap:12px"><label class="kucuk" style="display:flex;flex-direction:column;gap:6px">E-posta<input id="gEposta" type="email" autocomplete="email" required></label>
  <label class="kucuk" style="display:flex;flex-direction:column;gap:6px">Şifre (en az 6 karakter)<input id="gSifre" type="password" autocomplete="current-password" minlength="6" required></label>
  <p class="hata" id="gHata" role="alert"></p><div class="dugmeler"><button class="ana" id="gGonder" type="submit">Giriş yap</button><button type="button" id="gUnuttum">Şifremi unuttum</button></div></form></div>
  <p class="kucuk">Kayıt olduktan sonra kulübünü kurarken <a href="#yasal-kosullar">Kullanım Koşulları</a>'nı kabul edeceksin. Kişisel verilerin <a href="#yasal-aydinlatma">Aydınlatma Metni</a>'ne göre işlenir.</p></div>`;
  let mod = 'giris';
  document.querySelectorAll('[data-gs]').forEach(b => b.onclick = () => { mod = b.dataset.gs; document.querySelectorAll('[data-gs]').forEach(x => x.classList.toggle('aktif', x === b)); $('#gGonder').textContent = mod === 'giris' ? 'Giriş yap' : 'Kayıt ol'; $('#gSifre').autocomplete = mod === 'giris' ? 'current-password' : 'new-password'; $('#gHata').textContent = ''; });
  $('#gForm').onsubmit = async e => {
    e.preventDefault(); const ep = $('#gEposta').value.trim(), sf = $('#gSifre').value; const btn = $('#gGonder'); btn.disabled = true; $('#gHata').style.color = ''; $('#gHata').textContent = '';
    const r = mod === 'giris' ? await Depo.online.giris(ep, sf) : await Depo.online.kayitOl(ep, sf);
    btn.disabled = false;
    if (!r.ok) { $('#gHata').textContent = r.mesaj; return; }
    if (r.onayGerekli) { $('#gHata').style.color = 'var(--tk)'; $('#gHata').textContent = r.mesaj; return; }
    await onlineYukle();
  };
  $('#gUnuttum').onclick = async () => { const ep = $('#gEposta').value.trim(); if (!ep) { $('#gHata').textContent = 'Önce e-posta adresini yaz.'; return; } const r = await Depo.online.sifreSifirla(ep); $('#gHata').style.color = r.ok ? 'var(--tk)' : ''; $('#gHata').textContent = r.mesaj; };
}
function sifreYenileEkrani() {
  const m = modal(`<h3 style="margin:0 50px 8px 0">Yeni şifre belirle</h3><label class="kucuk" style="display:flex;flex-direction:column;gap:6px">Yeni şifre<input id="ySifre" type="password" minlength="6" autocomplete="new-password"></label><p class="hata" id="yHata"></p><div class="dugmeler"><button class="ana" id="yKaydet">Kaydet</button></div>`);
  m.querySelector('#yKaydet').onclick = async () => { const r = await Depo.online.yeniSifre(m.querySelector('#ySifre').value); if (r.ok) { kapatModal(); toast(r.mesaj); onlineYukle(); } else m.querySelector('#yHata').textContent = r.mesaj; };
}
// kulüp kimliği düzenleyici (kuruluşta ve Kulüp ekranında)
function kimlikFormu(kok, baslangic, kaydetMetni, kaydetFn) {
  const k = { ad: '', kisa: '', renk: ['#C1121F', '#FFFFFF'], amblem: 'kurt', ...baslangic }; let kisaElle = !!baslangic.kisa;
  kok.innerHTML = `<div class="kimlik">
    <div class="onizle"><span class="rozet dev" id="kOnRozet"></span><div><b id="kOnAd"></b><div class="kucuk" id="kOnKisa"></div></div></div>
    <div class="alanlar">
      <label>Kulüp adı<input id="kAd" maxlength="24" autocomplete="off" placeholder="Örn. Seyhan Akıncıları" value="${kac(k.ad)}"></label>
      <label>Kısaltma (2-4 harf)<input id="kKisa" maxlength="4" autocomplete="off" value="${kac(k.kisa)}"></label>
      <div><div class="kucuk">Ana renk</div><div class="renkler" data-r="0">${O.RENKLER.map(c => `<button type="button" class="renk" data-c="${c}" style="background:${c}" aria-label="Renk ${c}"></button>`).join('')}<input type="color" data-ozel="0" aria-label="Özel ana renk"></div></div>
      <div><div class="kucuk">İkinci renk (amblem ve çerçeve)</div><div class="renkler" data-r="1">${O.RENKLER.map(c => `<button type="button" class="renk" data-c="${c}" style="background:${c}" aria-label="Renk ${c}"></button>`).join('')}<input type="color" data-ozel="1" aria-label="Özel ikinci renk"></div></div>
      <div><div class="kucuk">Amblem</div><div class="amblemler">${Amblem.ANAHTARLAR.map(a => `<button type="button" class="amb" data-a="${a}" title="${Amblem.A[a].ad}" aria-label="${Amblem.A[a].ad}">${Amblem.svg(a, null, '70%')}</button>`).join('')}</div></div>
      <p class="hata" id="kHata" role="alert"></p>
      <div class="dugmeler"><button class="ana" id="kKaydet">${kac(kaydetMetni)}</button></div>
    </div></div>`;
  const q = s => kok.querySelector(s);
  const guncelle = () => {
    if (!kisaElle) { k.kisa = O.kisaltma(k.ad || 'Kulüp'); q('#kKisa').value = k.kisa; }
    q('#kOnRozet').outerHTML = `<span class="rozet dev" id="kOnRozet" style="background:${k.renk[0]};border-color:${k.renk[1]};color:${k.renk[1]}">${Amblem.svg(k.amblem)}</span>`;
    q('#kOnAd').textContent = k.ad || 'Kulübünün adı'; q('#kOnKisa').textContent = (k.kisa || '') + ' · ' + Amblem.A[k.amblem].ad;
    kok.querySelectorAll('.renkler').forEach(r => { const i = +r.dataset.r; r.querySelectorAll('.renk').forEach(b => b.classList.toggle('secili', b.dataset.c.toLowerCase() === k.renk[i].toLowerCase())); r.querySelector('input').value = k.renk[i]; });
    kok.querySelectorAll('.amb').forEach(b => { b.classList.toggle('secili', b.dataset.a === k.amblem); b.style.color = b.dataset.a === k.amblem ? k.renk[1] : ''; b.style.background = b.dataset.a === k.amblem ? k.renk[0] : ''; });
  };
  q('#kAd').oninput = e => { k.ad = e.target.value; q('#kHata').textContent = ''; guncelle(); };
  q('#kKisa').oninput = e => { k.kisa = e.target.value.toLocaleUpperCase('tr'); kisaElle = !!e.target.value; guncelle(); };
  kok.querySelectorAll('.renkler').forEach(r => { const i = +r.dataset.r; r.querySelectorAll('.renk').forEach(b => b.onclick = () => { k.renk[i] = b.dataset.c; guncelle(); }); r.querySelector('input').oninput = e => { k.renk[i] = e.target.value.toUpperCase(); guncelle(); }; });
  kok.querySelectorAll('.amb').forEach(b => b.onclick = () => { k.amblem = b.dataset.a; guncelle(); });
  q('#kKaydet').onclick = async () => { const r = await kaydetFn({ ...k, renk: [...k.renk] }); if (r && !r.ok) q('#kHata').textContent = r.mesaj; };
  guncelle();
}
function girisEkrani() {
  $('#ust').hidden = true;
  $('#ekran').innerHTML = `<div class="giris"><h1>Kulübünü kur</h1><p>Kendi kulübünü kur, adını, renklerini ve amblemini sen seç. 558 kurgusal kulüpten oluşan beş basamaklı bir lig piramidinin en altından, <b>E Ligi</b>'nden başlarsın. Her sezon grubundaki ilk 2 takım bir üst lige çıkar. Hedef: A Ligi.</p>
  <div class="piramit kucukp">${O.SEVIYE.map((s, i) => `<div style="width:${36 + i * 16}%"><b>${s} Ligi</b><span>${O.GRUP_SAYI[i]} grup · ${O.GRUP_SAYI[i] * 18} kulüp</span></div>`).join('')}</div>
  ${ONLINE ? `<div class="kutu" style="margin-top:18px"><label class="kucuk" style="display:flex;flex-direction:column;gap:6px">Takma adın (sıralamalarda görünür, 3-20 karakter)<input id="kTakma" maxlength="20" autocomplete="nickname" placeholder="Örn. AdanaliMenajer"></label></div>` : ''}
  <div class="kutu" style="margin-top:18px" id="kimlikKok"></div>
  <div class="kutu yasalonay" style="margin-top:14px"><label class="kutucuk"><input type="checkbox" id="yKosul"> <span><a href="#yasal-kosullar" target="_blank">Kullanım Koşulları</a>'nı okudum ve kabul ediyorum. <b>(zorunlu)</b></span></label>
  <p class="kucuk" style="margin:8px 0">Kişisel verilerinin nasıl işlendiğini <a href="#yasal-aydinlatma" target="_blank">Aydınlatma Metni</a>'nde bulabilirsin.</p>
  <label class="kutucuk"><input type="checkbox" id="yRiza"> <span>Oyun duyuruları ve Futbolun 2 Yüzü bülteninin e-postayla gönderilmesine <a href="#yasal-riza" target="_blank">Açık Rıza Metni</a> kapsamında izin veriyorum. (isteğe bağlı)</span></label></div>
  <p class="kucuk">Lig maçları her gün 12:00 ve 21:00'de, Yıldızlar Kupası maçları 16:00'da oynanır${ONLINE ? '' : '; bu prototipte zamanı sen ilerletiyorsun'}. Küfür, hakaret ve gerçek kulüp adları kabul edilmez.</p>${ONLINE ? '<div class="dugmeler" style="margin-top:8px"><button id="kCikis">Çıkış yap</button></div>' : ''}</div>`;
  const kc = $('#kCikis'); if (kc) kc.onclick = async () => { await Depo.online.cikis(); kurulacak = false; D = null; ciz(); };
  kimlikFormu($('#kimlikKok'), {}, 'Kulübü kur ve E Ligi\'ne katıl', async k => {
    if (!$('#yKosul').checked) return { ok: false, mesaj: 'Devam etmek için Kullanım Koşulları\'nı kabul etmelisin.' };
    const c = O.kimlikKontrol(null, k); if (!c.ok) return c;
    if (ONLINE) {
      const ta = ($('#kTakma').value || '').trim(); if (ta.length < 3) return { ok: false, mesaj: 'Takma adın en az 3 karakter olmalı.' };
      await bekle('Kulübün kuruluyor ve E Ligi\'ne yerleştiriliyor…');
      const r = await Depo.online.islem({ islem: 'kayit', takmaAd: ta, kosullar: true, riza: $('#yRiza').checked, kimlik: c.kimlik });
      kapatModal(); if (!r.ok) return r;
      kurulacak = false; takmaAd = ta; D = gruplariTamamla(r.gorunum); O.hazirla(D); saatSon = D.sezonNo + '-' + D.slot; location.hash = 'ana'; ciz(); setTimeout(() => rehberBaslat(), 400);
      return { ok: true };
    }
    await bekle('558 kulüplük dünya kuruluyor…');
    D = O.yeniOyun(Math.floor(Math.random() * 1e9), c.kimlik); D.onay = { kosullar: new Date().toISOString(), riza: $('#yRiza').checked, metinSurumu: '2026-12-02' }; await kaydet(); kapatModal(); location.hash = 'ana'; ciz(); setTimeout(() => rehberBaslat(), 400);
    return { ok: true };
  });
}

// ---------- Yönlendirme ----------
const SEKMELER = [['ana', 'Ana Sayfa'], ['kadro', 'Kadro'], ['taktik', 'Taktik'], ['antrenman', 'Antrenman'], ['transfer', 'Transfer'], ['fikstur', 'Fikstür'], ['kupa', 'Kupa'], ['tablo', 'Puan Durumu'], ['kulupler', 'Kulüpler'], ['istatistik', 'İstatistik'], ['kulup', 'Kulüp']];
function yasalEkrani(k) {
  const y = window.Yasal[k]; if (!y) { location.hash = ''; return; }
  $('#ust').hidden = !D;
  $('#ekran').innerHTML = `<div class="dugmeler" style="margin-bottom:12px"><a class="btn" href="${D ? '#kulup' : '#'}">‹ Geri</a></div><article class="kutu yasal"><h1>${y.baslik}</h1>${y.html}<p class="kucuk" style="margin-top:18px">Diğer metinler: ${[['aydinlatma', 'Aydınlatma Metni'], ['riza', 'Açık Rıza Metni'], ['kosullar', 'Kullanım Koşulları'], ['cerez', 'Çerez ve Yerel Depolama']].filter(([x]) => x !== k).map(([x, ad]) => `<a href="#yasal-${x}">${ad}</a>`).join(' · ')}</p></article>`;
  window.scrollTo(0, 0);
}
function ciz() {
  if (D && D.benim != null) { try { O.eskiMaclariAc(D); } catch (e) { /* dünya hazır değil */ } }
  kapatModal();
  const yol = (location.hash || '#ana').slice(1);
  if (yol.startsWith('yasal-')) { if (D) ustCiz(yol); return yasalEkrani(yol.slice(6)); }
  if (!D) return ONLINE && !kurulacak ? girisFormu() : girisEkrani();
  const ekran = { ana: anaSayfa, kadro: kadroEkrani, taktik: taktikEkrani, antrenman: antrenmanEkrani, transfer: transferEkrani, fikstur: fiksturEkrani, kupa: kupaEkrani, mac: macEkrani, tablo: tabloEkrani, kulupler: kuluplerEkrani, takim: takimEkrani, istatistik: istatistikEkrani, kulup: kulupEkrani }[yol] || anaSayfa;
  ustCiz(yol);
  ekran();
  window.scrollTo(0, 0);
}
function ustCiz(yol) {
  $('#ust').hidden = false;
  const t = ben();
  $('#kulupcip').innerHTML = `${roz(D.benim)}<span class="ad">${kac(t.ad)}<small>${kac(grupAdi(t.grup))}</small></span><span class="butce" title="Bütçe">${para(t.butce)}</span>`;
  const okunmamis = D.bildirim.filter(b => !b.okundu).length;
  const gecildi = D.pazar.filter(a => O.benimMax(D, a) > 0 && O.artirmaDurumu(D, a).lider !== D.benim).length;
  $('#sekme').innerHTML = SEKMELER.map(([k, ad]) => `<a href="#${k}" class="${k === yol || (yol === 'mac' && k === (secMac && secMac.tip === 'kupa' ? 'kupa' : 'fikstur')) || (yol === 'takim' && k === 'kulupler') ? 'aktif' : ''}">${ad}${k === 'ana' && okunmamis ? ` <span class="nokta">${okunmamis}</span>` : ''}${k === 'transfer' && gecildi ? ` <span class="nokta" title="Teklifin geçildi">${gecildi}</span>` : ''}</a>`).join('');
}
function izleAc(x) { if (x.tip === 'kupa') kupaAc(x.t); else macAc(x.h, x.k); }
function spoilerKapisi(icerik) {
  const x = O.izlenmemisMac(D);
  if (!x || spoilerAc) return icerik();
  $('#ekran').innerHTML = `<div class="kutu" style="max-width:640px;margin:20px auto;text-align:center"><h2>Önce maçını izle</h2><p style="margin:10px auto">${x.tip === 'kupa' ? 'Yıldızlar Kupası ' + kac(x.ad) : (x.h + 1) + '. hafta'} maçını (${zaman(x.gun, x.saat)}) henüz izlemedin. Bu ekranda sakatlıklar, kartlar ve istatistikler sonucu ele verebilir.</p><div class="dugmeler" style="justify-content:center;margin-top:14px"><button class="ana" id="izleGit">Maçımı izle</button><button id="yineGoster">Yine de göster</button></div></div>`;
  $('#izleGit').onclick = () => izleAc(x);
  $('#yineGoster').onclick = () => { spoilerAc = true; icerik(); };
}
function macAc(h, k) { secMac = { tip: 'lig', h, k }; if (location.hash === '#mac') ciz(); else location.hash = 'mac'; }
function kupaAc(t) { secMac = { tip: 'kupa', t }; if (location.hash === '#mac') ciz(); else location.hash = 'mac'; }
// seviye ve grup seçici
function grupSecici(gi, degis) {
  const g = D.gruplar[gi];
  const html = `<div class="grupsec"><div class="secim mini">${O.SEVIYE.map((s, L) => `<button data-sv="${L}" class="${g.seviye === L ? 'secili' : ''}"><b>${s}</b></button>`).join('')}</div>
    ${O.GRUP_SAYI[g.seviye] > 1 ? `<select id="grupSel" aria-label="Grup">${D.gruplar.filter(x => x.seviye === g.seviye).map(x => `<option value="${x.id}" ${x.id === gi ? 'selected' : ''}>${x.no}. Grup${x.id === ben().grup ? ' (senin grubun)' : ''}</option>`).join('')}</select>` : ''}
    ${gi !== ben().grup ? '<button class="kucukb" id="grupBen">Benim grubum</button>' : ''}</div>`;
  const bagla = () => {
    document.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => { const L = +b.dataset.sv; const benimG = D.gruplar[ben().grup]; degis(benimG.seviye === L ? benimG.id : D.gruplar.find(x => x.seviye === L).id); });
    const s = $('#grupSel'); if (s) s.onchange = () => degis(+s.value);
    const b = $('#grupBen'); if (b) b.onclick = () => degis(ben().grup);
  };
  return { html, bagla };
}

// ---------- Maç oynatıcı ----------
function macOynatici(kok, m, ayar = {}) {
  const ev = D.lig[m.ev], dep = D.lig[m.dep];
  kok.innerHTML = `<div class="sahne"><div class="bas"><span class="kucuk">${kac(ayar.baslik || '')}</span>${ayar.ust || ''}</div>
    <div class="tabela"><div class="tak">${roz(m.ev, 'b')}<span>${kac(ev.ad)}</span><small class="kucuk">${kac(m.taktik[0].dizilis)} · ${kac(m.taktik[0].anlayis)} · güç ${m.guc[0]}</small></div>
    <div><div class="skor" data-skor>?</div><span class="dk" data-dk>Sonuç gizli · izle ve öğren</span></div>
    <div class="tak">${roz(m.dep, 'b')}<span>${kac(dep.ad)}</span><small class="kucuk">${kac(m.taktik[1].dizilis)} · ${kac(m.taktik[1].anlayis)} · güç ${m.guc[1]}</small></div></div>
    <div class="dugmeler" data-kont style="justify-content:center"><button class="ana" data-h="900">▶ Maçı izle</button><button data-h="160">⏩ Hızlı izle</button><button data-h="0">Sonucu göster</button></div>
    <ul class="akis" data-akis aria-live="polite"></ul><div data-rapor></div></div>`;
  const skorEl = kok.querySelector('[data-skor]'), dkEl = kok.querySelector('[data-dk]'), akis = kok.querySelector('[data-akis]'), kont = kok.querySelector('[data-kont]');
  let zam = null;
  const satir = o => { const li = document.createElement('li'); li.className = o.tip; li.innerHTML = `<b>${o.dk > 90 ? '90+' + (o.dk - 90) : o.dk}'</b><span>${kac(o.metin)}</span>`; akis.appendChild(li); };
  const bitir = () => {
    clearInterval(zam); skorEl.textContent = skorYaz(m); dkEl.textContent = m.kucuk ? 'Maç sona erdi · özet' : 'Maç sona erdi'; kont.hidden = true;
    akis.innerHTML = ''; let ara = false;
    m.olaylar.forEach(o => { if (o.dk > 45 && !ara) { ara = true; satir({ dk: 45, tip: 'bilgi', metin: 'İlk yarı sona erdi.' }); } satir(o); });
    raporCiz(kok.querySelector('[data-rapor]'), m);
    if (ayar.bitti) ayar.bitti();
  };
  kok._durdur = () => clearInterval(zam);
  if (ayar.izlenmis) { bitir(); return; }
  kont.querySelectorAll('[data-h]').forEach(b => b.onclick = () => {
    const hiz = +b.dataset.h; if (!hiz) return bitir();
    kont.innerHTML = '<button data-atla>Atla, sonucu göster</button>'; kont.querySelector('[data-atla]').onclick = bitir;
    let dk = 0, s = [0, 0]; const olay = [...m.olaylar]; skorEl.textContent = '0 - 0';
    zam = setInterval(() => {
      if (!document.body.contains(skorEl)) return clearInterval(zam);
      dk++; dkEl.textContent = dk <= 90 ? dk + "'" : '90+' + (dk - 90) + "'";
      if (dk === 46) satir({ dk: 45, tip: 'bilgi', metin: `İlk yarı sona erdi: ${s[0]} - ${s[1]}` });
      while (olay.length && olay[0].dk <= dk) { const o = olay.shift(); if (o.tip === 'gol') { s = o.skor; skorEl.textContent = s.join(' - '); } satir(o); }
      if (dk >= m.sure) bitir();
    }, hiz);
  });
}
function raporCiz(kok, m) {
  const a = m.istatistik[0], b = m.istatistik[1];
  const rows = [['Topla oynama', a.topla, b.topla, '%'], ['Beklenen gol (xG)', a.xg, b.xg], ['Şut', a.sut, b.sut], ['İsabetli şut', a.isabet, b.isabet], ['Büyük fırsat', a.buyuk, b.buyuk], ['Kaçan büyük fırsat', a.buyukKacan, b.buyukKacan], ['Kurtarış', a.kurtaris, b.kurtaris], ['Korner', a.korner, b.korner], ['Faul', a.faul, b.faul], ['Sarı kart', a.sari, b.sari], ['Kırmızı kart', a.kirmizi || 0, b.kirmizi || 0]];
  const st = rows.map(([ad, x, y, u = '']) => { const t = (+x + +y) || 1; return `<div class="st"><span class="ad">${ad}</span><span class="v">${u}${vir(x)}</span><div class="cub"><i style="width:${100 * x / t}%;background:var(--tk)"></i><i style="width:${100 * y / t}%;background:var(--or)"></i></div><span class="v">${u}${vir(y)}</span></div>`; }).join('');
  const adam = m.puanlar[0];
  const pl = m.puanlar.slice(1, 9).map(p => `<div class="sat"><span>${roz(p.takim === 0 ? m.ev : m.dep)} <span style="margin-left:6px">${kac(p.ad)}</span> <span class="kucuk">${kac(p.mevki)}</span></span><span class="kucuk">${[p.gol ? p.gol + ' gol' : '', p.asist ? p.asist + ' asist' : '', p.kurtaris ? p.kurtaris + ' kurtarış' : ''].filter(Boolean).join(' · ')}</span><span class="puan">${vir(p.puan)}</span></div>`).join('');
  kok.innerHTML = `<div class="rapor"><div class="ic"><h3 style="margin-bottom:6px">Maç istatistikleri</h3><div class="kucuk" style="display:flex;justify-content:space-between"><span style="color:var(--tk)">${kac(D.lig[m.ev].ad)}</span><span style="color:var(--or-yazi)">${kac(D.lig[m.dep].ad)}</span></div>${st}</div>
  <div class="ic"><h3 style="margin-bottom:10px">Maç puanları</h3>${adam ? `<div class="adam">${roz(adam.takim === 0 ? m.ev : m.dep)}<div style="flex:1"><div class="kucuk">Maçın adamı</div><b>${kac(adam.ad)}</b> <span class="kucuk">${kac(adam.mevki)}</span></div><span class="puan">${vir(adam.puan)}</span></div>` : ''}${pl}${m.kucuk ? '<p class="kucuk">Eski haftaların ayrıntılı anlatımı yer kazanmak için kısaltılır; goller ve kırmızı kartlar saklanır.</p>' : ''}</div></div>`;
}

// ---------- İlk giriş rehberi ----------
const REHBER = [
  { h: null, b: 'F2Y Menajer\'e hoş geldin!', m: 'Kulübün E Ligi\'nde, piramidin en altında. Her sezon grubundaki ilk 2 takım bir üst lige çıkar; hedef A Ligi. Sana kısa bir tur atalım.' },
  { h: '.hero > :last-child', b: 'Sıradaki maç', m: 'Rakibini, iki takımın gücünü ve maç saatini burada görürsün. Lig maçları 12:00 ve 21:00\'de, kupa maçları 16:00\'da oynanır. Prototipte zamanı bu kartın altındaki düğmeyle sen ilerletirsin.' },
  { h: '.hero > :first-child', b: 'Sonuç sen izleyene kadar gizli', m: 'Maç oynandıktan sonra skor "?" olarak kalır. İster dakika dakika izle, ister hızlı izle, ister direkt sonucu aç.' },
  { h: 'a[href="#kadro"]', b: 'Kadro', m: 'İlk 11\'ini sahada diz. Oyuncu kartından kaptanı seçersin ve sözleşmeleri yenilersin. Sözleşmesi biten oyuncu sezon sonunda bedelsiz gider.' },
  { h: 'a[href="#taktik"]', b: 'Taktik', m: 'Diziliş, oyun anlayışı, pres ve maç içi talimatlar. Her ayarın bir kazancı bir de bedeli var; rakibe göre seç.' },
  { h: 'a[href="#antrenman"]', b: 'Antrenman', m: 'Her gün 21:00 maçından sonra antrenman yapılır. Odağı ve yoğunluğu seç ya da asistanına bırak. Günde iki maç var, kondisyonu unutma.' },
  { h: 'a[href="#transfer"]', b: 'Transfer', m: 'Kulüplerin satışa çıkardığı oyunculara açık artırmayla teklif verirsin. Kendi oyuncularını da istediğin fiyattan satışa çıkarabilirsin.' },
  { h: 'a[href="#kulup"]', b: 'Kulüp', m: 'Sponsor anlaşması, tesisler (20 seviye), teknik ekip ve altyapı burada. İlk iş olarak bir sponsor seçmeni öneririm.' },
  { h: 'a[href="#tablo"]', b: 'Puan durumu', m: 'Grubundaki sıralama ve bütün ligler. "BOT" etiketli kulüpleri yapay zekâ yönetiyor; üyeler katıldıkça onların yerini alacak.' },
  { h: null, b: 'Hazırsın!', m: 'Önerim: önce Kulüp → Sponsor\'dan bir anlaşma imzala, sonra Kadro\'dan kaptanını seç ve ilk maçını oynat. Bu rehberi Kulüp → Genel\'den tekrar açabilirsin. Bol şans!' }
];
let rehberAdim = -1;
function rehberBaslat() { if (!D) return; if (location.hash !== '#ana' && location.hash !== '') { location.hash = 'ana'; } rehberAdim = 0; setTimeout(rehberCiz, 150); }
function rehberBitir() { rehberAdim = -1; const k = document.getElementById('rehber'); if (k) k.remove(); window.removeEventListener('resize', rehberCiz); if (D && !D.rehber) { D.rehber = true; if (D.online) Depo.online.islem({ islem: 'rehber' }); else kaydet(); } }
function rehberCiz() {
  let k = document.getElementById('rehber'); if (rehberAdim < 0) return;
  if (!k) { k = document.createElement('div'); k.id = 'rehber'; document.body.appendChild(k); window.addEventListener('resize', rehberCiz); }
  const a = REHBER[rehberAdim]; const hedef = a.h && document.querySelector(a.h);
  let kutu = '';
  if (hedef) { hedef.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); const r = hedef.getBoundingClientRect(); kutu = `<div class="rh-isik" style="left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div>`; }
  k.innerHTML = `${hedef ? kutu : '<div class="rh-perde"></div>'}<div class="rh-kart" role="dialog" aria-live="polite"><div class="kucuk">${rehberAdim + 1} / ${REHBER.length}</div><h3>${a.b}</h3><p>${a.m}</p><div class="dugmeler"><button class="ana" id="rhSonraki">${rehberAdim === REHBER.length - 1 ? 'Başla' : 'Sonraki'}</button>${rehberAdim > 0 ? '<button id="rhGeri">Geri</button>' : ''}<button id="rhAtla">Turu atla</button></div></div>`;
  const kart = k.querySelector('.rh-kart');
  if (hedef) { const r = hedef.getBoundingClientRect(); const alt = r.bottom + 14, ust = r.top - kart.offsetHeight - 14; kart.style.top = (alt + kart.offsetHeight < innerHeight ? alt : Math.max(10, ust)) + 'px'; kart.style.left = Math.min(Math.max(10, r.left), innerWidth - kart.offsetWidth - 10) + 'px'; }
  else { kart.style.top = '50%'; kart.style.left = '50%'; kart.style.transform = 'translate(-50%,-50%)'; }
  k.querySelector('#rhSonraki').onclick = () => { if (rehberAdim >= REHBER.length - 1) return rehberBitir(); rehberAdim++; rehberCiz(); };
  const g = k.querySelector('#rhGeri'); if (g) g.onclick = () => { rehberAdim--; rehberCiz(); };
  k.querySelector('#rhAtla').onclick = rehberBitir;
}

// ---------- Ana sayfa ----------
function maclarOynat(btn) {
  return async () => {
    btn.disabled = true; const s = D.takvim[D.slot];
    await bekle(`${zaman(s.gun, s.saat)} · ${s.tip === 'kupa' ? 'Yıldızlar Kupası maçları' : '31 grupta lig maçları'} oynanıyor…`);
    O.slotOyna(D); await kaydet(); kapatModal();
    const sm = O.benimMaclar(D).slice(-1)[0];
    toast(sm && sm.gun === s.gun && sm.saat === s.saat ? `Saat ${s.saat} · Maçlar oynandı. Sonucunu görmek için maçını izle.` : `Saat ${s.saat} · Maçlar oynandı.`);
    ciz();
  };
}
function anaSayfa() {
  const t = ben(); const g = D.grup; const gt = O.gorunurTablo(D); const sira = gt.tablo.findIndex(x => x.id === D.benim) + 1; const satirB = gt.tablo[sira - 1];
  const son = O.benimMaclar(D).slice(-1)[0];
  let sonKart;
  if (son) {
    const m = son.m, izl = !!D.izlenen[son.anahtar];
    sonKart = `<div class="sahne"><div class="bas"><span class="kucuk">Son maçın · ${son.tip === 'kupa' ? 'Yıldızlar Kupası ' + kac(son.ad) : (son.h + 1) + '. hafta'} · ${zaman(son.gun, son.saat)}</span>${izl ? '<span class="etiket tk">İzlendi</span>' : '<span class="etiket or">Sonuç gizli</span>'}</div>
      <div class="tabela"><div class="tak">${roz(m.ev, 'b')}<span>${kac(D.lig[m.ev].ad)}</span></div><div><div class="skor">${izl ? m.skor.join(' - ') : '?'}</div><span class="dk">${izl ? (m.pen ? `Penaltılar ${m.pen.join('-')}` : 'Maç sona erdi') : son.saat + "'de oynandı"}</span></div><div class="tak">${roz(m.dep, 'b')}<span>${kac(D.lig[m.dep].ad)}</span></div></div>
      <div class="dugmeler" style="justify-content:center"><button class="${izl ? '' : 'ana'}" id="sonIzle">${izl ? 'Maç raporunu aç' : '▶ Maçı izle'}</button></div></div>`;
  } else sonKart = `<div class="sahne"><h2>Sezon başlıyor</h2><p>${kac(grupAdi(t.grup))}'ndaki ilk maçından önce kadronu ve taktiğini gözden geçir. Transfer pazarında bütçene uygun oyuncular var.</p><div class="dugmeler" style="margin-top:12px"><a class="btn" href="#kadro">Kadroya git</a><a class="btn" href="#transfer">Transfer pazarı</a></div></div>`;
  const s = O.siradakiMac(D);
  let sagKart;
  if (s && !s.yok) {
    const rakipGuc = gucu(D.lig[s.rakip]), benimGuc = gucu(t); const rk = D.lig[s.rakip];
    sagKart = `<div class="kutu"><div class="bas"><h3>Sıradaki maç</h3><span class="kucuk">${s.tip === 'kupa' ? '<span class="etiket or">Yıldızlar Kupası</span> ' + kac(s.ad) : (s.hafta + 1) + '. hafta'} · ${zaman(s.gun, s.saat)} · ${s.icSaha ? 'İç saha' : 'Deplasman'}</span></div>
      <div class="vs"><div class="taraf">${roz(D.benim, 'o')}<b>${kac(t.ad)}</b><span class="kucuk">${kac(t.taktik.dizilis)} · ${kac(t.taktik.anlayis)}</span></div><div class="orta"><div class="gucler"><span style="color:var(--tk)">${benimGuc}</span><em>–</em><span style="color:var(--or-yazi)">${rakipGuc}</span></div><span class="kucuk">takım gücü</span></div><div class="taraf">${roz(s.rakip, 'o')}<b>${kac(rk.ad)}</b><span class="kucuk">${rk.seviye !== t.seviye || !rk.taktik ? kac(grupAdi(rk.grup)) : kac(rk.taktik.dizilis) + ' · ' + kac(rk.taktik.anlayis)}</span></div></div>
      <div class="dugmeler" style="margin-bottom:14px"><button id="rakipBtn">Rakip analizi</button><a class="btn" href="#kadro">İlk 11</a><a class="btn" href="#taktik">Taktik</a></div>
      ${D.online ? `<div class="cta saatkutu"><b>⏱ ${zamanYazi(slotZamani(D.slot))}</b><span class="kucuk">Maçlar her gün 12:00, 16:00 (kupa) ve 21:00'de kendiliğinden oynanır; birkaç dakika gecikebilir. İlk 11'ini ve taktiğini o saate kadar ayarla.</span></div>` : `<div class="cta"><button class="ana" id="oynat">Saat ${s.saat} maçlarını oynat</button><span class="kucuk">Prototip: gerçek oyunda maçlar her gün 12:00, 16:00 (kupa) ve 21:00'de kendiliğinden oynanır. Bu düğme zamanı bir sonraki maç saatine sarar.</span></div>`}</div>`;
  } else if (s && s.yok) {
    sagKart = `<div class="kutu"><div class="bas"><h3>Sıradaki: Yıldızlar Kupası ${kac(s.ad)}</h3><span class="kucuk">${zaman(s.gun, s.saat)}</span></div><p>${kac(s.mesaj)}. Diğer kulüplerin kupa maçları oynanacak.</p>
      <div class="cta" style="margin-top:12px">${D.online ? `<b>⏱ ${zamanYazi(slotZamani(D.slot))}</b>` : `<button class="ana" id="oynat">Saat ${s.saat} kupa maçlarını oynat</button>`}<a class="btn" href="#kupa">Kupa ekranı</a></div></div>`;
  } else {
    const oz = D.sezonOzet; const izlenmedi = O.izlenmemisMac(D);
    const durum = { yuksel: `<span class="etiket tk">YÜKSELDİN!</span> Grubunu ${oz.benimSira}. sırada bitirdin ve bir üst lige çıktın.`, dus: `<span class="etiket kir">Küme düştün.</span> Grubunu ${oz.benimSira}. sırada bitirdin.`, sampiyon: `<span class="etiket tk">ŞAMPİYON!</span> A Ligi'ni kazandın!` }[oz.durum] || `Grubunu ${oz.benimSira}. sırada bitirdin.`;
    sagKart = izlenmedi ? `<div class="kutu"><h3>Sezonun son maçları oynandı</h3><p>Sezon sonu tablosunu görmek için önce izlemediğin maçlarını izle.</p><div class="dugmeler" style="margin-top:10px"><button class="ana" id="sonIzleGit">Maçımı izle</button></div></div>`
      : `<div class="kutu"><h3>${oz.sezon}. sezon bitti</h3><p style="margin-top:10px">${durum}</p>
      <div class="satirlar" style="margin:12px 0"><span>${kac(oz.grup)} birincisi</span><span class="t" style="justify-content:flex-end">${roz(oz.sampiyon)}${kac(D.lig[oz.sampiyon].ad)}</span><span>A Ligi şampiyonu</span><span class="t" style="justify-content:flex-end">${roz(oz.aSampiyon)}${kac(D.lig[oz.aSampiyon].ad)}</span><span>Yıldızlar Kupası</span><span class="t" style="justify-content:flex-end">${roz(oz.kupaSampiyon)}${kac(D.lig[oz.kupaSampiyon].ad)}</span><span>Senin kupa yolun</span><span>${kac(oz.kupaBenim || '-')}</span>${oz.golKrali ? `<span>Grubun gol kralı</span><span>${kac(oz.golKrali.ad)} (${oz.golKrali.gol})</span>` : ''}</div>
      <p class="kucuk">Yeni sezonda yükselen ve düşen takımlar gruplara dağıtılır, oyuncular bir yaş büyür, emekliler ayrılır, altyapıdan gençler gelir.</p>
      <div class="cta" style="margin-top:12px">${D.online ? `<b>⏱ Yeni sezon: ${zamanYazi(slotZamani(0) + 17 * 86400000)}</b>` : '<button class="ana" id="yeniSezon">Yeni sezona başla</button>'}</div></div>`;
  }
  // uyarılar
  const uy = [];
  for (const o of t.kadro) { if (o.sakat > 0) uy.push(`${o.ad} sakat (${o.sakat} maç)`); if (o.ceza > 0) uy.push(`${o.ad} cezalı, sıradaki lig maçında oynayamaz`); }
  const yorgun = O.ilk11(t).dizilis.filter(x => x.o.kondisyon < 0.75).map(x => x.o.ad);
  if (yorgun.length) uy.push(`İlk 11'inde yorgun oyuncular var: ${yorgun.join(', ')}. Günde iki maç var, rotasyon yap.`);
  if (t.altyapi.length) uy.push(`Altyapında karar bekleyen ${t.altyapi.length} genç oyuncu var`);
  if (!t.kaptan || !t.kadro.some(o => o.id === t.kaptan)) uy.push('Kaptan seçmedin. Oyuncu kartından "Kaptan yap" ile seç.');
  { const biten = t.kadro.filter(o => o.sozlesme != null && o.sozlesme <= D.sezonNo); if (biten.length) uy.push(`${biten.length} oyuncunun sözleşmesi bu sezon bitiyor (${biten.slice(0, 3).map(o => o.ad).join(', ')}${biten.length > 3 ? '…' : ''}).`); }
  { const mutsuz = t.kadro.filter(o => (o.moral || 70) < 40); if (mutsuz.length) uy.push(`Morali düşük oyuncular: ${mutsuz.slice(0, 3).map(o => o.ad).join(', ')}. Forma şans ver ya da konuş.`); }
  if (!D.sponsor && D.sponsorTeklif) uy.push('Bu sezon için sponsor seçmedin (Kulüp → Sponsor).');
  const izlenmeyen = O.benimMaclar(D).filter(x => !D.izlenen[x.anahtar]).length;
  const benimTeklif = D.pazar.filter(a => O.benimMax(D, a) > 0); const benimSatis = D.pazar.filter(a => a.satici === D.benim);
  const mini = gt.tablo.map((r, i) => ({ r, i })).filter(({ i }) => i < 3 || Math.abs(i - (sira - 1)) <= 1 || i >= 17);
  const bolgeSinif = i => { const b = O.bolge(g.seviye, i + 1); return b === 'yuksel' || b === 'sampiyon' ? 'yuk' : b === 'dus' ? 'dus' : ''; };
  $('#ekran').innerHTML = `
  <div class="sira" style="margin-bottom:16px">${roz(D.benim, 'b')}<div><h1>${kac(t.ad)}</h1><div class="kucuk">${kac(grupAdi(t.grup))} · ${D.sezonNo}. sezon · ${Math.min(D.gun + 1, 17)}/17. gün · ${D.hafta}/34 hafta oynandı${gt.gizli ? ' · sıralama izlemediğin maçtan önceki halinde' : ''}</div></div><div style="margin-left:auto;text-align:right"><div class="bt">${sira}.</div><div class="kucuk">${satirB.p} puan</div></div></div>
  <div class="hero">${sonKart}${sagKart}</div>
  <div class="izgara" style="margin-top:16px">
    <div class="kutu s4"><div class="bas"><h3>${kac(grupAdi(t.grup))}</h3><a href="#tablo" class="kucuk">Tamamı →</a></div><table><tbody>${mini.map(({ r, i }) => `<tr class="${r.id === D.benim ? 'ben' : ''} ${bolgeSinif(i)}"><td>${i + 1}</td><td class="l"><span class="t">${roz(r.id)}${kac(D.lig[r.id].ad)} ${botEt(r.id)}</span></td><td><b>${r.p}</b></td></tr>`).join('')}</tbody></table><p class="kucuk">${g.seviye > 0 ? 'Yeşil: ilk 2 yükselir. ' : ''}${g.seviye < 4 ? 'Kırmızı: son 4 düşer.' : ''}</p></div>
    <div class="kutu s4"><div class="bas"><h3>Kadro durumu</h3><a href="#kadro" class="kucuk">Kadro →</a></div>${uy.length ? `<ul class="liste">${uy.slice(0, 6).map(x => `<li>${kac(x)}</li>`).join('')}</ul>` : '<p class="bos">Herkes maça hazır.</p>'}${izlenmeyen > 1 ? `<p class="kucuk">İzlemediğin ${izlenmeyen} maçın var. Fikstür ve Kupa ekranından izleyebilirsin.</p>` : ''}</div>
    <div class="kutu s4"><div class="bas"><h3>Transfer</h3><a href="#transfer" class="kucuk">Pazar →</a></div>${benimTeklif.length ? `<ul class="liste">${benimTeklif.map(a => { const d = O.artirmaDurumu(D, a); return `<li><span>${kac(a.oyuncu.ad)} <span class="kucuk">${a.oyuncu.mevki}</span></span><span class="etiket ${d.lider === D.benim ? 'tk' : 'kir'}">${d.lider === D.benim ? 'Lider · ' + para(d.fiyat) : 'Geçildin'}</span></li>`; }).join('')}</ul>` : `<p>Pazarda ${D.pazar.length} oyuncu var. Açık artırmalar her gün 21:00 maçlarından önce kapanır.</p>`}${benimSatis.length ? `<p class="kucuk" style="margin-top:6px">Satıştaki oyuncuların: ${benimSatis.map(a => { const d = O.artirmaDurumu(D, a); return kac(a.oyuncu.ad) + ' (' + (d.teklifSayisi ? para(d.fiyat) : 'teklif yok') + ')'; }).join(', ')}</p>` : ''}<p class="kucuk">Bütçe ${para(t.butce)} · Maaş yükü ${para(t.kadro.reduce((x, o) => x + o.maas, 0))}/sezon</p></div>
    <div class="kutu s12"><div class="bas"><h3>Bildirimler</h3></div><ul class="liste">${D.bildirim.slice(0, 10).map((b, i) => { const lig = b.mac && b.sezon === D.sezonNo && D.sonuclar[b.mac[0]]; const kupa = b.kupa != null && b.sezon === D.sezonNo && O.kupaMac(D, b.kupa); const izl = lig ? izlendi(b.mac[0], b.mac[1]) : kupa ? kupaIzlendi(b.kupa) : false; return `<li class="${b.okundu ? '' : 'yeni'}"><span style="flex:1">${kac(b.metin)}</span>${lig || kupa ? `<button class="kucukb" data-bi="${i}">${izl ? 'Rapor' : 'İzle'}</button>` : ''}<span class="kucuk">${b.sezon}. sezon · ${zaman(b.gun || 0)}</span></li>`; }).join('')}</ul></div>
  </div>`;
  const si = $('#sonIzle'); if (si) si.onclick = () => izleAc(son);
  const sg = $('#sonIzleGit'); if (sg) sg.onclick = () => izleAc(O.izlenmemisMac(D));
  const rb = $('#rakipBtn'); if (rb) rb.onclick = () => rakipAnaliziModal(s.rakip);
  const ob = $('#oynat'); if (ob) ob.onclick = maclarOynat(ob);
  const ys = $('#yeniSezon'); if (ys) ys.onclick = async () => { await bekle('Yeni sezon hazırlanıyor: yükselen ve düşen takımlar gruplara dağıtılıyor…'); const hab = O.yeniSezon(D); await kaydet(); ciz(); modal(`<h2 style="margin-right:50px">${D.sezonNo}. sezon başladı</h2>${hab.length ? `<ul class="liste" style="margin-top:12px">${hab.map(x => `<li>${kac(x)}</li>`).join('')}</ul>` : '<p>Yeni sezonda başarılar!</p>'}<div class="dugmeler" style="margin-top:14px"><a class="btn ana" href="#kulup">Altyapıya bak</a><a class="btn" href="#tablo">Yeni grubum</a></div>`); };
  document.querySelectorAll('[data-bi]').forEach(b => b.onclick = () => { const x = D.bildirim[+b.dataset.bi]; if (x.kupa != null) kupaAc(x.kupa); else macAc(x.mac[0], x.mac[1]); });
  if (D.bildirim.some(b => !b.okundu)) { D.bildirim.forEach(b => b.okundu = true); if (D.online) Depo.online.islem({ islem: 'okundu' }); else kaydet(); }
}

// ---------- Rakip analizi ----------
function rakipAnaliziModal(id) {
  if (D.online && (!D.lig[id].kadro || D.lig[id].taslak || D.gruplar[D.lig[id].grup].taslak)) { Promise.all([kulupGetir(id), grupGetir(D.lig[id].grup)]).then(([a, b]) => { if (a && b) rakipAnaliziModal(id); }); return; }
  const r = O.rakipAnalizi(D, id); const t = D.lig[id];
  const zad = { sol: 'sol kanat', mer: 'merkez', sag: 'sağ kanat' };
  const benimAn = ben().taktik.anlayis;
  const karsi = { 'Hücum': 'Savunma', 'Dengeli': 'Hücum', 'Savunma': 'Dengeli' }[r.taktik.anlayis];
  const ipucu = [`${t.ad} genelde <b>${kac(r.taktik.anlayis.toLowerCase())}</b> anlayışla oynuyor. Buna karşı <b>${karsi.toLowerCase()}</b> anlayışı avantajlı olabilir${benimAn === karsi ? ' (şu an zaten öyle oynuyorsun)' : ''}.`];
  if (r.taktik.pres === 'Yüksek') ipucu.push('Rakip yüksek pres yapıyor; arkasında boşluk kalıyor. Hızlı hücumcuların varsa bundan faydalanabilirsin.');
  if (r.mac && r.ayrinti) ipucu.push(`Şutlarının %${r.bolge[r.tehlike]}'i ${zad[r.tehlike]}dan geliyor. O tarafı sağlam tutan bir diziliş işe yarayabilir.`);
  modal(`<div class="sira" style="margin-right:50px">${roz(id, 'b')}<div><div class="kucuk">Rakip analizi</div><h2>${kac(t.ad)}</h2><div class="kucuk">${kac(r.grup)} · ${kac(r.taktik.dizilis)} · ${kac(r.taktik.anlayis)} · ${kac(r.taktik.pres)} pres · güç ${r.guc}</div></div></div>
  ${r.mac ? `<div class="izgara" style="margin-top:16px"><div class="ic s6"><h3 style="margin-bottom:8px">Bu sezon (${r.mac} maç)</h3><div class="satirlar"><span>Son 5 maç</span><span>${r.form.map(f => `<span class="f ${f}">${f}</span>`).join('') || '-'}</span><span>Attığı gol (maç başı)</span><span>${vir(r.ag)}</span><span>Yediği gol</span><span>${vir(r.yg)}</span><span>xG / rakibe verdiği xG</span><span>${vir(r.xg)} / ${vir(r.xga)}</span>${r.ayrinti ? `<span>Şut</span><span>${vir(r.sut)}</span><span>Topla oynama</span><span>%${r.topla}</span>` : ''}<span>En golcüsü</span><span>${r.enGolcu ? kac(r.enGolcu.ad) + ' (' + r.enGolcu.gol + ')' : '-'}</span></div></div>
  ${r.ayrinti ? '' : '<div class="ic s6"><h3>Ayrıntılı analiz</h3><p>Bu takım başka bir grupta oynuyor. Gözlemcilerimiz sadece skorları ve beklenen golleri takip edebildi.</p></div>'}<div class="ic s6" ${r.ayrinti ? '' : 'hidden'}><h3 style="margin-bottom:8px">Ataklar nereden geliyor?</h3>${['sol', 'mer', 'sag'].map(z => `<div class="ozb"><span>${zad[z]}</span><div class="bar"><i style="width:${r.bolge[z]}%;background:${z === r.tehlike ? 'var(--or)' : 'var(--tk)'}"></i></div><span>%${r.bolge[z]}</span></div>`).join('')}<p class="kucuk">Gol bölgeleri: sol ${r.bolgeGol.sol}, merkez ${r.bolgeGol.mer}, sağ ${r.bolgeGol.sag}</p></div></div>` : '<p class="bos">Bu sezon henüz lig maçı oynamadılar.</p>'}
  <div class="ic" style="margin-top:14px"><h3 style="margin-bottom:6px">Taktik ipuçları</h3>${ipucu.map(x => `<p>${x}</p>`).join('')}<div class="dugmeler" style="margin-top:10px"><a class="btn" href="#taktik">Taktiği ayarla</a></div></div>`);
}

// ---------- Oyuncu kartı ----------
const t_kadroda = o => ben().kadro.includes(o);
function sozlesmeModal(o) {
  const tl = O.sozlesmeTalebi(D, o);
  const m = modal(`<h3 style="margin:0 50px 6px 0">${kac(o.ad)} · sözleşme görüşmesi</h3>
  <p>Şu anki sözleşmesi ${o.sozlesme <= D.sezonNo ? '<b>bu sezon sonunda bitiyor</b>; yenilemezsen bedelsiz gidecek' : o.sozlesme + '. sezon sonuna kadar'}. Oyuncuyla günde bir kez görüşebilirsin. Moral yüksekse daha az, formdaysa daha çok ister. Çok düşük teklif moralini bozar.</p>
  <div class="satirlar" style="margin:12px 0"><span>Şu anki maaş</span><span>${para(o.maas)}/sezon</span><span>Menajerinin beklentisi (yaklaşık)</span><span style="color:var(--or-yazi)">${para(tl.maas * (0.95 + (o.id % 10) / 100))}/sezon</span><span>En uzun süre</span><span>${tl.maxYil} yıl (${o.yas} yaş)</span><span>Moral</span><span>${moralYaz(o.moral)}</span></div>
  <div class="izgara" style="gap:10px"><label class="kucuk s6" style="display:flex;flex-direction:column;gap:6px">Süre<select id="szYil">${[1, 2, 3, 4].filter(y => y <= tl.maxYil).map(y => `<option value="${y}" ${y === Math.min(3, tl.maxYil) ? 'selected' : ''}>${y} yıl (${D.sezonNo + y}. sezon sonuna kadar)</option>`).join('')}</select></label>
  <label class="kucuk s6" style="display:flex;flex-direction:column;gap:6px">Yıllık maaş teklifi (milyon ₺)<input id="szMaas" type="number" inputmode="decimal" step="0.001" min="0.001" value="${tl.maas.toFixed(3)}"></label></div>
  <p class="hata" id="szSonuc" role="status"></p>
  <div class="dugmeler"><button class="ana" id="szTeklif">Teklif et</button><button id="szKapat">Vazgeç</button></div>`);
  m.querySelector('#szKapat').onclick = kapatModal;
  m.querySelector('#szTeklif').onclick = async () => { const yil = +m.querySelector('#szYil').value, maas = parseFloat(String(m.querySelector('#szMaas').value).replace(',', '.')); const r = await yap('sozlesme', { id: o.id, yil, maas }, () => O.sozlesmeYenile(D, o.id, yil, maas)); await kaydet(); if (r.ok) { toast(r.mesaj); kapatModal(); ciz(); } else { m.querySelector('#szSonuc').textContent = r.mesaj; if (r.karsi) m.querySelector('#szMaas').value = r.karsi.toFixed(3); } };
}
function oyuncuKarti(o, takimId, ekstra = {}) {
  const g = O.guc(o); const kl = o.mevki === 'KL';
  const mevkiler = kl ? ['KL'] : MEVKI_SIRA.filter(m => m !== 'KL');
  const enIyi = mevkiler.map(m => [m, O.guc(o, m)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const ozler = kl ? [['Refleks', 'ref'], ['Yer tutma', 'yer'], ['Pas', 'pas'], ['Fizik', 'fiz']] : [['Hız', 'hiz'], ['Şut', 'sut'], ['Pas', 'pas'], ['Top sürme', 'top'], ['Savunma', 'sav'], ['Fizik', 'fiz']];
  const fark = O.ikiYuzFarki(D, o);
  const yorum = kl ? 'Kaleci puanları kurtarış ve yenen gole bağlı; iki yüz karşılaştırması saha oyuncuları için yapılır.' : fark == null ? 'Bu sezon henüz maça çıkmadı.' : fark >= 0.25 ? `Kâğıttan iyi: sahada gücünün söylediğinden daha iyi oynuyor (+${vir(fark)}).` : fark <= -0.25 ? `Kâğıtta kalıyor: gücünün gerisinde bir performans gösteriyor (${vir(fark)}).` : 'Gücüyle uyumlu bir performans gösteriyor.';
  const ort = o.sezon.mac ? vir((o.sezon.puanTop / o.sezon.mac).toFixed(2)) : '-';
  const benimMi = takimId === D.benim;
  const m = modal(`<div class="sira" style="margin-right:50px"><span class="mevki" style="width:58px;height:58px;font-size:18px">${kac(o.mevki)}</span><div><h2>${kac(o.ad)}</h2><div class="kucuk">${kac(o.ulke)} · ${o.yas} yaş · ${takimId != null ? kac(D.lig[takimId].ad) : 'Transfer pazarı'} ${durumEt(o)}</div></div><div class="gucb">${g}<small>güç</small></div></div>
  <div class="izgara" style="margin-top:16px">
    <div class="ic s6"><h3 style="margin-bottom:8px">Özellikler</h3>${ozler.map(([ad, k]) => `<div class="ozb"><span>${ad}</span><div class="bar"><i style="width:${o.oz[k]}%;background:${o.oz[k] >= 75 ? 'var(--tk)' : o.oz[k] >= 60 ? 'var(--sar)' : 'var(--kir)'}"></i></div><b>${o.oz[k]}</b></div>`).join('')}
      <p class="kucuk" style="margin-top:8px">En iyi mevkileri: ${enIyi.map(([mv, gg]) => `${mv} ${gg}`).join(' · ')}</p></div>
    <div class="ic s6"><h3 style="margin-bottom:8px">Durum</h3><div class="satirlar"><span>Potansiyel (gözlemci)</span><span>${yildiz(O.potansiyelAraligi(o, D))}</span><span>Form</span><span>${formOk(o.form)}</span><span>Kondisyon</span><span>%${Math.round(o.kondisyon * 100)}</span><span>Moral</span><span>${moralYaz(o.moral)}</span><span>Liderlik</span><span>${O.liderlik(o)}</span>${o.sozlesme != null ? `<span>Sözleşme</span><span>${o.sozlesme == null ? '-' : o.sozlesme <= D.sezonNo ? '<span class="etiket sar">Bu sezon bitiyor</span>' : `${sozKalan(o)} sezon kaldı`}</span>` : ''}<span>Değer</span><span>${para(O.deger(o))}</span><span>Maaş</span><span>${para(o.maas)}/sezon</span><span>Kariyer</span><span>${o.kariyer.mac} maç · ${o.kariyer.gol} gol</span>${takimId != null ? `<span>Bu kulüpte</span><span>${o.kk.mac} maç · ${o.kk.gol} gol · ${o.kk.asist} asist</span>` : ''}</div></div>
    <div class="ic s12"><h3 style="margin-bottom:6px">Bu sezon · iki yüz</h3><div class="satirlar" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr) auto)"><span>Maç</span><span>${o.sezon.mac}</span><span>Gol (xG)</span><span>${o.sezon.gol} (${vir(o.sezon.xg.toFixed(1))})</span><span>Asist</span><span>${o.sezon.asist}</span><span>Sarı kart</span><span>${o.sezon.sari || 0}${(o.sezon.sari || 0) % 4 === 3 ? ' <span class="etiket sar">1 sarı daha: ceza</span>' : ''}</span><span>Ort. maç puanı</span><span>${ort}</span></div><p style="margin-top:8px">${kac(yorum)}</p></div>
    <div class="ic s12"><h3 style="margin-bottom:6px">Kariyer</h3>${(() => { const k = O.oyuncuGecmisi(D, o, takimId); return k.length ? `<div class="scroll"><table><thead><tr><th class="l">Sezon</th><th class="l">Kulüp</th><th>Maç</th><th>Gol</th><th>Asist</th><th>Ort. puan</th></tr></thead><tbody>${k.map(x => `<tr><td class="l">${x.s}. sezon${x.simdi ? ' <span class="etiket tk">şimdi</span>' : ''}</td><td class="l">${x.t != null && D.lig[x.t] ? `<a href="#" class="t trl" data-trk="${x.t}">${roz(x.t)}${kac(kulupAdi(x.t))}</a>` : '-'}</td><td>${x.m}</td><td>${x.g}</td><td>${x.a}</td><td>${x.m ? vir((x.p / x.m).toFixed(2)) : '-'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="kucuk">Henüz maça çıkmadı.</p>'; })()}</div>
  </div>
  ${benimMi ? (O.satistaMi(D, o.id) ? `<p style="margin-top:14px">Bu oyuncu açık artırmada. <a href="#transfer">Transfer ekranından</a> durumunu takip edebilirsin.</p>` : `<div class="dugmeler" style="margin-top:14px">${t_kadroda(o) ? `<button class="tk" id="sozBtn">Sözleşmeyi yenile</button><button id="kapBtn" ${kaptanMi(o) ? 'disabled' : ''}>${kaptanMi(o) ? 'Kaptan' : 'Kaptan yap'}</button>` : ''}<button class="ana" id="artBtn">Açık artırmaya çıkar</button><button id="satBtn">Oyuna sat (${para(O.deger(o) * 0.7)})</button></div>`)
    : takimId != null ? (O.satistaMi(D, o.id) ? `<div class="dugmeler" style="margin-top:14px"><a class="btn ana" href="#transfer">Açık artırmada · teklif ver</a></div>` : `<p class="kucuk" style="margin-top:14px">Bu oyuncuya doğrudan teklif verilemez. Kulübü onu açık artırmaya çıkarırsa transfer pazarında görünür.</p>`) : ''}${ekstra.html || ''}`);
  const sb = m.querySelector('#satBtn');
  if (sb) sb.onclick = () => onay(`${o.ad} oyuna ${para(O.deger(o) * 0.7)} karşılığında satılacak. Bu geri alınamaz.`, async () => { const r = await yap('oyuncuSat', { id: o.id }, () => O.oyuncuSat(D, o.id)); toast(r.mesaj); if (r.ok) { await kaydet(); ciz(); } });
  const ab = m.querySelector('#artBtn'); if (ab) ab.onclick = () => satisModal(o);
  const sz = m.querySelector('#sozBtn'); if (sz) sz.onclick = () => sozlesmeModal(o);
  const kp = m.querySelector('#kapBtn'); if (kp) kp.onclick = async () => { const r = await yap('kaptan', { id: o.id }, () => O.kaptanYap(D, o.id)); toast(r.mesaj); if (r.ok) { await kaydet(); kapatModal(); ciz(); } };
  return m;
}

// ---------- Kadro ----------
const SAHA = {
  '4-4-2': [[50, 90], [13, 71], [37, 74], [63, 74], [87, 71], [13, 45], [38, 48], [62, 48], [87, 45], [37, 17], [63, 17]],
  '4-3-3': [[50, 90], [13, 71], [37, 74], [63, 74], [87, 71], [50, 55], [28, 43], [72, 43], [15, 20], [50, 15], [85, 20]],
  '4-2-3-1': [[50, 90], [13, 71], [37, 74], [63, 74], [87, 71], [37, 56], [63, 56], [15, 33], [50, 35], [85, 33], [50, 14]],
  '3-5-2': [[50, 90], [25, 73], [50, 75], [75, 73], [10, 46], [50, 56], [31, 43], [69, 43], [90, 46], [37, 17], [63, 17]],
  '5-3-2': [[50, 90], [9, 64], [30, 74], [50, 76], [70, 74], [91, 64], [50, 52], [25, 43], [75, 43], [37, 17], [63, 17]]
};
function kadroOzet(t) {
  const n = t.kadro.length || 1;
  const yas = t.kadro.reduce((x, o) => x + o.yas, 0) / n;
  const deger = t.kadro.reduce((x, o) => x + O.deger(o), 0);
  const moral = t.kadro.reduce((x, o) => x + (o.moral || 70), 0) / n;
  const sakat = t.kadro.filter(o => o.sakat > 0 || o.ceza > 0).length;
  const enIyi = [...t.kadro].sort((a, b) => O.guc(b) - O.guc(a)).slice(0, 4);
  return `<div class="ozet"><div class="sayi"><small>Takım gücü</small><b>${O.takimGucu(O.ilk11(t).dizilis)}</b></div><div class="sayi"><small>Ortalama yaş</small><b>${yas.toFixed(1).replace('.', ',')}</b></div><div class="sayi"><small>Takım morali</small><b>${moralYaz(moral)}</b></div><div class="sayi vurgu"><small>Kadro değeri</small><b>${para(deger)}</b></div></div>
  ${sakat ? `<p class="kucuk" style="margin:10px 0 0">${sakat} oyuncu sakat ya da cezalı.</p>` : ''}
  <div class="yildizlar">${enIyi.map(o => `<button type="button" class="ykart" data-o="${o.id}"><span class="yg">${O.guc(o)}<small>${o.mevki}</small></span><span class="yad">${kac(o.ad)}<small>${o.yas} yaş · ${para(O.deger(o))}</small></span></button>`).join('')}</div>`;
}
// kadro tablosu: ilk dokunuş varsayılan yön, aynı başlığa ikinci dokunuş ters yön
const SIRA_F = { mevki: o => MEVKI_SIRA.indexOf(o.mevki), yas: o => o.yas, guc: o => -O.guc(o), mac: o => -o.sezon.mac, gol: o => -o.sezon.gol, asist: o => -o.sezon.asist, ort: o => -(o.sezon.mac ? o.sezon.puanTop / o.sezon.mac : 0), deger: o => -O.deger(o), moral: o => -(o.moral || 70), soz: o => o.sozlesme || 0 };
const SIRA_DEGER = Object.fromEntries(Object.entries(SIRA_F).map(([k, f]) => [k, (a, b) => f(a) - f(b)]));
const SIRA_ARTAN = ['mevki', 'yas', 'soz']; // bu sütunlarda ilk dokunuş küçükten büyüğe
function kadroEkrani() { spoilerKapisi(kadroCiz); }
function kadroCiz() {
  const t = ben(); const d = O.ilk11(t).dizilis; const sl = M.DIZILIS[t.taktik.dizilis].map(s => s.split(':')[0]);
  const ilkIdler = new Set(d.map(x => x.o.id));
  const kadro = [...t.kadro].sort((a, b) => siralama ? (siraTers ? -1 : 1) * SIRA_DEGER[siralama](a, b) : (MEVKI_SIRA.indexOf(a.mevki) - MEVKI_SIRA.indexOf(b.mevki)) || O.guc(b) - O.guc(a));
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Kadro</h1><p>${t.kadro.length} oyuncu · Diziliş ${kac(t.taktik.dizilis)} · Takım gücü ${O.takimGucu(d)} · Kaptan: ${t.kaptan && t.kadro.find(o => o.id === t.kaptan) ? kac(t.kadro.find(o => o.id === t.kaptan).ad) : '<b style="color:var(--or-yazi)">seçilmedi</b>'}</p></div><div class="dugmeler"><button id="oto">En iyi 11'i otomatik diz</button><a class="btn" href="#taktik">Taktik</a></div></div>
  <div class="izgara"><div class="kutu s5"><div class="bas"><h3>İlk 11</h3><span class="kucuk">Değiştirmek için oyuncuya dokun</span></div>
    <div class="saha"><div class="ceza" style="top:0;border-top:0"></div><div class="ceza" style="bottom:0;border-bottom:0"></div>${d.map((s, i) => { const [x, y] = SAHA[t.taktik.dizilis][i]; const sinif = s.o.kondisyon < 0.75 ? 'yorgun' : ''; return `<button class="slot ${sinif}" data-slot="${i}" style="left:${x}%;top:${y}%"><span class="daire">${O.guc(s.o, sl[i])}${t.kaptan === s.o.id ? '<i class="kbant">C</i>' : ''}</span><span class="isim">${kac(s.o.ad.split(' ').slice(-1)[0])}</span><span class="mv">${sl[i]} · %${Math.round(s.o.kondisyon * 100)}</span></button>`; }).join('')}</div>
    <p class="kucuk" style="margin-top:10px">Turuncu çerçeve: kondisyonu %75'in altında, sakatlanma riski yüksek. Sakat ve cezalı oyuncular otomatik olarak yerine en iyi alternatifle değiştirilir.</p></div>
  <div class="kutu s7"><div class="bas"><h3>Kadro özeti</h3><span class="kucuk">${t.kadro.length} oyuncu</span></div>${kadroOzet(t)}</div>
  <div class="kutu s12"><div class="bas"><h3>Oyuncular</h3><span class="kucuk">Sıralamak için sütun başlığına dokun</span></div><div class="scroll"><table><thead><tr><th class="l" data-sir="mevki">Mvk</th><th class="l">Oyuncu</th><th data-sir="yas">Yaş</th><th data-sir="guc">Güç</th><th>Form</th><th>Kond.</th><th data-sir="moral">Moral</th><th class="gz" data-sir="soz" title="Bu sezon dahil kalan sezon sayısı">Kalan sezon</th><th class="gz" data-sir="mac">Maç</th><th data-sir="gol">G</th><th class="gz" data-sir="asist">A</th><th class="gz" data-sir="ort">Ort</th><th class="gz" data-sir="deger">Değer</th></tr></thead><tbody>
  ${kadro.map(o => `<tr class="tik" data-o="${o.id}"><td class="l"><span class="etiket ${ilkIdler.has(o.id) ? 'tk' : ''}">${o.mevki}</span></td><td class="l"><span class="t" style="flex-wrap:wrap">${kac(o.ad)} ${durumEt(o)}</span></td><td>${o.yas}</td><td><b>${O.guc(o)}</b></td><td>${formOk(o.form)}</td><td>${kondBar(o.kondisyon)}</td><td>${moralYaz(o.moral)}</td><td class="gz">${sozYaz(o)}</td><td class="gz">${o.sezon.mac}</td><td>${o.sezon.gol}</td><td class="gz">${o.sezon.asist}</td><td class="gz">${o.sezon.mac ? vir((o.sezon.puanTop / o.sezon.mac).toFixed(1)) : '-'}</td><td class="gz">${para(O.deger(o))}</td></tr>`).join('')}
  </tbody></table></div><p class="kucuk">Turkuaz mevki etiketi: ilk 11'de. Kaptanı ve sözleşmeleri oyuncu kartından yönetirsin. Yedekte kalan iyi oyuncuların morali düşer; kaptanın liderliği kötü günlerde takımı toparlar. Sütun başlıklarına dokunarak sıralayabilirsin.</p></div></div>`;
  document.querySelectorAll('[data-o]').forEach(r => r.onclick = () => oyuncuKarti(t.kadro.find(o => o.id === +r.dataset.o), D.benim));
  document.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => slotSec(+b.dataset.slot));
  document.querySelectorAll('[data-sir]').forEach(th => { th.style.cursor = 'pointer'; if (th.dataset.sir === siralama) th.insertAdjacentText('beforeend', SIRA_ARTAN.includes(siralama) !== siraTers ? ' ▲' : ' ▼'); th.onclick = () => {
    const k = th.dataset.sir; siraTers = siralama === k ? !siraTers : false; siralama = k; kadroCiz(); }; });
  $('#oto').onclick = async () => { await yap('ayar', { secilen: null }, () => { t.secilen = null; }); toast('İlk 11 güç ve kondisyona göre otomatik dizildi.'); kadroCiz(); };
}
function slotSec(i) {
  const t = ben(); const d = O.ilk11(t).dizilis; const mv = M.DIZILIS[t.taktik.dizilis][i].split(':')[0];
  const adaylar = t.kadro.filter(o => (mv === 'KL') === (o.mevki === 'KL')).sort((a, b) => O.guc(b, mv) - O.guc(a, mv));
  const m = modal(`<h3 style="margin:0 50px 4px 0">${mv} mevkiine oyuncu seç</h3><p class="kucuk">Şu an: ${kac(d[i].o.ad)}. Rakam, oyuncunun bu mevkideki gücüdür.</p><div class="scroll"><table><tbody>${adaylar.map(o => { const yok = o.sakat > 0 || o.ceza > 0; const yer = d.findIndex(x => x.o.id === o.id); return `<tr class="tik" data-sec="${o.id}" ${yok ? 'style="opacity:.5"' : ''}><td class="l"><span class="etiket">${o.mevki}</span></td><td class="l"><span class="t">${kac(o.ad)} ${durumEt(o)} ${yer >= 0 ? `<span class="etiket tk">İlk 11 · ${M.DIZILIS[t.taktik.dizilis][yer].split(':')[0]}</span>` : ''}</span></td><td><b>${O.guc(o, mv)}</b></td><td>${kondBar(o.kondisyon)}</td></tr>`; }).join('')}</tbody></table></div>`);
  m.querySelectorAll('[data-sec]').forEach(r => r.onclick = async () => {
    const o = t.kadro.find(x => x.id === +r.dataset.sec); if (o.sakat > 0 || o.ceza > 0) return toast('Bu oyuncu sıradaki maçta oynayamaz.');
    const sec = d.map(x => x.o.id); const eski = sec.indexOf(o.id); if (eski >= 0) sec[eski] = sec[i]; sec[i] = o.id;
    await yap('ayar', { secilen: sec }, () => { t.secilen = sec; }); kapatModal(); kadroCiz();
  });
}

// ---------- Taktik ----------
function taktikEkrani() {
  const t = ben(); const s0 = O.siradakiMac(D), s = s0 && !s0.yok ? s0 : null;
  const DIZ = { '4-4-2': 'Dengeli, iki forvet. Her bölgede yeterli adam.', '4-3-3': 'Kanat forvetleriyle geniş hücum. Kanatlar güçlü.', '4-2-3-1': 'İki ön libero arkada güven verir, 10 numara oyunu kurar.', '3-5-2': 'Orta sahaya hâkim olur ama kanat arkaları zayıf kalır.', '5-3-2': 'Sağlam savunma, kontra atak için ideal.' };
  const AN = { 'Hücum': 'Daha çok pozisyon üretirsin ama arkada boşluk bırakırsın. Savunma kurup kontraya çıkan takımlara karşı risklidir.', 'Dengeli': 'Risk almadan oynarsın. Kapanan takımları sabırla açar, hücuma çıkan takımlara karşı biraz zorlanırsın.', 'Savunma': 'Az pozisyon verirsin, rakip hücuma çıktıkça kontra atak fırsatların artar. Dengeli takımlara karşı skor üretmek zordur.' };
  const PR = { 'Yüksek': 'Topu rakip yarı sahada kazanırsın ama oyuncular çok yorulur. Hızlı forvetlere karşı arkan açık kalır.', 'Orta': 'Ne çok yorulursun ne de çok risk alırsın.', 'Düşük': 'Rakibe topu bırakırsın, oyuncuların dinç kalır, arkana top atılması zorlaşır.' };
  const tal = t.talimat;
  const secim = (grup, ops, akt, acik) => `<div class="secim">${ops.map(x => `<button data-g="${grup}" data-v="${x}" class="${x === akt ? 'secili' : ''}"><b>${x}</b><small>${acik[x]}</small></button>`).join('')}</div>`;
  const sel = (id, ops, v, et) => `<label class="kucuk" style="display:flex;flex-direction:column;gap:4px">${et}<select id="${id}">${ops.map(([k, ad]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>`;
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Taktik</h1><p>Her ayarın bir kazancı, bir de bedeli var. Hiçbir taktik her zaman en iyisi değil; rakibe göre seç.</p></div>${s ? `<button id="rakipA">Sıradaki rakip: ${kac(D.lig[s.rakip].ad)}</button>` : ''}</div>
  <div class="izgara">
    <div class="kutu s12"><h3>Diziliş</h3>${secim('dizilis', Object.keys(DIZ), t.taktik.dizilis, DIZ)}</div>
    <div class="kutu s6"><h3>Oyun anlayışı</h3>${secim('anlayis', ['Hücum', 'Dengeli', 'Savunma'], t.taktik.anlayis, AN)}</div>
    <div class="kutu s6"><h3>Pres</h3>${secim('pres', ['Yüksek', 'Orta', 'Düşük'], t.taktik.pres, PR)}</div>
    <div class="kutu s6"><h3>Maç içi talimatlar</h3><p class="kucuk">Maç saatinde (12:00, 16:00, 21:00) çevrimiçi olmana gerek yok. Takımın bu talimatlara göre hareket eder.</p>
      <div class="izgara" style="gap:10px">${[sel('tDk', [[60, "60'"], [70, "70'"], [80, "80'"]], tal.dk, 'Talimat dakikası'), sel('tOnde', [['Savunma', 'Geri çekil (savunma)'], ['Aynı', 'Aynen devam'], ['Hücum', 'Farkı aç (hücum)']], tal.onde, 'Öndeysek'), sel('tGeride', [['Hücum', 'Hücuma geç'], ['Aynı', 'Aynen devam']], tal.geride, 'Gerideysek'), sel('tDeg', [[55, "55'"], [60, "60'"], [65, "65'"], [70, "70'"]], tal.degisiklik, 'İlk oyuncu değişikliği')].map(x => `<div class="s6">${x}</div>`).join('')}</div></div>
    <div class="kutu s12"><div class="bas"><h3>Hazırlık maçı</h3><span class="kucuk">Kaydedilmez, kondisyonu etkilemez. Taktiğini denemek için.</span></div>
      <div class="dugmeler"><select id="hzRakip">${D.grup.takimlar.filter(id => id !== D.benim).map(id => D.lig[id]).concat(s && D.lig[s.rakip].grup !== ben().grup ? [D.lig[s.rakip]] : []).map(x => `<option value="${x.id}" ${s && x.id === s.rakip ? 'selected' : ''}>${kac(x.ad)}</option>`).join('')}</select><button class="tk" id="hzOyna">Hazırlık maçı oyna</button></div></div>
  </div>`;
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = async () => {
    const g = b.dataset.g, v = b.dataset.v;
    await yap('ayar', { taktik: { [g]: v } }, () => { if (g === 'dizilis' && t.taktik.dizilis !== v) t.secilen = null; t.taktik[g] = v; });
    await kaydet(); toast('Taktik kaydedildi.'); taktikEkrani();
  });
  const talKaydet = async () => { const tl = { dk: +$('#tDk').value, onde: $('#tOnde').value, geride: $('#tGeride').value, degisiklik: +$('#tDeg').value }; await yap('ayar', { talimat: tl }, () => { t.talimat = tl; }); toast('Talimatlar kaydedildi.'); };
  ['#tDk', '#tOnde', '#tGeride', '#tDeg'].forEach(x => $(x).onchange = talKaydet);
  const ra = $('#rakipA'); if (ra) ra.onclick = () => rakipAnaliziModal(s.rakip);
  $('#hzOyna').onclick = async () => {
    const rid = +$('#hzRakip').value; let m; if (D.online) { const r = await Depo.online.islem({ islem: 'hazirlik', rakip: rid }); if (!r.ok) return toast(r.mesaj); m = r.mac; } else m = O.hazirlikMaci(D, rid, Math.floor(Math.random() * 1e6));
    const mm = modal('<div id="hzKok"></div>', true);
    macOynatici(mm.querySelector('#hzKok'), m, { baslik: 'Hazırlık maçı · sonuç kaydedilmez' });
  };
}

// ---------- Transfer ----------
const kulupAdi = id => id == null ? 'Serbest' : D.lig[id].ad;
function transferListesi(liste, takimId, bos) {
  if (!liste.length) return `<p class="bos">${bos || 'Henüz transfer yok.'}</p>`;
  const kulupLink = id => `<a href="#" class="t trl" data-trk="${id}">${roz(id)}${kac(kulupAdi(id))}</a>`;
  return `<div class="scroll"><table><thead><tr><th class="l">Zaman</th><th class="l">Oyuncu</th><th class="l">Nereden</th><th class="l">Nereye</th><th>Bedel</th></tr></thead><tbody>${liste.map(x => {
    const gelen = takimId != null && x.kime === takimId, giden = takimId != null && x.kimden === takimId;
    const nereye = x.tip === 'oyuna' ? 'Oyuna satıldı' : 'Serbest bırakıldı';
    return `<tr><td class="l kucuk">${x.sezon}. sezon · ${x.gun + 1}. gün</td><td class="l"><span class="t">${gelen ? '<span class="etiket tk">Geldi</span>' : giden ? '<span class="etiket or">Gitti</span>' : ''} <a href="#" class="trl" data-tro="${x.oid != null ? x.oid : ''}" data-ad="${kac(x.ad)}" data-kime="${x.kime != null ? x.kime : ''}" data-kimden="${x.kimden != null ? x.kimden : ''}"><b>${kac(x.ad)}</b></a> <span class="kucuk">${x.mevki} · ${x.yas} · ${x.guc}</span></span></td><td class="l">${x.kimden != null ? kulupLink(x.kimden) : '<span class="kucuk">Serbest oyuncu</span>'}</td><td class="l">${x.kime != null ? kulupLink(x.kime) : `<span class="kucuk">${nereye}</span>`}</td><td>${x.fiyat ? para(x.fiyat) : '-'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
// transfer listelerinde kulübe ve oyuncuya tıklama
document.addEventListener('click', async e => {
  const k = e.target.closest('[data-trk]');
  if (k) { e.preventDefault(); kapatModal(); takimAc(+k.dataset.trk); return; }
  const y = e.target.closest('[data-tro]'); if (!y) return;
  e.preventDefault();
  const oid = y.dataset.tro === '' ? null : +y.dataset.tro, ad = y.dataset.ad;
  const bul = id => { const t = D.lig[id]; return t && t.kadro ? t.kadro.find(o => oid != null ? o.id === oid : o.ad === ad) : null; };
  for (const t of D.lig) if (t && t.kadro && !t.taslak) { const o = bul(t.id); if (o) return oyuncuKarti(o, t.id); }
  for (const id of [y.dataset.kime, y.dataset.kimden].filter(v => v !== '').map(Number)) {
    if (await kulupGetir(id)) { const o = bul(id); if (o) return oyuncuKarti(o, id); }
  }
  toast(`${ad} artık bu kulüplerin kadrosunda değil.`);
});
function satisModal(o) {
  const dg = O.deger(o);
  const m = modal(`<h3 style="margin:0 50px 6px 0">${kac(o.ad)} · açık artırmaya çıkar</h3>
  <p>Başlangıç fiyatını sen belirlersin. Diğer kulüpler bugünkü 21:00 maçlarından önceye kadar teklif verir, en yüksek teklif kazanır. Teklif gelmezse oyuncu kadronda kalır.</p>
  <div class="satirlar" style="margin:12px 0"><span>Piyasa değeri</span><span>${para(dg)}</span><span>Oyuna anında satış</span><span>${para(dg * 0.7)}</span><span>Güç · yaş</span><span>${O.guc(o)} · ${o.yas}</span></div>
  <label class="kucuk" style="display:flex;flex-direction:column;gap:6px">Başlangıç fiyatı (milyon ₺, örn. 0,25 = 250 bin ₺)<input type="number" inputmode="decimal" step="0.01" min="0.01" id="basFiyat" value="${dg < 1 ? dg.toFixed(2) : dg.toFixed(1)}"></label>
  <p class="kucuk" style="margin-top:8px">İpucu: piyasa değerinin altında başlatırsan daha çok kulüp ilgilenir, fiyat artırmayla yükselir. Çok yüksek başlatırsan teklif gelmeyebilir.</p>
  <div class="dugmeler" style="margin-top:12px"><button class="ana" id="cikar">Açık artırmaya çıkar</button><button id="vazgec">Vazgeç</button></div>`);
  m.querySelector('#vazgec').onclick = kapatModal;
  m.querySelector('#cikar').onclick = async () => { const v = parseFloat(String(m.querySelector('#basFiyat').value).replace(',', '.')); const r = await yap('satisaCikar', { id: o.id, fiyat: v }, () => O.satisaCikar(D, o.id, v)); toast(r.mesaj); if (r.ok) { await kaydet(); kapatModal(); ciz(); } };
}
const trFiltre = { mevki: '', sira: 'ilan', butce: true }; let trSekme = 'pazar';
function altSekmeler(liste, aktif, ad) { return `<div class="altsekme" role="tablist">${liste.map(([k, et, n]) => `<button role="tab" data-${ad}="${k}" class="${k === aktif ? 'aktif' : ''}" aria-selected="${k === aktif}">${et}${n ? ` <span class="nokta">${n}</span>` : ''}</button>`).join('')}</div>`; }
function transferEkrani() {
  const t = ben(); const rez = O.rezerve(D); const kul = t.butce - rez;
  const benimkiler = D.pazar.filter(a => a.satici === D.benim);
  const tekliflerim = D.pazar.filter(a => O.benimMax(D, a) > 0);
  const tumu = D.pazar.filter(a => a.satici !== D.benim);
  let digerleri = tumu.filter(a => (!trFiltre.mevki || a.oyuncu.mevki === trFiltre.mevki) && (!trFiltre.butce || O.artirmaDurumu(D, a).fiyat <= kul || O.benimMax(D, a) > 0));
  // İlan sırası sabit kalır; fiyat sıralaması başlangıç fiyatına göre (teklif verince kartlar yer değiştirmesin)
  if (trFiltre.sira !== 'ilan') digerleri.sort({ fiyat: (a, b) => a.baslangic - b.baslangic, guc: (a, b) => O.guc(b.oyuncu) - O.guc(a.oyuncu), yas: (a, b) => a.oyuncu.yas - b.oyuncu.yas }[trFiltre.sira]);
  const kart = a => { const o = a.oyuncu, d = O.artirmaDurumu(D, a); const lider = d.lider === D.benim, gec = O.benimMax(D, a) > 0 && !lider;
    return `<div class="okart ${lider ? 'lider' : gec ? 'gecildi' : ''}"><div class="ust2"><span class="mevki">${o.mevki}</span><div><b>${kac(o.ad)}</b><div class="kucuk">${kac(o.ulke)} · ${o.yas} yaş</div></div><div class="gucb">${O.guc(o)}<small>güç</small></div></div>
      <div class="satirlar"><span>Satan</span><span>${a.satici != null ? `<span class="t" style="justify-content:flex-end">${roz(a.satici)}${kac(kulupAdi(a.satici))} <span class="etiket">${O.SEVIYE[D.lig[a.satici].seviye]}</span></span>` : 'Serbest oyuncu'}</span><span>Potansiyel</span><span>${yildiz(O.potansiyelAraligi(o, D))}</span><span>Piyasa değeri</span><span>${para(a.deger)}</span><span>Maaş</span><span>${para(o.maas)}/sezon</span><span>Başlangıç</span><span>${para(a.baslangic)}</span><span>Güncel fiyat</span><span style="color:var(--or-yazi)">${para(d.fiyat)}</span><span>Durum</span><span>${lider ? '<span class="etiket tk">En yüksek teklif sende</span>' : gec ? '<span class="etiket kir">Teklifin geçildi</span>' : d.teklifSayisi ? `<span class="etiket">${d.teklifSayisi} kulüp ilgileniyor</span>` : '<span class="etiket">Teklif yok</span>'}</span>${O.benimMax(D, a) ? `<span>Senin üst limitin</span><span>${para(O.benimMax(D, a))}</span>` : ''}</div>
      <div class="teklif"><input type="number" inputmode="decimal" step="0.01" min="${a.baslangic}" placeholder="Üst limit (milyon ₺)" aria-label="${kac(o.ad)} için üst limit" data-in="${a.id}" value="${O.benimMax(D, a) ? Math.max(O.benimMax(D, a), d.fiyat).toFixed(2) : ''}"><button class="ana kucukb" data-tek="${a.id}">Teklif ver</button></div>
      <button class="kucukb" data-kart="${a.id}">Oyuncu kartı</button></div>`; };
  const benimKart = a => { const o = a.oyuncu, d = O.artirmaDurumu(D, a);
    return `<div class="okart"><div class="ust2"><span class="mevki">${o.mevki}</span><div><b>${kac(o.ad)}</b><div class="kucuk">${o.yas} yaş · senin oyuncun</div></div><div class="gucb">${O.guc(o)}<small>güç</small></div></div>
      <div class="satirlar"><span>Başlangıç</span><span>${para(a.baslangic)}</span><span>Piyasa değeri</span><span>${para(a.deger)}</span><span>Güncel fiyat</span><span style="color:var(--or-yazi)">${para(d.fiyat)}</span><span>Durum</span><span>${d.teklifSayisi ? `<span class="etiket tk">${d.teklifSayisi} kulüp teklif verdi</span>` : '<span class="etiket">Henüz teklif yok</span>'}</span></div>
      ${d.teklifSayisi ? '<p class="kucuk">Teklif geldiği için artık satıştan çekilemez. Bugünkü 21:00 maçlarından önce en yüksek teklifle satılacak.</p>' : `<button class="kucukb" data-cek="${a.id}">Satıştan çek</button>`}</div>`; };
  const gecildi = tekliflerim.filter(a => O.artirmaDurumu(D, a).lider !== D.benim).length;
  let icerik = '';
  if (trSekme === 'pazar') icerik = `<div class="filtre"><select id="fMevki" aria-label="Mevki"><option value="">Bütün mevkiler</option>${MEVKI_SIRA.map(m => `<option ${trFiltre.mevki === m ? 'selected' : ''}>${m}</option>`).join('')}</select><select id="fSira" aria-label="Sıralama"><option value="ilan" ${trFiltre.sira === 'ilan' ? 'selected' : ''}>İlan sırası</option><option value="fiyat" ${trFiltre.sira === 'fiyat' ? 'selected' : ''}>Başlangıç fiyatı</option><option value="guc" ${trFiltre.sira === 'guc' ? 'selected' : ''}>Güç</option><option value="yas" ${trFiltre.sira === 'yas' ? 'selected' : ''}>Yaş</option></select><label class="kutucuk"><input type="checkbox" id="fButce" ${trFiltre.butce ? 'checked' : ''}> Bütçeme uygun olanlar</label><span class="kucuk">${digerleri.length}/${tumu.length} oyuncu</span></div>
    <div class="kartlar">${digerleri.length ? digerleri.map(kart).join('') : '<p class="bos">Bu filtreye uyan oyuncu yok. Yeni oyuncular her gün 21:00 maçlarından sonra gelir.</p>'}</div>`;
  else if (trSekme === 'teklif') icerik = tekliflerim.length ? `<p class="kucuk">Teklif verdiğin oyuncular. Artırmalar bugünkü 21:00 maçlarından önce kapanır; geçildiysen üst limitini artırabilirsin.</p><div class="kartlar">${tekliflerim.map(kart).join('')}</div>` : '<p class="bos">Henüz kimseye teklif vermedin. Pazar sekmesinden bir oyuncuya üst limit girerek başla.</p>';
  else if (trSekme === 'satis') icerik = `${benimkiler.length ? `<div class="kartlar">${benimkiler.map(benimKart).join('')}</div>` : '<p class="bos">Şu an satışta oyuncun yok.</p>'}
    <div class="kutu" style="margin-top:18px"><div class="bas"><h3>Oyuncu sat</h3><span class="kucuk">Açık artırmaya istediğin fiyattan çıkar ya da oyuna anında değerinin %70'ine sat. Kadronda en az 18 oyuncu kalmalı.</span></div>
    <div class="scroll"><table><thead><tr><th class="l">Mvk</th><th class="l">Oyuncu</th><th>Yaş</th><th>Güç</th><th class="gz">Değer</th><th></th></tr></thead><tbody>${[...t.kadro].sort((a, b) => O.deger(b) - O.deger(a)).map(o => { const st = O.satistaMi(D, o.id); return `<tr><td class="l"><span class="etiket">${o.mevki}</span></td><td class="l">${kac(o.ad)}</td><td>${o.yas}</td><td>${O.guc(o)}</td><td class="gz">${para(O.deger(o))}</td><td><span class="dugmeler" style="justify-content:flex-end;flex-wrap:nowrap">${st ? '<span class="etiket or">Satışta</span>' : `<button class="kucukb tk" data-art="${o.id}">Artırmaya çıkar</button><button class="kucukb" data-sat="${o.id}">Oyuna sat</button>`}</span></td></tr>`; }).join('')}</tbody></table></div></div>`;
  else icerik = `${tekliflerim.length ? `<div class="kutu" style="margin-bottom:16px"><h3>Süren tekliflerin</h3><p class="kucuk">Artırmalar bugünkü 21:00 maçlarından önce kapanır. Kazanırsan oyuncu kadrona katılır ve aşağıdaki geçmişe eklenir.</p><div class="scroll"><table><thead><tr><th class="l">Oyuncu</th><th class="l">Satan</th><th>Üst limitin</th><th>Güncel fiyat</th><th class="l">Durum</th></tr></thead><tbody>${tekliflerim.map(x => { const d = O.artirmaDurumu(D, x); const ld = d.lider === D.benim; return `<tr><td class="l">${kac(x.oyuncu.ad)} <span class="kucuk">${x.oyuncu.mevki} · ${x.oyuncu.yas} · ${O.guc(x.oyuncu)}</span></td><td class="l">${x.satici != null ? kac(kulupAdi(x.satici)) : 'Serbest oyuncu'}</td><td>${para(O.benimMax(D, x))}</td><td>${para(d.fiyat)}</td><td class="l">${ld ? '<span class="etiket tk">En yüksek teklif sende</span>' : '<span class="etiket or">Geçildin</span>'}</td></tr>`; }).join('')}</tbody></table></div></div>` : ''}<div class="kutu"><h3>Senin transferlerin</h3>${transferListesi(O.transferGecmisi(D, D.benim), D.benim, 'Henüz transfer yapmadın.')}</div><div class="kutu" style="margin-top:16px"><div class="bas"><h3>Bütün liglerdeki son transferler</h3><a href="#kulupler" class="kucuk">Kulüpler →</a></div>${transferListesi(O.transferGecmisi(D).slice(0, 30), null)}</div>`;
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Transfer</h1><p>Kulüpler oyuncularını kendi belirledikleri fiyattan açık artırmaya çıkarır; sadece bunlara teklif verilebilir. Artırmalar her gün 21:00 maçlarından önce kapanır (gerçek oyunda 20:00), yenileri 21:00'den sonra gelir. Üst limitini gir, sistem senin adına adım adım artırır. Fiyatlar milyon ₺ ile girilir (0,25 = 250 bin ₺).</p></div>
    <div class="kutu" style="padding:12px 16px"><div class="satirlar"><span>Bütçe</span><span>${para(t.butce)}</span><span>Tekliflerde ayrılan</span><span>${para(rez)}</span><span>Kullanılabilir</span><span style="color:var(--tk)">${para(kul)}</span></div></div></div>
  ${altSekmeler([['pazar', 'Pazar'], ['teklif', 'Tekliflerim', gecildi || (tekliflerim.length ? '' : '')], ['satis', 'Satış listem', benimkiler.length || ''], ['gecmis', 'Transfer geçmişi']], trSekme, 'trs')}
  ${icerik}`;
  document.querySelectorAll('[data-trs]').forEach(b => b.onclick = () => { trSekme = b.dataset.trs; transferEkrani(); });
  const fm = $('#fMevki'); if (fm) { fm.onchange = e => { trFiltre.mevki = e.target.value; transferEkrani(); }; $('#fSira').onchange = e => { trFiltre.sira = e.target.value; transferEkrani(); }; $('#fButce').onchange = e => { trFiltre.butce = e.target.checked; transferEkrani(); }; }
  document.querySelectorAll('[data-tek]').forEach(b => b.onclick = async () => { const v = parseFloat(String(document.querySelector(`[data-in="${b.dataset.tek}"]`).value).replace(',', '.')); const r = await yap('teklif', { id: b.dataset.tek, max: v }, () => O.teklifVer(D, b.dataset.tek, v)); toast(r.mesaj); if (r.ok) { await kaydet(); transferEkrani(); ustCiz('transfer'); } });
  document.querySelectorAll('[data-kart]').forEach(b => b.onclick = () => { const a = D.pazar.find(x => x.id === b.dataset.kart); oyuncuKarti(a.oyuncu, null); });
  document.querySelectorAll('[data-cek]').forEach(b => b.onclick = async () => { const r = await yap('satistanCek', { id: b.dataset.cek }, () => O.satistanCek(D, b.dataset.cek)); toast(r.mesaj); if (r.ok) { await kaydet(); transferEkrani(); } });
  document.querySelectorAll('[data-art]').forEach(b => b.onclick = () => satisModal(t.kadro.find(x => x.id === +b.dataset.art)));
  document.querySelectorAll('[data-sat]').forEach(b => b.onclick = () => { const o = t.kadro.find(x => x.id === +b.dataset.sat); onay(`${o.ad} oyuna ${para(O.deger(o) * 0.7)} karşılığında satılacak.`, async () => { const r = await yap('oyuncuSat', { id: o.id }, () => O.oyuncuSat(D, o.id)); toast(r.mesaj); if (r.ok) { await kaydet(); ciz(); } }); });
}

// ---------- Antrenman ----------
function antrenmanEkrani() {
  const t = ben(); const p = D.antrenman || { odak: 'Dengeli', yogunluk: 'Normal', asistan: false, bireysel: [] };
  const ap = O.asistanPlani(D, t); const etkin = p.asistan ? { ...p, ...ap } : p;
  const eg = O.egitimCarpani(t); const rap = D.antrenmanRapor;
  const YA = { 'Dinlenme': 'Gelişim yok, kondisyon +12. Yorgun takım için.', 'Hafif': 'Gelişim ×0,7, kondisyon +4.', 'Normal': 'Gelişim ×1, kondisyon -2, çok küçük sakatlık riski.', 'Yoğun': 'Gelişim ×1,6, kondisyon -9, sakatlık riski artar.' };
  const OA = { 'Dengeli': 'Bütün özellikler', 'Hücum': 'Şut, top sürme, pas', 'Savunma': 'Savunma, fizik', 'Fizik': 'Hız, fizik', 'Pas ve oyun kurma': 'Pas, top sürme' };
  const bir = p.bireysel || [];
  const ilk = O.ilk11(t).dizilis.map(x => x.o); const ortK = Math.round(100 * ilk.reduce((a, o) => a + o.kondisyon, 0) / ilk.length);
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Antrenman</h1><p>Takım her gün 21:00 maçından sonra antrenman yapar. Planı istediğin zaman değiştirebilirsin; değiştirmezsen son plan uygulanır. 29 yaş üstü ve potansiyelinin tavanına ulaşmış oyuncular gelişmez. Kaleciler her zaman kendi çalışmasını yapar.</p></div>
    <div class="kutu" style="padding:12px 16px"><div class="satirlar"><span>Gelişim hızı</span><span style="color:var(--tk)">×${vir(eg.toFixed(2))}</span><span>Antrenman tesisi</span><span>${t.tesis.antrenman}. seviye</span><span>Antrenör</span><span>${t.ekip.antrenor.s}. seviye</span><span>İlk 11 kondisyonu</span><span>%${ortK}</span></div></div></div>
  <div class="izgara">
    <div class="kutu s12"><div class="bas"><h3>Bugünün planı</h3><label class="kutucuk"><input type="checkbox" id="aAsistan" ${p.asistan ? 'checked' : ''}> Asistan menajer planlasın (seviye ${t.ekip.asistan.s})</label></div>
      ${p.asistan ? `<p class="uyari" style="margin-bottom:12px"><span>Asistanının bugünkü önerisi: <b>${kac(ap.odak)} · ${kac(ap.yogunluk)}</b>. Kondisyona ve takımın zayıf yönüne bakarak karar veriyor.</span></p>` : ''}
      <div class="kucuk" style="margin-bottom:6px">Odak</div><div class="secim">${Object.keys(O.ODAK).map(k => `<button data-od="${k}" class="${etkin.odak === k ? 'secili' : ''}" ${p.asistan ? 'disabled' : ''}><b>${k}</b><small>${OA[k]}</small></button>`).join('')}</div>
      <div class="kucuk" style="margin:14px 0 6px">Yoğunluk</div><div class="secim">${Object.keys(O.YOGUNLUK).map(k => `<button data-yo="${k}" class="${etkin.yogunluk === k ? 'secili' : ''}" ${p.asistan ? 'disabled' : ''}><b>${k}</b><small>${YA[k]}</small></button>`).join('')}</div></div>
    <div class="kutu s6"><h3>Bireysel çalışma</h3><p class="kucuk">En fazla 3 oyuncuya özel çalışma ver. Seçtiğin özellikte gelişme şansı 3 kat olur (yoğunluk yine geçerli).</p>
      ${[0, 1, 2].map(i => { const b = bir[i] || {}; const o = t.kadro.find(x => x.id === b.id); return `<div class="dugmeler" style="margin-top:8px"><select data-bo="${i}" aria-label="Oyuncu ${i + 1}"><option value="">Oyuncu seç</option>${t.kadro.filter(x => x.yas <= 29).sort((a, c) => c.pot - a.pot).map(x => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${kac(x.ad)} (${x.mevki}, ${x.yas}, ${O.guc(x)})</option>`).join('')}</select><select data-bz="${i}" aria-label="Özellik ${i + 1}">${(o && o.mevki === 'KL' ? ['ref', 'yer', 'pas', 'fiz'] : ['hiz', 'sut', 'pas', 'top', 'sav', 'fiz']).map(k => `<option value="${k}" ${b.oz === k ? 'selected' : ''}>${O.OZ_AD[k]}${o ? ' (' + o.oz[k] + ')' : ''}</option>`).join('')}</select></div>`; }).join('')}
      <div class="dugmeler" style="margin-top:12px"><button class="tk" id="birKaydet">Bireysel çalışmayı kaydet</button></div></div>
    <div class="kutu s6"><h3>Son antrenman raporu</h3>${rap ? `<p class="kucuk">${rap.sezon}. sezon · ${zaman(rap.gun)} · ${kac(rap.odak)} · ${kac(rap.yogunluk)}${rap.asistan ? ' · asistan planladı' : ''}</p>${rap.kazanc.length ? `<ul class="liste">${rap.kazanc.map(x => `<li>${kac(x)}</li>`).join('')}</ul>` : '<p class="bos">Bu antrenmanda gözle görülür bir gelişme olmadı.</p>'}${rap.sakatlar.length ? `<p style="color:var(--kir-yazi)">Antrenmanda sakatlanan: ${kac(rap.sakatlar.join(', '))}</p>` : ''}` : '<p class="bos">İlk antrenman bugünkü 21:00 maçından sonra yapılacak.</p>'}</div>
  </div>`;
  const kaydetPlan = async (x, mesaj) => { const r = await yap('antrenman', { plan: { ...(D.antrenman || {}), ...x } }, () => O.antrenmanAyarla(D, x)); await kaydet(); toast(mesaj || r.mesaj); antrenmanEkrani(); };
  $('#aAsistan').onchange = e => kaydetPlan({ asistan: e.target.checked }, e.target.checked ? 'Antrenmanı artık asistanın planlayacak.' : 'Antrenmanı sen planlıyorsun.');
  document.querySelectorAll('[data-od]').forEach(b => b.onclick = () => kaydetPlan({ odak: b.dataset.od }));
  document.querySelectorAll('[data-yo]').forEach(b => b.onclick = () => kaydetPlan({ yogunluk: b.dataset.yo }));
  document.querySelectorAll('[data-bo]').forEach(s => s.onchange = () => { const i = +s.dataset.bo; const o = t.kadro.find(x => x.id === +s.value); const z = document.querySelector(`[data-bz="${i}"]`); z.innerHTML = (o && o.mevki === 'KL' ? ['ref', 'yer', 'pas', 'fiz'] : ['hiz', 'sut', 'pas', 'top', 'sav', 'fiz']).map(k => `<option value="${k}">${O.OZ_AD[k]}${o ? ' (' + o.oz[k] + ')' : ''}</option>`).join(''); });
  $('#birKaydet').onclick = () => { const b = [0, 1, 2].map(i => ({ id: +document.querySelector(`[data-bo="${i}"]`).value, oz: document.querySelector(`[data-bz="${i}"]`).value })).filter(x => x.id); const ids = b.map(x => x.id); if (new Set(ids).size !== ids.length) return toast('Aynı oyuncuyu iki kez seçemezsin.'); kaydetPlan({ bireysel: b }, 'Bireysel çalışma kaydedildi.'); };
}

// ---------- Kulüpler ve takım sayfası ----------
function takimAc(id) { if (id === D.benim) { location.hash = 'kulup'; return; } secTakim = id; if (location.hash === '#takim') ciz(); else location.hash = 'takim'; }
let kulupArama = '';
function kuluplerEkrani() {
  { const gi0 = secGrup == null ? ben().grup : secGrup; if (D.online && D.gruplar[gi0].taslak) { $('#ekran').innerHTML = '<div class="kutu" style="text-align:center"><div class="donen"></div></div>'; grupGetir(gi0).then(ok => { if (ok && location.hash === '#kulupler') kuluplerEkrani(); }); return; } }
  const gi = secGrup == null ? ben().grup : secGrup; const gt = O.gorunurTablo(D, gi);
  const sec = grupSecici(gi, yeni => { secGrup = yeni; kuluplerEkrani(); });
  const kart = (id, alt) => { const k = D.lig[id]; return `<button data-tk="${id}"${id === D.benim ? ' style="border-color:var(--tk)"' : ''}>${roz(id, 'o')}<span><b>${kac(k.ad)}</b> ${botEt(id)}<small>${alt}</small></span></button>`; };
  const ara = kulupArama.trim().toLocaleLowerCase('tr');
  const bulunan = ara.length >= 2 ? D.lig.filter(k => k.ad.toLocaleLowerCase('tr').includes(ara)).slice(0, 24) : null;
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Kulüpler</h1><p>558 kulübün kadrolarına ve transfer geçmişine bakabilirsin. Başka kulübün oyuncusuna doğrudan teklif verilemez; sadece açık artırmaya çıkarılanlara teklif verilir.</p></div></div>
  <div class="bas"><input id="kAra" type="search" placeholder="Kulüp ara…" value="${kac(kulupArama)}" aria-label="Kulüp ara" style="min-width:min(320px,100%)">${sec.html}</div>
  ${bulunan ? `<h3 style="margin-top:12px">Arama sonuçları (${bulunan.length})</h3><div class="kulupler" style="max-width:none">${bulunan.map(k => kart(k.id, kac(grupAdi(k.grup)))).join('') || '<p class="bos">Bulunamadı.</p>'}</div>` : ''}
  <h3 style="margin-top:16px">${kac(grupAdi(gi))}</h3>
  <div class="kulupler" style="max-width:none">${gt.tablo.map((r, i) => { const k = D.lig[r.id]; const tr = O.transferGecmisi(D, r.id).filter(x => x.sezon === D.sezonNo).length; return kart(r.id, `${i + 1}. sırada · güç ${gucu(k)}${k.kadro ? ' · ' + k.kadro.length + ' oyuncu' : ''} · bu sezon ${tr} transfer`); }).join('')}</div>
  <div class="kutu" style="margin-top:18px"><h3>Bütün liglerdeki son transferler</h3>${transferListesi(O.transferGecmisi(D).slice(0, 40), null)}</div>`;
  sec.bagla();
  const ka = $('#kAra'); ka.oninput = e => { kulupArama = e.target.value; const pos = e.target.selectionStart; kuluplerEkrani(); const n = $('#kAra'); n.focus(); n.setSelectionRange(pos, pos); };
  document.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => takimAc(+b.dataset.tk));
}
function takimEkrani() { if (secTakim == null || secTakim === D.benim) { location.hash = 'kulupler'; return; } const id = secTakim; if (D.online && (!D.lig[id].kadro || D.lig[id].taslak)) { $('#ekran').innerHTML = '<div class="kutu" style="text-align:center"><div class="donen"></div></div>'; Promise.all([kulupGetir(id), grupGetir(D.lig[id].grup)]).then(([a]) => { if (a && location.hash === '#takim' && secTakim === id) spoilerKapisi(takimCiz); }); return; } spoilerKapisi(takimCiz); }
function takimCiz() {
  const id = secTakim, t = D.lig[id]; const ilk = new Set(O.ilk11(t).dizilis.map(x => x.o.id));
  const kadro = [...t.kadro].sort((a, b) => (MEVKI_SIRA.indexOf(a.mevki) - MEVKI_SIRA.indexOf(b.mevki)) || O.guc(b) - O.guc(a));
  const sira = O.gorunurTablo(D, t.grup).tablo.findIndex(x => x.id === id) + 1;
  const kupa = O.kupaYolu(D, id).filter(x => x.oynandi && !(O.kupaMac(D, x.t) && !kupaIzlendi(x.t)));
  $('#ekran').innerHTML = `<div class="dugmeler" style="margin-bottom:12px"><a class="btn" href="#kulupler">‹ Kulüpler</a></div>
  <div class="bas"><div class="sira">${roz(id, 'b')}<div><h1>${kac(t.ad)} ${botEt(id)}</h1><p>${t.insan ? '' : 'Yapay zekâ yönetiyor · '}${kac(grupAdi(t.grup))} · ${sira}. sırada · ${kac(t.taktik.dizilis)} · ${kac(t.taktik.anlayis)} · takım gücü ${O.takimGucu(O.ilk11(t).dizilis)} · ${t.kadro.length} oyuncu</p></div></div><button id="rakipA">Rakip analizi</button></div>
  <div class="izgara"><div class="kutu s12"><h3>Kadro</h3><div class="scroll"><table><thead><tr><th class="l">Mvk</th><th class="l">Oyuncu</th><th>Yaş</th><th>Güç</th><th class="gz">Maç</th><th>G</th><th class="gz">A</th><th class="gz">Değer</th></tr></thead><tbody>
  ${kadro.map(o => `<tr class="tik" data-o="${o.id}"><td class="l"><span class="etiket ${ilk.has(o.id) ? 'tk' : ''}">${o.mevki}</span></td><td class="l"><span class="t" style="flex-wrap:wrap">${kac(o.ad)} ${durumEt(o)}</span></td><td>${o.yas}</td><td><b>${O.guc(o)}</b></td><td class="gz">${o.sezon.mac}</td><td>${o.sezon.gol}</td><td class="gz">${o.sezon.asist}</td><td class="gz">${para(O.deger(o))}</td></tr>`).join('')}
  </tbody></table></div><p class="kucuk">Turkuaz: ilk 11. Turuncu "Satışta" etiketli oyunculara transfer pazarından teklif verebilirsin.</p></div>
  <div class="kutu s8"><h3>Transfer geçmişi</h3>${transferListesi(O.transferGecmisi(D, id), id, 'Bu kulüp henüz transfer yapmadı.')}</div>
  <div class="kutu s4"><h3>Yıldızlar Kupası</h3>${kupa.length ? kupa.map(x => `<div class="sat"><span>${kac(x.ad)}</span><span class="kucuk">${kac(D.lig[x.ev === id ? x.dep : x.ev].ad)}</span><span class="etiket ${x.kazanan === id ? 'tk' : 'kir'}">${skorYaz(x)}</span></div>`).join('') : '<p class="bos">Bu sezon henüz kupa maçı yok.</p>'}</div></div>`;
  $('#rakipA').onclick = () => rakipAnaliziModal(id);
  document.querySelectorAll('[data-o]').forEach(r => r.onclick = () => oyuncuKarti(t.kadro.find(o => o.id === +r.dataset.o), id));
}

// ---------- Fikstür, kupa ve maç ----------
let fkHafta = null;
function fiksturEkrani() {
  if (fkHafta == null || fkHafta > 33) fkHafta = Math.min(Math.max(D.hafta - 1, 0), 33);
  const h = fkHafta; const oynandi = !!D.sonuclar[h];
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Fikstür</h1><p>${kac(grupAdi(ben().grup))} · Lig maçları her gün 12:00 ve 21:00'de oynanır. Sonuçlar sen izleyene kadar gizli kalır.</p></div>
    <div class="dugmeler"><button id="onceki" ${h <= 0 ? 'disabled' : ''} aria-label="Önceki hafta">‹</button><select id="hSec">${D.fikstur.map((_, i) => `<option value="${i}" ${i === h ? 'selected' : ''}>${i + 1}. hafta · ${haftaZaman(i)}${i === D.hafta && !D.sezonBitti ? ' (sıradaki)' : ''}</option>`).join('')}</select><button id="sonraki" ${h >= 33 ? 'disabled' : ''} aria-label="Sonraki hafta">›</button></div></div>
  <div class="kutu"><div class="bas"><h3>${h + 1}. hafta</h3><span class="kucuk">${haftaZaman(h)}</span></div><ul class="liste">${D.fikstur[h].map(([e, d], k) => { const benimMi = e === D.benim || d === D.benim; const m = oynandi && D.sonuclar[h][k]; const izl = oynandi && (izlendi(h, k) || izlendi(h, D.fikstur[h].findIndex(x => x.includes(D.benim))));
    return `<li style="display:grid;grid-template-columns:minmax(0,1fr) 92px minmax(0,1fr);align-items:center;${benimMi ? 'background:color-mix(in srgb,var(--tk) 9%,transparent);border-radius:10px;padding-inline:8px' : ''}"><span class="t" style="justify-content:flex-end;text-align:right">${kac(D.lig[e].ad)}${roz(e)}</span>${oynandi ? `<button class="${izl ? '' : 'ana'} kucukb" data-m="${k}" style="font:800 17px var(--fb)">${izl ? m.skor.join(' - ') : '?'}</button>` : `<span class="kucuk" style="text-align:center">${h % 2 ? '21:00' : '12:00'}</span>`}<span class="t">${roz(d)}${kac(D.lig[d].ad)}</span></li>`; }).join('')}</ul></div>`;
  $('#hSec').onchange = e => { fkHafta = +e.target.value; fiksturEkrani(); };
  $('#onceki').onclick = () => { fkHafta--; fiksturEkrani(); }; $('#sonraki').onclick = () => { fkHafta++; fiksturEkrani(); };
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => macAc(h, +b.dataset.m));
}
function kupaEkrani() {
  const k = D.kupa; const yol = O.kupaYolu(D, D.benim);
  const benimTurIzlenmedi = t => { const m = O.kupaMac(D, t); return m && !kupaIzlendi(t); };
  const sonOynanan = k.turlar.map((x, i) => i).filter(i => k.turlar[i].oynandi).pop();
  const surpriz = sonOynanan != null && !benimTurIzlenmedi(sonOynanan) ? k.turlar[sonOynanan].maclar.filter(m => { const kz = D.lig[m.kazanan], kb = D.lig[m.kazanan === m.ev ? m.dep : m.ev]; return kz.seviye - kb.seviye >= 2; }).slice(0, 8) : [];
  const turListe = (t, x) => { const gizli = benimTurIzlenmedi(t); return x.maclar.map(m => `<li style="display:grid;grid-template-columns:minmax(0,1fr) 110px minmax(0,1fr);align-items:center;${m.ev === D.benim || m.dep === D.benim ? 'background:color-mix(in srgb,var(--tk) 9%,transparent);border-radius:10px;padding-inline:8px' : ''}"><span class="t" style="justify-content:flex-end;text-align:right">${kac(D.lig[m.ev].ad)} <span class="etiket">${O.SEVIYE[D.lig[m.ev].seviye]}</span>${roz(m.ev)}</span><span style="text-align:center;font:800 16px var(--fb)">${x.oynandi ? (gizli ? '?' : skorYaz(m)) : '16:00'}</span><span class="t">${roz(m.dep)}<span class="etiket">${O.SEVIYE[D.lig[m.dep].seviye]}</span> ${kac(D.lig[m.dep].ad)}</span></li>`).join(''); };
  const buyuk = k.turlar.map((x, t) => ({ x, t })).filter(({ x, t }) => t >= 6 && x.maclar.length);
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Yıldızlar Kupası</h1><p>Bütün liglerden 558 kulübün katıldığı tek maçlık eleme kupası. Alt lig takımı ev sahibi olur, berabere biten maç penaltılarla biter. Kupa maçları kupa günlerinde 16:00'da oynanır.</p></div><div class="kutu" style="padding:12px 16px"><div class="satirlar"><span>Kalan kulüp</span><span>${k.kalan.length}</span><span>Senin durumun</span><span>${k.sampiyon === D.benim ? '<span class="etiket tk">ŞAMPİYON</span>' : O.kupaElendi(D) && !yol.some(x => x.oynandi && benimTurIzlenmedi(x.t)) ? '<span class="etiket kir">Elendin</span>' : '<span class="etiket tk">Kupada</span>'}</span></div></div></div>
  <div class="izgara">
    <div class="kutu s6"><h3>Senin kupa yolun</h3>${yol.length ? `<ul class="liste">${yol.map(x => { const izl = kupaIzlendi(x.t); return `<li><span style="flex:1"><b>${kac(x.ad)}</b> <span class="kucuk">${zaman(x.gun, '16:00')}</span><br><span class="t">${roz(x.ev)}${kac(D.lig[x.ev].ad)} - ${kac(D.lig[x.dep].ad)}${roz(x.dep)}</span></span>${x.oynandi ? `<button class="kucukb ${izl ? '' : 'ana'}" data-kt="${x.t}">${izl ? skorYaz(x) : 'İzle'}</button>` : '<span class="etiket">Oynanacak</span>'}</li>`; }).join('')}</ul>` : '<p class="bos">Ön elemede maçın yok, 1. turdan başlayacaksın.</p>'}</div>
    <div class="kutu s6"><h3>Turlar</h3><ul class="liste">${k.turlar.map((x, t) => `<li><span style="flex:1"><b>${kac(x.ad)}</b> <span class="kucuk">${zaman(x.gun, '16:00')} · ${x.maclar.length || '?'} maç</span></span>${x.oynandi ? '<span class="etiket tk">Oynandı</span>' : x.maclar.length ? '<span class="etiket or">Kura çekildi</span>' : '<span class="etiket">Bekliyor</span>'}</li>`).join('')}</ul></div>
    ${surpriz.length ? `<div class="kutu s12"><h3>Dev avcıları · ${kac(k.turlar[sonOynanan].ad)}</h3><p class="kucuk">En az iki lig aşağıdan gelip büyük bir takımı eleyenler.</p><ul class="liste">${turListe(sonOynanan, { ...k.turlar[sonOynanan], maclar: surpriz })}</ul></div>` : ''}
    ${buyuk.map(({ x, t }) => `<div class="kutu s12"><div class="bas"><h3>${kac(x.ad)}</h3><span class="kucuk">${zaman(x.gun, '16:00')}</span></div><ul class="liste">${turListe(t, x)}</ul></div>`).join('')}
    ${D.sampiyonlar.length ? `<div class="kutu s12"><h3>Geçmiş şampiyonlar</h3>${D.sampiyonlar.map(s => `<div class="sat"><span>${s.sezon}. sezon</span><span class="t">${roz(s.kupa)}${kac(D.lig[s.kupa].ad)}</span><span></span></div>`).join('')}</div>` : ''}
  </div>`;
  document.querySelectorAll('[data-kt]').forEach(b => b.onclick = () => kupaAc(+b.dataset.kt));
}
function macEkrani() {
  if (!secMac) { location.hash = 'fikstur'; return; }
  let m, anahtar, baslik, geri;
  if (secMac.tip === 'kupa') { m = O.kupaMac(D, secMac.t); anahtar = O.kupaAnahtari(D, secMac.t); baslik = `Yıldızlar Kupası · ${O.KUPA_TURLARI[secMac.t]} · ${zaman(D.kupa.turlar[secMac.t].gun, '16:00')}`; geri = '<a class="btn" href="#kupa">‹ Kupa</a>'; }
  else { const r = D.sonuclar[secMac.h]; m = r && r[secMac.k]; anahtar = O.macAnahtari(D, secMac.h, secMac.k); baslik = `${grupAdi(ben().grup)} · ${D.sezonNo}. sezon · ${secMac.h + 1}. hafta · ${haftaZaman(secMac.h)}`; geri = '<a class="btn" href="#fikstur">‹ Fikstür</a>'; fkHafta = secMac.h; }
  if (!m) { location.hash = secMac.tip === 'kupa' ? 'kupa' : 'fikstur'; return; }
  $('#ekran').innerHTML = `<div class="dugmeler" style="margin-bottom:12px">${geri}<a class="btn" href="#ana">Ana sayfa</a></div><div id="macKok"><div class="kutu" style="text-align:center"><div class="donen"></div></div></div>`;
  const oynat = mm => macOynatici($('#macKok'), mm, { baslik, izlenmis: !!D.izlenen[anahtar], bitti: () => { if (!D.izlenen[anahtar]) { D.izlenen[anahtar] = true; spoilerAc = false; if (D.online) Depo.online.islem({ islem: 'izle', anahtar }); else kaydet(); } } });
  if (D.online && !m.olaylar) { const sm = secMac; Depo.online.islem(sm.tip === 'kupa' ? { islem: 'mac', kupa: sm.t } : { islem: 'mac', h: sm.h, k: sm.k }).then(r => { if (secMac !== sm || location.hash !== '#mac') return; if (r.ok) oynat(r.mac); else { toast(r.mesaj); location.hash = sm.tip === 'kupa' ? 'kupa' : 'fikstur'; } }); }
  else oynat(m);
}

// ---------- Puan durumu ve istatistik ----------
function tabloEkrani() {
  { const gi0 = secGrup == null ? ben().grup : secGrup; if (D.online && D.gruplar[gi0].taslak) { $('#ekran').innerHTML = '<div class="kutu" style="text-align:center"><div class="donen"></div></div>'; grupGetir(gi0).then(ok => { if (ok && location.hash === '#tablo') tabloEkrani(); }); return; } }
  const gi = secGrup == null ? ben().grup : secGrup; const g = D.gruplar[gi]; const gt = O.gorunurTablo(D, gi);
  const sec = grupSecici(gi, yeni => { secGrup = yeni; tabloEkrani(); });
  const t = ben(); const benimG = D.gruplar[t.grup];
  const bolgeSinif = i => { const b = O.bolge(g.seviye, i + 1); return b === 'yuksel' || b === 'sampiyon' ? 'yuk' : b === 'dus' ? 'dus' : ''; };
  $('#ekran').innerHTML = `<div class="bas"><div><h1>Puan durumu</h1><p>${kac(O.grupAdi(g))} · ${D.sezonNo}. sezon · ${g.seviye === 0 ? 'Şampiyon A Ligi şampiyonu olur, son 4 B Ligi\'ne düşer.' : g.seviye === 4 ? 'İlk 2 D Ligi\'ne yükselir.' : `İlk 2 ${O.SEVIYE[g.seviye - 1]} Ligi'ne yükselir, son 4 ${O.SEVIYE[g.seviye + 1]} Ligi'ne düşer.`}</p></div>${sec.html}</div>
  ${gt.gizli ? `<div class="uyari"><span>Tablo ${gt.hafta ? gt.hafta + '. haftadan sonraki' : 'sezon başındaki'} halinde. Güncel tabloyu görmek için ${gt.hafta + 1}. haftadaki maçını izle.</span><button class="ana kucukb" id="izleGit">Maçımı izle</button></div>` : ''}
  <div class="izgara"><div class="kutu s8"><div class="scroll"><table><thead><tr><th>#</th><th class="l">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th class="gz">A</th><th class="gz">Y</th><th>AV</th><th>P</th><th class="gz">Form</th></tr></thead><tbody>
  ${gt.tablo.map((r, i) => `<tr class="${r.id === D.benim ? 'ben' : ''} ${bolgeSinif(i)} tik" data-t="${r.id}"><td>${i + 1}</td><td class="l"><span class="t">${roz(r.id)}${kac(D.lig[r.id].ad)} ${botEt(r.id)}</span></td><td>${r.o}</td><td>${r.g}</td><td>${r.b}</td><td>${r.m}</td><td class="gz">${r.ag}</td><td class="gz">${r.yg}</td><td>${r.ag - r.yg > 0 ? '+' : ''}${r.ag - r.yg}</td><td><b>${r.p}</b></td><td class="gz">${r.form.map(f => `<span class="f ${f}">${f}</span>`).join('')}</td></tr>`).join('')}
  </tbody></table></div><p class="kucuk">${g.seviye > 0 ? '<span class="lejant yuk"></span> Yükselme ' : '<span class="lejant yuk"></span> Şampiyon '}${g.seviye < 4 ? '<span class="lejant dus"></span> Düşme' : ''} · <span class="etiket bot">BOT</span> yapay zekâ yönetiyor; üyeler katıldıkça E Ligi'ndeki bot kulüpleri devralır. · Bir takıma dokun, kadrosunu gör.</p></div>
  <div class="kutu s4"><h3>Lig piramidi</h3><div class="piramit">${O.SEVIYE.map((s, L) => `<div style="width:${40 + L * 15}%" class="${L === benimG.seviye ? 'ben' : ''}" data-sv2="${L}"><b>${s} Ligi</b><span>${O.GRUP_SAYI[L]} grup${L === benimG.seviye ? ' · sen buradasın' : ''}</span></div>`).join('')}</div><p class="kucuk">Her sezon her grubun ilk 2'si yükselir, son 4'ü düşer. 558 kulüp, 31 grup. Yeni gelen menajerler E Ligi'nden başlar.</p></div></div>`;
  sec.bagla();
  const ig = $('#izleGit'); if (ig) ig.onclick = () => macAc(gt.hafta, D.fikstur[gt.hafta].findIndex(x => x.includes(D.benim)));
  document.querySelectorAll('[data-t]').forEach(r => r.onclick = () => takimAc(+r.dataset.t));
  document.querySelectorAll('[data-sv2]').forEach(b => { b.style.cursor = 'pointer'; b.onclick = () => { const L = +b.dataset.sv2; secGrup = L === benimG.seviye ? benimG.id : D.gruplar.find(x => x.seviye === L).id; tabloEkrani(); }; });
}
function istatistikEkrani() { spoilerKapisi(istatistikCiz); }
function istatistikCiz() {
  const k = O.krallar(D); const t = ben();
  const liste = (arr, alan, ek) => arr.length ? arr.slice(0, 10).map((x, i) => `<div class="sat tik" data-ks="${x.takim}:${x.id}" role="button" tabindex="0" title="Oyuncu kartını aç"><span><span class="kucuk">${i + 1}.</span> ${roz(x.takim)} <span style="margin-left:4px;display:inline-flex;flex-direction:column;line-height:1.2"><b>${kac(x.ad)}</b><span class="kucuk">${kac(D.lig[x.takim].ad)}</span></span></span><span class="kucuk">${ek(x)}</span><span class="puan" style="font-size:19px">${vir(x[alan])}</span></div>`).join('') : '<p class="bos">Henüz maç oynanmadı.</p>';
  const iki = t.kadro.filter(o => o.sezon.mac >= 3 && o.mevki !== 'KL').map(o => ({ o, f: O.ikiYuzFarki(D, o) })).sort((a, b) => b.f - a.f);
  $('#ekran').innerHTML = `<div class="bas"><div><h1>İstatistik</h1><p>${kac(grupAdi(t.grup))}'nun en iyileri ve kendi oyuncularının "iki yüzü". Kupa maçları lig istatistiğine sayılmaz.</p></div></div>
  <div class="izgara"><div class="kutu s4"><h3>Gol krallığı</h3>${liste(k.gol, 'gol', x => 'xG ' + vir(x.xg))}</div><div class="kutu s4"><h3>Asist krallığı</h3>${liste(k.asist, 'asist', x => x.gol + ' gol')}</div><div class="kutu s4"><h3>En yüksek maç puanı</h3>${liste(k.puan, 'ort', x => x.mac + ' maç')}</div>
  <div class="kutu s12"><div class="bas"><h3>Kadronun iki yüzü</h3><span class="kucuk">Güce göre beklenen maç puanı ile gerçek ortalama arasındaki fark</span></div>
  ${iki.length ? `<div class="scroll"><table><thead><tr><th class="l">Oyuncu</th><th>Güç</th><th>Maç</th><th>Ort. puan</th><th>Fark</th><th class="l gz">Yorum</th></tr></thead><tbody>${iki.map(({ o, f }) => `<tr class="tik" data-o="${o.id}"><td class="l"><span class="t">${kac(o.ad)} <span class="etiket">${o.mevki}</span></span></td><td>${O.guc(o)}</td><td>${o.sezon.mac}</td><td>${vir((o.sezon.puanTop / o.sezon.mac).toFixed(2))}</td><td style="color:${f >= 0.25 ? 'var(--tk)' : f <= -0.25 ? 'var(--kir)' : 'inherit'}">${f > 0 ? '+' : ''}${vir(f)}</td><td class="l gz">${f >= 0.25 ? 'Kâğıttan iyi' : f <= -0.25 ? 'Kâğıtta kalıyor' : 'Beklendiği gibi'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="bos">En az 3 maç oynayan oyuncular burada görünür.</p>'}</div></div>`;
  document.querySelectorAll('[data-o]').forEach(r => r.onclick = () => oyuncuKarti(t.kadro.find(o => o.id === +r.dataset.o), D.benim));
  document.querySelectorAll('[data-ks]').forEach(r => { const ac = () => { const [tk, oid] = r.dataset.ks.split(':').map(Number); const o = (D.lig[tk].kadro || []).find(x => x.id === oid); if (o) oyuncuKarti(o, tk); else takimAc(tk); }; r.onclick = ac; r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ac(); } }; });
}

// ---------- Kulüp ----------
let kSekme = 'genel';
function kulupEkrani() {
  const t = ben(); const maas = t.kadro.reduce((x, o) => x + o.maas, 0);
  const ekipMaas = O.ROL_ANAHTAR.reduce((a, k) => a + t.ekip[k].maas, 0);
  const bakim = O.TESIS_ANAHTAR.reduce((a, k) => a + O.tesisBakim(t.tesis[k], t.seviye), 0) * 34;
  let icerik = '';
  if (kSekme === 'genel') {
    const ef = O.efsaneler(D);
    icerik = `<div class="izgara">
    <div class="kutu s4"><h3>Finans</h3><div class="satirlar"><span>Bütçe</span><span style="color:var(--tk)">${para(t.butce)}</span><span>Oyuncu maaşları</span><span>${para(maas)}/sezon</span><span>Teknik ekip maaşları</span><span>${para(ekipMaas)}/sezon</span><span>Tesis bakımı</span><span>${para(bakim)}/sezon</span><span>Kadro değeri</span><span>${para(t.kadro.reduce((x, o) => x + O.deger(o), 0))}</span></div><p class="kucuk" style="margin-top:10px">Gelir: bilet, yiyecek-içecek, mağaza, yayın, galibiyet ve kupa primleri, sezon sonu ödülü. Üst liglerde bütün gelirler büyür.</p></div>
    <div class="kutu s8"><h3>Son hareketler</h3>${D.finans.length ? `<div class="scroll" style="max-height:300px;overflow:auto"><table><tbody>${D.finans.slice(0, 50).map(f => `<tr><td class="l kucuk">${f.sezon}. sezon · ${zaman(f.gun || 0)}</td><td class="l">${kac(f.aciklama)}</td><td style="color:${f.tutar >= 0 ? 'var(--tk)' : 'var(--kir)'}">${f.tutar >= 0 ? '+' : ''}${para(f.tutar)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="bos">Henüz hareket yok.</p>'}</div>
    <div class="kutu s6"><h3>Kulüp efsaneleri</h3>${ef.length ? ef.map((e, i) => `<div class="sat"><span><span class="kucuk">${i + 1}.</span> <b>${kac(e.ad)}</b> <span class="kucuk">${e.mevki}${e.aktif ? '' : ' · emekli'}</span></span><span class="kucuk">${e.gol} gol · ${e.asist} asist</span><span class="puan" style="font-size:18px">${e.mac}</span></div>`).join('') : '<p class="bos">Oyuncular bu kulüpte maça çıktıkça efsaneler listesi oluşur.</p>'}</div>
    <div class="kutu s6"><h3>Sezon geçmişi</h3>${(D.gecmis || []).length ? D.gecmis.map(s => `<div class="sat"><span>${s.sezon}. sezon<br><span class="kucuk">${kac(s.grup)} · ${s.benimSira}.${s.durum === 'yuksel' ? ' · yükseldi' : s.durum === 'dus' ? ' · düştü' : ''}</span></span><span class="kucuk">A Ligi: ${kac(D.lig[s.a].ad)}<br>Kupa: ${kac(D.lig[s.kupa].ad)}</span><span class="etiket ${s.durum === 'yuksel' || s.durum === 'sampiyon' ? 'tk' : s.durum === 'dus' ? 'kir' : ''}">${s.durum === 'yuksel' ? '▲' : s.durum === 'dus' ? '▼' : s.durum === 'sampiyon' ? '★' : '•'}</span></div>`).join('') : '<p class="bos">İlk sezon henüz bitmedi.</p>'}
      <div style="margin-top:18px;border-top:1px solid var(--cizgi);padding-top:14px" class="dugmeler"><button id="rehberTekrar">Rehberi tekrar göster</button>${D.online ? '<button id="cikisYap">Çıkış yap</button><a class="btn" href="mailto:' + (window.F2Y_AYAR || {}).geriBildirim + '?subject=F2Y%20Menajer%20hesap%20silme%20talebi&body=Takma%20ad%C4%B1m%3A%20' + encodeURIComponent(takmaAd) + '%0AHesab%C4%B1m%C4%B1n%20ve%20verilerimin%20silinmesini%20istiyorum.">Hesabımı sil</a>' : '<button id="sifirla">Yeni oyun başlat</button>'}</div><div>${D.online ? `<p class="kucuk">Takma adın: <b>${kac(takmaAd)}</b>. Hesap silme talebin e-postayla iletilir ve KVKK gereği en geç 30 gün içinde sonuçlandırılır.</p>` : '<p class="kucuk">Bu tarayıcıdaki kaydı siler ve kulüp kurma ekranına döner.</p>'}</div></div></div>`;
  } else if (kSekme === 'tesis') {
    const ins = t.insaat; const kalan = ins ? ins.bitis - O.absGun(D) : 0;
    icerik = `<p>Her tesis 20. seviyeye kadar geliştirilebilir. Seviye arttıkça fiyat ve inşaat süresi büyür, her seviye bakım gideri de getirir. Aynı anda tek inşaat yapılabilir. Ne işe yaradığına bakarak yatırım yap.</p>
    ${ins ? `<div class="uyari"><span><b>İnşaat sürüyor:</b> ${kac(O.TESIS[ins.tesis].ad)} ${t.tesis[ins.tesis] + 1}. seviye · ${kalan <= 1 ? 'bugün 21:00 maçından sonra' : kalan + ' gün sonra'} bitecek.</span></div>` : ''}
    <div class="kartlar" style="margin-top:12px">${O.TESIS_ANAHTAR.map(k => { const L = t.tesis[k]; const c = O.tesisMaliyet(L); const son = L >= 20; return `<div class="okart tesis"><div class="ust2"><div><b>${kac(O.TESIS[k].ad)}</b><div class="kucuk">${kac(O.TESIS[k].acik)}</div></div><div class="gucb">${L}<small>/20</small></div></div>
      <div class="seviye"><i style="width:${L * 5}%"></i></div>
      <div class="satirlar"><span>Şu an</span><span>${kac(O.tesisEtki(t, k, L))}</span>${son ? '' : `<span>${L + 1}. seviyede</span><span style="color:var(--tk)">${kac(O.tesisEtki(t, k, L + 1))}</span><span>Maliyet</span><span style="color:var(--or-yazi)">${para(c)}</span><span>Süre</span><span>${O.tesisSure(L)} gün</span><span>Bakım</span><span>${para(O.tesisBakim(L, t.seviye) * 34)} → ${para(O.tesisBakim(L + 1, t.seviye) * 34)}/sezon</span>`}</div>
      ${son ? '<span class="etiket tk">En üst seviye</span>' : `<button class="${ins ? '' : 'ana'} kucukb" data-ty="${k}" ${ins || t.butce < c ? 'disabled' : ''}>${ins && ins.tesis === k ? 'İnşaat sürüyor' : t.butce < c ? 'Bütçe yetmiyor' : 'Yükselt'}</button>`}</div>`; }).join('')}</div>`;
  } else if (kSekme === 'sponsor') {
    const sp = D.sponsor; const tk = D.sponsorTeklif || [];
    const kart = (x, i) => `<div class="okart ${sp && sp.ad === x.ad ? 'lider' : ''}"><div class="ust2"><div><div class="kucuk">${{ sabit: 'Garantili', galibiyet: 'Galibiyet primli', hedef: 'Hedef bonuslu' }[x.tip]}</div><b>${kac(x.ad)}</b></div></div><p class="kucuk">${kac(x.acik)}</p>
      <div class="satirlar"><span>Sabit ödeme</span><span>${para(x.sabit)}/sezon</span>${x.prim ? `<span>Galibiyet primi</span><span style="color:var(--tk)">+${para(x.prim)} / galibiyet</span>` : ''}${x.bonus ? `<span>Hedef</span><span>${kac(x.hedefMetin)}</span><span>Hedef bonusu</span><span style="color:var(--tk)">+${para(x.bonus)}</span>` : ''}</div>
      ${sp ? (sp.ad === x.ad ? '<span class="etiket tk">Anlaşma imzalandı</span>' : '') : `<button class="ana kucukb" data-sp="${i}">Bu anlaşmayı imzala</button>`}</div>`;
    icerik = `<p>Her sezon başında 3 sponsor teklifi gelir, birini seçersin. Garantili anlaşma risksizdir; primli ve bonuslu anlaşmalar başarılı olursan daha çok kazandırır. ${sp ? '' : '<b>3. güne kadar seçmezsen yönetim garantili anlaşmayı imzalar.</b>'} Firmalar kurgusaldır.</p><div class="kartlar" style="margin-top:12px">${tk.map(kart).join('')}</div>`;
  } else if (kSekme === 'ekip') {
    icerik = `<p>Teknik ekip her gün çalışır. Seviye 1-20; iyi çalışan nadir bulunur, pahalıdır ve alt liglerde çalışmak istemez. Aday listesi 3 günde bir yenilenir. Yeni birini alırsan eskisine yıllık maaşının yarısı kadar tazminat ödersin.</p>
    <div class="kartlar" style="margin-top:12px">${O.ROL_ANAHTAR.map(k => { const e = t.ekip[k]; return `<div class="okart"><div class="ust2"><div><div class="kucuk">${kac(O.ROLLER[k])}</div><b>${kac(e.ad)}</b></div><div class="gucb">${e.s}<small>/20</small></div></div><div class="seviye"><i style="width:${e.s * 5}%"></i></div><p class="kucuk">${kac(O.ROL_ACIK[k])}</p><div class="satirlar"><span>Maaş</span><span>${para(e.maas)}/sezon</span></div></div>`; }).join('')}</div>
    <div class="kutu" style="margin-top:18px"><div class="bas"><h3>İş arayan adaylar</h3><span class="kucuk">Liste her 3 günde bir yenilenir</span></div>
    ${(D.ekipPazari || []).length ? `<div class="scroll"><table><thead><tr><th class="l">Görev</th><th class="l">Ad</th><th>Seviye</th><th>Şu anki</th><th>Maaş</th><th>İmza</th><th></th></tr></thead><tbody>${D.ekipPazari.map(a => { const su = t.ekip[a.rol].s; return `<tr><td class="l">${kac(O.ROLLER[a.rol])}</td><td class="l">${kac(a.ad)}</td><td><b style="color:${a.s > su ? 'var(--tk)' : a.s < su ? 'var(--kir)' : 'inherit'}">${a.s}</b></td><td>${su}</td><td>${para(a.maas)}/sezon</td><td>${para(a.maas * 1.5 + t.ekip[a.rol].maas * 0.5)}</td><td>${O.ekipIstekli(t, a) ? `<button class="kucukb ${a.s > su ? 'tk' : ''}" data-ea="${a.id}">İşe al</button>` : `<span class="etiket" title="Bu seviyede çalışan alt liglerde çalışmak istemiyor">${O.ekipEnAzLig(a)} Ligi ve üstü</span>`}</td></tr>`; }).join('')}</tbody></table></div><p class="kucuk">İmza sütunu: imza parası (yıllık maaşın 1,5 katı) + eski çalışanın tazminatı. İyi çalışanlar alt liglerde çalışmak istemez: E Ligi'nde en fazla 8, D'de 11, C'de 14, B'de 17. seviye alınabilir.</p>` : '<p class="bos">Şu an iş arayan aday yok.</p>'}</div>`;
  } else if (kSekme === 'altyapi') {
    const ad = D.gencAdaylar || []; const bugunArandi = D.gencAramaGun === O.absGun(D);
    icerik = `<div class="izgara"><div class="kutu s12"><div class="bas"><h3>Altyapı (${t.altyapi.length}/${O.altyapiKapasite(t)})</h3><span class="kucuk">Akademi ${t.tesis.altyapi}. seviye · Altyapı sorumlusu ${t.ekip.altyapi.s}. seviye · Her sezon başında ${2 + Math.floor(t.tesis.altyapi / 7)} genç gelir. Altyapıdaki gençler de antrenmanla gelişir.</span></div>
      ${t.altyapi.length ? `<div class="kartlar">${t.altyapi.map(g => `<div class="okart"><div class="ust2"><span class="mevki">${g.mevki}</span><div><b>${kac(g.ad)}</b><div class="kucuk">${g.yas} yaş</div></div><div class="gucb">${O.guc(g)}<small>güç</small></div></div><div class="satirlar"><span>Gözlemci raporu</span><span>${yildiz(O.potansiyelAraligi(g, D))}</span></div><div class="dugmeler"><button class="tk kucukb" data-al="${g.id}">A takıma al</button><button class="kucukb" data-bir="${g.id}">Serbest bırak</button><button class="kucukb" data-gk="${g.id}">Kart</button></div></div>`).join('')}</div>` : '<p class="bos">Altyapında oyuncu yok. Aşağıdan genç yetenek taraması yapabilirsin.</p>'}</div>
      <div class="kutu s12"><div class="bas"><h3>Genç yetenek taraması</h3><button class="ana kucukb" id="gAra" ${bugunArandi ? 'disabled' : ''}>${bugunArandi ? 'Bugün tarandı' : 'Tarama yap (' + para(O.gencAramaUcreti()) + ')'}</button></div>
      <p class="kucuk">Gözlemcilerin günde bir kez 15-17 yaşında 3 aday bulur. Adayların kalitesi altyapı akademisine ve altyapı sorumlusuna, potansiyel tahminin isabeti gözlemci ağına ve baş gözlemciye bağlı.</p>
      ${ad.length ? `<div class="kartlar">${ad.map(g => `<div class="okart"><div class="ust2"><span class="mevki">${g.mevki}</span><div><b>${kac(g.ad)}</b><div class="kucuk">${kac(g.ulke)} · ${g.yas} yaş</div></div><div class="gucb">${O.guc(g)}<small>güç</small></div></div><div class="satirlar"><span>Potansiyel</span><span>${yildiz(O.potansiyelAraligi(g, D))}</span></div><div class="dugmeler"><button class="tk kucukb" data-gi="${g.id}">Altyapıya al</button><button class="kucukb" data-gak="${g.id}">Kart</button></div></div>`).join('')}</div>` : ''}</div></div>`;
  } else icerik = `<div class="kutu"><div class="bas"><h3>Kulüp kimliği</h3><span class="kucuk">Adını, renklerini ve amblemini değiştirebilirsin.</span></div><div id="kimlikKok"></div></div>`;
  $('#ekran').innerHTML = `<div class="bas"><div class="sira">${roz(D.benim, 'b')}<div><h1>${kac(t.ad)}</h1><p>${kac(grupAdi(t.grup))} · ${D.sezonNo}. sezon · ${t.kadro.length} oyunculuk kadro · bütçe ${para(t.butce)}</p></div></div></div>
  ${altSekmeler([['genel', 'Genel'], ['tesis', 'Tesisler', t.insaat ? '1' : ''], ['sponsor', 'Sponsor', D.sponsor ? '' : '!'], ['ekip', 'Teknik ekip'], ['altyapi', 'Altyapı', t.altyapi.length || ''], ['kimlik', 'Kimlik']], kSekme, 'ks')}
  ${icerik}`;
  document.querySelectorAll('[data-ks]').forEach(b => b.onclick = () => { kSekme = b.dataset.ks; kulupEkrani(); });
  if (kSekme === 'kimlik') kimlikFormu($('#kimlikKok'), { ad: t.ad, kisa: t.kisa, renk: [...t.renk], amblem: t.amblem }, 'Kimliği kaydet', async k => { const r = await yap('kimlik', { kimlik: k }, () => O.kimlikGuncelle(D, k)); if (r.ok) { await kaydet(); toast(r.mesaj); ciz(); } return r; });
  document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { const x = D.sponsorTeklif[+b.dataset.sp]; onay(`${x.ad} ile bu sezon için anlaşma imzalanacak. Sezon içinde değiştirilemez.`, async () => { const r = await yap('sponsor', { i: +b.dataset.sp }, () => O.sponsorSec(D, +b.dataset.sp)); toast(r.mesaj); if (r.ok) { await kaydet(); ciz(); } }); });
  document.querySelectorAll('[data-ty]').forEach(b => b.onclick = () => { const k = b.dataset.ty; onay(`${O.TESIS[k].ad} ${t.tesis[k] + 1}. seviyeye yükseltilecek: ${para(O.tesisMaliyet(t.tesis[k]))}, ${O.tesisSure(t.tesis[k])} gün.`, async () => { const r = await yap('tesis', { tesis: k }, () => O.tesisYukselt(D, k)); toast(r.mesaj); if (r.ok) { await kaydet(); ciz(); } }); });
  document.querySelectorAll('[data-ea]').forEach(b => b.onclick = () => { const a = D.ekipPazari.find(x => x.id === b.dataset.ea); onay(`${a.ad} (${O.ROLLER[a.rol]}, seviye ${a.s}) işe alınacak. Şu anki ${O.ROLLER[a.rol].toLocaleLowerCase('tr')} (seviye ${t.ekip[a.rol].s}) ayrılacak.`, async () => { const r = await yap('ekipAl', { id: a.id }, () => O.ekipAl(D, a.id)); toast(r.mesaj); if (r.ok) { await kaydet(); ciz(); } }); });
  const ga = $('#gAra'); if (ga) ga.onclick = async () => { const r = await yap('gencAra', {}, () => O.gencAra(D)); toast(r.mesaj); if (r.ok) { await kaydet(); ciz(); } };
  document.querySelectorAll('[data-gi]').forEach(b => b.onclick = async () => { const r = await yap('gencImzala', { id: +b.dataset.gi }, () => O.gencImzala(D, +b.dataset.gi)); toast(r.mesaj); if (r.ok) { await kaydet(); ciz(); } });
  document.querySelectorAll('[data-gak]').forEach(b => b.onclick = () => oyuncuKarti(D.gencAdaylar.find(g => g.id === +b.dataset.gak), null));
  document.querySelectorAll('[data-al]').forEach(b => b.onclick = async () => { const r = await yap('genciAl', { id: +b.dataset.al }, () => O.genciAl(D, +b.dataset.al)); toast(r.mesaj); if (r.ok) { await kaydet(); kulupEkrani(); } });
  document.querySelectorAll('[data-bir]').forEach(b => b.onclick = () => onay('Bu genç oyuncu serbest bırakılacak.', async () => { const r = await yap('genciBirak', { id: +b.dataset.bir }, () => O.genciBirak(D, +b.dataset.bir)); toast(r.mesaj); await kaydet(); kulupEkrani(); }));
  document.querySelectorAll('[data-gk]').forEach(b => b.onclick = () => oyuncuKarti(t.altyapi.find(g => g.id === +b.dataset.gk), null));
  const rt = $('#rehberTekrar'); if (rt) rt.onclick = () => { location.hash = 'ana'; setTimeout(() => rehberBaslat(), 300); };
  const cy = $('#cikisYap'); if (cy) cy.onclick = () => onay('Hesabından çıkış yapılacak.', async () => { await Depo.online.cikis(); D = null; location.hash = ''; ciz(); });
  const sf = $('#sifirla'); if (sf) sf.onclick = () => onay('Bütün ilerlemen silinecek ve kulüp kurma ekranına döneceksin.', async () => { await Depo.sil(); D = null; location.hash = ''; ciz(); });
}

basla();
}
