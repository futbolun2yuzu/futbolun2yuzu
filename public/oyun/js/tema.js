// F2Y Menajer · tema seçici. Seçim bu tarayıcıda saklanır (yerel depolama), sunucuya gitmez.
(function () {
  'use strict';
  var TEMALAR = [
    { id: 'tribun', ad: 'Tribün', aciklama: 'Açık zemin, çim yeşili, canlı', renk: ['#EEF3EC', '#0B7A3B', '#C6F432'],
      font: 'Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700;800' },
    { id: 'program', ad: 'Maç Programı', aciklama: 'Krem kâğıt, lacivert ve kırmızı, retro', renk: ['#F4ECDD', '#1C1B2E', '#C8102E'],
      font: 'Oswald:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700' },
    { id: 'neon', ad: 'Neon Gece', aciklama: 'Mor zemin, neon yeşil ve pembe, oyunsu', renk: ['#0C0A18', '#C8FF3D', '#FF3DA6'],
      font: 'Chakra+Petch:wght@500;600;700&family=Inter:wght@400;500;600;700;800' },
    { id: 'bulten', ad: 'Spor Bülteni', aciklama: 'Siyah beyaz, sarı vurgu, gazete', renk: ['#FAFAF7', '#111111', '#FFD400'],
      font: 'Archivo:wght@400;500;600;700;800;900' },
    { id: 'klasik', ad: 'Klasik F2Y', aciklama: 'Futbolun 2 Yüzü renkleri: turkuaz ve turuncu', renk: ['#0A1318', '#2FCABD', '#FF8A3D'],
      font: 'Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700;800' }
  ];
  var VARSAYILAN = { tema: 'tribun', mod: 'gunduz' };
  var kok = document.documentElement;
  function oku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme vb. */ } }
  function bul(id) { for (var i = 0; i < TEMALAR.length; i++) if (TEMALAR[i].id === id) return TEMALAR[i]; return null; }
  var tema = bul(oku('f2y-tema')) ? oku('f2y-tema') : VARSAYILAN.tema;
  var mod = oku('f2y-mod') === 'gece' || oku('f2y-mod') === 'gunduz' ? oku('f2y-mod') : VARSAYILAN.mod;

  function fontYukle(t) {
    var id = 'tema-font', l = document.getElementById(id);
    var href = 'https://fonts.googleapis.com/css2?family=' + t.font + '&display=swap';
    if (l && l.getAttribute('href') === href) return;
    if (!l) { l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; document.head.appendChild(l); }
    l.href = href;
  }
  function uygula() {
    kok.setAttribute('data-tema', tema); kok.setAttribute('data-mod', mod);
    kok.style.colorScheme = mod === 'gece' ? 'dark' : 'light';
    fontYukle(bul(tema));
    var d = document.getElementById('modBtn');
    if (d) { d.setAttribute('aria-label', mod === 'gece' ? 'Gündüz moduna geç' : 'Gece moduna geç'); d.innerHTML = mod === 'gece' ? GUNES : AY; }
  }
  var AY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var GUNES = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2 6 6M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/></svg>';
  var PALET = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.8-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg>';

  function sec(t, m) { if (t) tema = t; if (m) mod = m; yaz('f2y-tema', tema); yaz('f2y-mod', mod); uygula(); }
  function modDegistir() { sec(null, mod === 'gece' ? 'gunduz' : 'gece'); }
  function kac(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function secici() {
    var eski = document.getElementById('temaPerde'); if (eski) eski.remove();
    var p = document.createElement('div'); p.className = 'perde'; p.id = 'temaPerde';
    function ciz() {
      p.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="temaBaslik">' +
        '<button class="kapat" type="button" aria-label="Kapat">✕</button>' +
        '<h2 id="temaBaslik" style="margin:0 50px 4px 0">Oyunun görünümü</h2>' +
        '<p class="kucuk">Seçimin bu tarayıcıda saklanır. Oyun hep bu görünümle açılır.</p>' +
        '<div class="altsekme" role="group" aria-label="Gündüz veya gece" style="margin-top:12px">' +
        '<button type="button" data-mod="gunduz" class="' + (mod === 'gunduz' ? 'aktif' : '') + '" aria-pressed="' + (mod === 'gunduz') + '">' + GUNES + ' Gündüz</button>' +
        '<button type="button" data-mod="gece" class="' + (mod === 'gece' ? 'aktif' : '') + '" aria-pressed="' + (mod === 'gece') + '">' + AY + ' Gece</button></div>' +
        '<div class="temalar">' + TEMALAR.map(function (t) {
          return '<button type="button" data-tema="' + t.id + '" class="' + (t.id === tema ? 'secili' : '') + '" aria-pressed="' + (t.id === tema) + '">' +
            '<span class="tema-ornek" aria-hidden="true">' + t.renk.map(function (r) { return '<i style="background:' + r + '"></i>'; }).join('') + '</span>' +
            '<b>' + kac(t.ad) + '</b><small>' + kac(t.aciklama) + '</small></button>';
        }).join('') + '</div></div>';
      p.querySelector('.kapat').onclick = kapat;
      p.querySelectorAll('[data-tema]').forEach(function (b) { b.onclick = function () { sec(b.getAttribute('data-tema')); ciz(); }; });
      p.querySelectorAll('[data-mod]').forEach(function (b) { b.onclick = function () { sec(null, b.getAttribute('data-mod')); ciz(); }; });
    }
    function kapat() { p.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') kapat(); }
    p.onclick = function (e) { if (e.target === p) kapat(); };
    document.addEventListener('keydown', esc);
    ciz(); document.body.appendChild(p);
    var ilk = p.querySelector('.secili'); if (ilk) ilk.focus();
  }

  function bagla() {
    var d = document.getElementById('modBtn'); if (d) d.onclick = modDegistir;
    var t = document.getElementById('temaBtn'); if (t) { t.innerHTML = PALET; t.onclick = secici; }
    document.querySelectorAll('[data-tema-ac]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); secici(); }; });
    uygula();
  }
  uygula();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bagla); else bagla();
  window.Tema = { ac: secici, sec: sec, liste: TEMALAR };
})();
