// Futbolun 2 Yüzü — üyeli, onaylı yorumlar (Supabase). Kullanıcı metni her zaman düz yazı olarak basılır.
(function () {
  var kok = document.getElementById('yorumlar') || document.getElementById('yorum-yonetim');
  if (!kok || !window.supabase) { if (kok) kok.appendChild(document.createTextNode('Yorumlar şu an yüklenemedi.')); return; }
  // anahtar herkese açık olandır (gizli değil)
  var sb = window.supabase.createClient('https://yaldfvmqoififtqoaacv.supabase.co', 'sb_publishable_w_y13GSHvg4z9x_0XxPLdQ_wVi4e-nY');
  var yonetim = kok.id === 'yorum-yonetim', yazi = kok.getAttribute('data-yazi');
  var govde = kok.appendChild(el('div', 'yorum-govde'));
  var bilgi = kok.appendChild(el('p', 'yorum-bilgi')); bilgi.setAttribute('role', 'status');

  function el(t, sinif, metin) { var e = document.createElement(t); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; }
  function dugme(metin, fn, sinif) { var b = el('button', sinif || 'yorum-kucuk', metin); b.type = 'button'; b.onclick = fn; return b; }
  function alan(t, tip, yer, oto) { var e = el(t, 'yorum-alan'); if (tip) e.type = tip; e.placeholder = yer; e.setAttribute('aria-label', yer); if (oto) e.autocomplete = oto; return e; }
  function soyle(m) { bilgi.textContent = m || ''; }
  function hata(e) {
    var m = (e && e.message) || '';
    if (/Invalid login/i.test(m)) return 'E-posta ya da şifre hatalı.';
    if (/already registered/i.test(m)) return 'Bu e-posta zaten kayıtlı. Giriş yap.';
    if (/at least 6|Password should/i.test(m)) return 'Şifre en az 6 karakter olmalı.';
    if (/rate limit/i.test(m)) return 'Çok fazla deneme yapıldı. Biraz bekle.';
    if (/[çğışöüİ]|Yetkin|Takma|Yorum/.test(m)) return m;
    return 'Bir sorun oldu. Biraz sonra tekrar dene.';
  }
  function cagir(ad, p) { return sb.rpc(ad, p).then(function (r) { if (r.error) throw r.error; return r.data; }); }
  function yap(soz, mesaj) { soyle(''); return soz.then(function () { return ciz(); }).then(function () { soyle(mesaj); }).catch(function (e) { soyle(hata(e)); }); }

  function satir(y, oturum, yoneticiMi) {
    var k = el('article', 'yorum');
    var ust = k.appendChild(el('div', 'yorum-ust'));
    ust.appendChild(el('strong', null, y.ad));
    ust.appendChild(el('span', 'meta', new Date(y.olusturma).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })));
    if (!y.onayli) ust.appendChild(el('span', 'yorum-bekliyor', 'Onay bekliyor'));
    if (y.sikayet > 0) ust.appendChild(el('span', 'yorum-bekliyor', y.sikayet + ' şikâyet'));
    k.appendChild(el('p', null, y.metin));
    var alt = k.appendChild(el('div', 'yorum-alt'));
    if (yonetim) {
      var a = alt.appendChild(el('a', null, 'Yazıyı aç')); a.href = '/' + String(y.yazi).replace(/^\/+/, ''); a.target = '_blank';
      alt.appendChild(dugme(y.onayli ? 'Yayında kalsın' : 'Onayla', function () { yap(cagir('yorum_onayla', { p_id: y.id }), 'Onaylandı.'); }, 'dugme'));
    } else if (oturum && !y.benim && y.onayli) {
      alt.appendChild(dugme('Şikâyet et', function () { yap(cagir('yorum_sikayet_et', { p_id: y.id }), 'Şikâyetin iletildi.'); }));
    }
    if (y.benim || yoneticiMi) alt.appendChild(dugme('Sil', function () {
      if (this.dataset.emin) return yap(cagir('yorum_sil', { p_id: y.id }), 'Yorum silindi.');
      this.dataset.emin = '1'; this.textContent = 'Emin misin? Tekrar dokun';
    }));
    return k;
  }

  function girisFormu() {
    var f = el('form', 'yorum-form');
    f.appendChild(el('p', null, 'Yorum yazmak için giriş yap ya da üye ol. F2Y Menajer hesabın varsa aynı e-posta ve şifreyi kullan.'));
    var ep = f.appendChild(alan('input', 'email', 'E-posta', 'email')), sf = f.appendChild(alan('input', 'password', 'Şifre (en az 6 karakter)', 'current-password'));
    ep.required = sf.required = true; sf.minLength = 6;
    var l = f.appendChild(el('label', 'yorum-onay')), kutu = l.appendChild(el('input')); kutu.type = 'checkbox';
    var s = l.appendChild(el('span', null, 'Üye olurken: '));
    [['/oyun/#yasal-kosullar', 'Kullanım Koşulları'], ['/oyun/#yasal-aydinlatma', 'Aydınlatma Metni']].forEach(function (x, i) {
      var a = s.appendChild(el('a', null, x[1])); a.href = x[0]; a.target = '_blank';
      s.appendChild(document.createTextNode(i ? '\'ni okudum.' : '\'nı kabul ediyorum, '));
    });
    var d = f.appendChild(el('div', 'yorum-alt'));
    var gir = d.appendChild(el('button', 'dugme', 'Giriş yap')); gir.type = 'submit';
    d.appendChild(dugme('Üye ol', function () {
      if (!f.reportValidity()) return;
      if (!kutu.checked) return soyle('Üye olmak için kutuyu işaretle.');
      yap(sb.auth.signUp({ email: ep.value.trim(), password: sf.value }).then(function (r) { if (r.error) throw r.error; }), 'Üyeliğin açıldı.');
    }));
    f.onsubmit = function (e) { e.preventDefault(); yap(sb.auth.signInWithPassword({ email: ep.value.trim(), password: sf.value }).then(function (r) { if (r.error) throw r.error; }), ''); };
    return f;
  }

  function yazmaFormu(adim) {
    var f = el('form', 'yorum-form'), ad = null;
    if (adim) f.appendChild(el('p', 'meta', adim + ' olarak yazıyorsun.'));
    else { ad = f.appendChild(alan('input', 'text', 'Takma ad (3-20 harf)', 'nickname')); ad.required = true; ad.minLength = 3; ad.maxLength = 20; }
    var m = f.appendChild(alan('textarea', null, 'Yorumun')); m.required = true; m.minLength = 2; m.maxLength = 1000; m.rows = 4;
    f.appendChild(el('p', 'meta', 'Yorumlar onaylandıktan sonra yayınlanır. Hakaret ve kişisel bilgi içeren yorumlar yayınlanmaz.'));
    var d = f.appendChild(el('div', 'yorum-alt'));
    var g = d.appendChild(el('button', 'dugme', 'Gönder')); g.type = 'submit';
    d.appendChild(dugme('Çıkış yap', function () { yap(sb.auth.signOut(), ''); }));
    f.onsubmit = function (e) { e.preventDefault(); g.disabled = true; yap(cagir('yorum_ekle', { p_yazi: yazi, p_ad: ad ? ad.value : '', p_metin: m.value }), 'Yorumun alındı, onaylanınca yayınlanacak.').then(function () { g.disabled = false; }); };
    return f;
  }

  function ciz() {
    return sb.auth.getSession().then(function (r) {
      var oturum = r.data.session;
      return Promise.all([
        oturum ? cagir('yorum_yoneticiyim') : false,
        yonetim ? (oturum ? cagir('yorum_kuyruk') : []) : cagir('yorum_listele', { p_yazi: yazi }),
        oturum && !yonetim ? cagir('yorum_adim') : null
      ]).then(function (v) {
        var yoneticiMi = v[0], liste = v[1] || [];
        govde.textContent = '';
        if (yonetim && !oturum) return void govde.appendChild(girisFormu());
        if (yonetim && !yoneticiMi) { govde.appendChild(el('p', null, 'Bu sayfa yalnızca yönetici içindir.')); govde.appendChild(dugme('Çıkış yap', function () { yap(sb.auth.signOut(), ''); })); return; }
        if (!liste.length) govde.appendChild(el('p', 'meta', yonetim ? 'Bekleyen ya da şikâyet edilen yorum yok.' : 'Henüz yorum yok. İlk yorumu sen yaz.'));
        liste.forEach(function (y) { govde.appendChild(satir(y, oturum, yoneticiMi)); });
        if (!yonetim) govde.appendChild(oturum ? yazmaFormu(v[2]) : girisFormu());
        else govde.appendChild(dugme('Çıkış yap', function () { yap(sb.auth.signOut(), ''); }));
      });
    });
  }
  ciz().catch(function (e) { soyle(hata(e)); });
})();
