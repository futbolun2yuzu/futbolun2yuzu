// F2Y Menajer · yasal metinler (TASLAK: yayına almadan önce bir hukukçuya kontrol ettirilmeli)
// Aydınlatma metni ile açık rıza metni KVKK Kurulu'nun 2026/347 sayılı ilke kararı gereği ayrı ayrı düzenlenmiştir.
(function (kok) {
  'use strict';
  const SORUMLU = 'Ali Alpar Annagür';
  const EPOSTA = 'futbolun2yuzu@gmail.com';
  const ADRES = 'Seyhan/Adana/Türkiye';
  const GUNCELLEME = '5 Aralık 2026';
  const Yasal = {
    aydinlatma: { baslik: 'Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni', html: `
<p class="kucuk">Son güncelleme: ${GUNCELLEME}</p>
<p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, F2Y Menajer oyununa üye olan ve oyunu kullanan, ayrıca futbolun2yuzu.com'daki yazılara yorum yazan kişileri bilgilendirmek için hazırlanmıştır.</p>
<h3>1. Veri sorumlusu</h3>
<p>Veri sorumlusu: <b>${SORUMLU}</b> (gerçek kişi). F2Y Menajer, futbolun2yuzu.com sitesine bağlı, ücretsiz ve kurgusal bir futbol menajerlik oyunudur.<br>İletişim: <a href="mailto:${EPOSTA}">${EPOSTA}</a> · Adres: ${ADRES}</p>
<h3>2. İşlenen kişisel veriler</h3>
<ul>
<li><b>Kimlik ve iletişim:</b> e-posta adresi, oyunda kullandığın takma ad.</li>
<li><b>Oyun verileri:</b> kurduğun kulübün adı, renkleri ve amblemi; oyun içindeki kararların (kadro, taktik, transfer, antrenman), sonuçlar ve istatistikler, sıralamalar.</li>
<li><b>Yorum verileri:</b> yazılara yazdığın yorumlar, seçtiğin takma ad, tarih ve yorum şikâyetleri.</li>
<li><b>İşlem güvenliği:</b> giriş kayıtları, IP adresi, oturum ve cihaz/tarayıcı bilgisi, hata kayıtları.</li>
<li><b>Pazarlama (yalnızca ayrıca izin verirsen):</b> e-posta ile duyuru ve bülten tercihlerin.</li>
</ul>
<p>Oyun özel nitelikli kişisel veri (sağlık, din, etnik köken vb.) istemez ve işlemez. Kulüp adı ve takma ad alanlarına kendi gerçek adını ya da başkasına ait kişisel veri yazmamanı rica ederiz.</p>
<h3>3. İşleme amaçları</h3>
<ul>
<li>Üyelik hesabının oluşturulması ve yönetilmesi, girişin doğrulanması,</li>
<li>Oyun hizmetinin sunulması: kulübünün, maçların, transferlerin ve sıralamaların yürütülmesi,</li>
<li>Takma ad, kulüp adı ve oyun istatistiklerinin oyun içinde ve futbolun2yuzu.com'daki sıralamalarda diğer oyunculara gösterilmesi,</li>
<li>Hile, çoklu hesap, hakaret içeren adlar gibi kural ihlallerinin önlenmesi, bilgi güvenliğinin sağlanması,</li>
<li>Oyunla ilgili zorunlu bildirimlerin (şifre sıfırlama, hesap güvenliği, hizmet değişiklikleri) gönderilmesi,</li>
<li>Yorumların alınması, onaylanması, takma adınla herkese açık yayınlanması ve şikâyetlerin incelenmesi,</li>
<li>Talep ve şikâyetlerin yanıtlanması, mevzuattan doğan yükümlülüklerin yerine getirilmesi,</li>
<li>Ayrıca izin vermen halinde: oyun duyuruları ve Futbolun 2 Yüzü bülteninin e-posta ile gönderilmesi.</li>
</ul>
<h3>4. Hukuki sebepler ve toplama yöntemi</h3>
<p>Kişisel verilerin; üyelik formu, oyun arayüzü ve oyunu kullanırken otomatik olarak oluşan kayıtlar aracılığıyla elektronik ortamda toplanır. Hukuki sebepler:</p>
<ul>
<li>KVKK m.5/2-(c): üyelik ve oyun hizmetine ilişkin sözleşmenin kurulması ve ifası,</li>
<li>KVKK m.5/2-(ç): veri sorumlusunun hukuki yükümlülüğünü yerine getirmesi,</li>
<li>KVKK m.5/2-(f): hile önleme ve bilgi güvenliği gibi meşru menfaatler (temel hak ve özgürlüklerine zarar vermemek kaydıyla),</li>
<li>KVKK m.5/2-(e): bir hakkın tesisi, kullanılması veya korunması,</li>
<li>KVKK m.5/1: pazarlama amaçlı e-postalar için ayrıca vereceğin açık rıza.</li>
</ul>
<h3>5. Aktarım</h3>
<p>Kişisel verilerin yalnızca yukarıdaki amaçlar için ve gerektiği ölçüde şu alıcı gruplarına aktarılabilir:</p>
<ul>
<li><b>Altyapı hizmet sağlayıcıları (veri işleyen):</b> veritabanı, kimlik doğrulama, e-posta gönderimi ve oyun sunucusu için Supabase; sitenin barındırılması (GitHub Pages) ve maçların zamanlanmış hesaplanması (GitHub Actions) için GitHub. Bu hizmetlerin sunucuları yurt dışında bulunabilir.</li>
<li><b>Yetkili kamu kurum ve kuruluşları:</b> kanunen yetkili mercilerin talebi halinde.</li>
</ul>
<p><b>Yurt dışına aktarım:</b> Oyunun veritabanı ve kimlik doğrulama hizmeti Supabase üzerinde, Almanya'daki (Frankfurt) sunucularda çalışır; GitHub hizmetleri de yurt dışındadır. Bu nedenle 2. maddedeki veriler, 3. maddedeki amaçlarla yurt dışına aktarılmaktadır. KVKK m.9 kapsamında hizmet sağlayıcıyla imzalanması gereken Kurul standart sözleşmesi <b>henüz imzalanmamıştır</b>; hazırlık aşamasındadır. Sözleşme imzalanıp Kurum'a bildirildiğinde bu metin güncellenecektir.</p>
<p>Takma adın, kulübünün kimliği ve oyun istatistiklerin oyunun doğası gereği diğer oyunculara görünür.</p>
<p>Kişisel verilerin satılmaz ve reklam amacıyla üçüncü kişilere verilmez.</p>
<h3>6. Saklama süresi</h3>
<p>Verilerin üyeliğin devam ettiği sürece saklanır. Hesabını sildiğinde ya da silme talebinde bulunduğunda veriler en geç 30 gün içinde silinir veya anonim hale getirilir; mevzuat gereği daha uzun saklanması gereken kayıtlar ilgili süre boyunca saklanıp sonra imha edilir. 12 ay boyunca giriş yapılmayan hesaplar önceden e-postayla haber verilerek silinebilir.</p>
<h3>7. KVKK m.11 kapsamındaki hakların</h3>
<p>Veri sorumlusuna başvurarak; kişisel verinin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini isteme, KVKK m.7 çerçevesinde silinmesini veya yok edilmesini isteme, düzeltme/silme işlemlerinin aktarılan üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonuç çıkmasına itiraz etme ve kanuna aykırı işleme sebebiyle zarara uğraman halinde zararın giderilmesini talep etme haklarına sahipsin.</p>
<h3>8. Başvuru</h3>
<p>Başvurunu, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ'e uygun olarak; oyuna kayıtlı e-posta adresinden <a href="mailto:${EPOSTA}">${EPOSTA}</a> adresine e-posta göndererek ya da yukarıdaki adrese yazılı olarak iletebilirsin. Başvurunda adını soyadını, kayıtlı e-posta adresini ve talebini açıkça yaz. Başvurular en geç 30 gün içinde ücretsiz olarak sonuçlandırılır; işlem ayrıca bir maliyet gerektirirse Kurul\'ca belirlenen tarifedeki ücret istenebilir. Başvurun reddedilir, cevap yetersiz bulunur ya da süresinde cevap verilmezse Kişisel Verileri Koruma Kurulu\'na şikâyette bulunabilirsin (KVKK m.14).</p>` },

    riza: { baslik: 'Açık Rıza Metni (isteğe bağlı)', html: `
<p class="kucuk">Son güncelleme: ${GUNCELLEME}</p>
<p>Bu metin aydınlatma metninden ayrı olarak hazırlanmıştır. Onay vermek <b>tamamen isteğe bağlıdır</b>; vermesen de oyunu eksiksiz oynayabilirsin.</p>
<h3>Neye rıza veriyorsun?</h3>
<ul><li><b>Veriler:</b> e-posta adresin ve takma adın.</li><li><b>Amaç:</b> F2Y Menajer duyuruları, yeni özellikler, etkinlikler ve Futbolun 2 Yüzü bülteninin e-postayla gönderilmesi.</li><li><b>Veri sorumlusu:</b> ${SORUMLU}.</li><li><b>Aktarım:</b> gönderim için kullanılacak e-posta hizmet sağlayıcısı (sunucuları yurt dışında olabilir).</li><li><b>Süre:</b> rızanı geri alana ya da hesabın silinene kadar.</li></ul>
<p>Ticari elektronik ileti niteliğindeki e-postalar 6563 sayılı Kanun ve ilgili yönetmelik kapsamında ayrıca alınan onaya göre gönderilir. Rızanı istediğin zaman, her e-postadaki bağlantıdan ya da <a href="mailto:${EPOSTA}">${EPOSTA}</a> adresine yazarak geri alabilirsin; geri alma geçmişe etkili değildir.</p>` },

    kosullar: { baslik: 'Kullanım Koşulları', html: `
<p class="kucuk">Son güncelleme: ${GUNCELLEME}</p>
<h3>1. Hizmet</h3><p>F2Y Menajer, ${SORUMLU} tarafından sunulan ücretsiz, tarayıcıdan oynanan, kurgusal bir futbol menajerlik oyunudur. Oyundaki bütün kulüpler, oyuncular, ligler, kupalar ve sponsor firmalar kurgusaldır; gerçek kişi, kulüp ve kurumlarla ilgisi yoktur.</p>
<h3>2. Üyelik</h3><p>Her kişi tek hesap açabilir ve her hesap tek kulüp yönetir. Hesap bilgilerinin güvenliğinden sen sorumlusun. 18 yaşından küçüksen oyuna velinin izniyle üye olmalısın.</p>
<h3>3. Davranış kuralları</h3><ul><li>Kulüp adı ve takma adlarda küfür, hakaret, nefret söylemi, siyasi/dini propaganda, başkalarına ait kişisel veri ya da gerçek kulüp ve marka adları kullanılamaz.</li><li>Birden fazla hesapla oynamak, hesaplar arasında oyuncu veya para aktarmak, hata ve açıklardan yararlanmak, otomatik araç (bot, betik) kullanmak yasaktır.</li><li>Diğer oyunculara saygılı davran.</li></ul>
<p>Kurallara aykırı adlar değiştirilebilir; ağır veya tekrarlanan ihlallerde hesap uyarı yapılarak ya da doğrudan askıya alınabilir veya silinebilir.</p>
<h3>Yorumlar</h3><p>futbolun2yuzu.com'daki yazılara yalnızca üyeler yorum yazabilir. Yorumlar onaylandıktan sonra yayınlanır; onay verilmesi içeriğin sorumluluğunu senden almaz. Hakaret, nefret söylemi, tehdit, reklam, hukuka aykırı içerik ve başkalarına ait kişisel veri içeren yorumlar yayınlanmaz ya da kaldırılır. Bir yorumu "Şikâyet et" düğmesiyle ya da <a href="mailto:${EPOSTA}">${EPOSTA}</a> adresine yazarak bildirebilirsin. Kendi yorumunu istediğin zaman silebilirsin. Yorum yazmak için oyunda kulüp kurman gerekmez.</p>
<h3>4. Oyun içi para ve varlıklar</h3><p>Oyundaki para (M₺, bin ₺), oyuncular, tesisler ve diğer varlıklar sanaldır; gerçek para karşılığı yoktur, satılamaz, devredilemez ve paraya çevrilemez. Oyun dengesini korumak için oyun kuralları, ekonomi ve değerler önceden haber verilmeksizin değiştirilebilir.</p>
<h3>5. Hizmetin sürekliliği</h3><p>Oyun "olduğu gibi" sunulur. Bakım, güncelleme veya teknik sorunlar nedeniyle kesintiler olabilir; maç sonuçları ve oyun verileri teknik bir hata halinde düzeltilebilir veya geri alınabilir. Hizmet önceden duyurularak sona erdirilebilir.</p>
<h3>6. Fikri mülkiyet</h3><p>Oyunun kodu, tasarımı, amblemleri ve metinleri ${SORUMLU}'e aittir; izinsiz kopyalanamaz. Senin oluşturduğun kulüp adı ve kimliğinin oyunda ve futbolun2yuzu.com'daki sıralamalarda gösterilmesine izin vermiş olursun.</p>
<h3>7. Kişisel veriler</h3><p>Kişisel verilerinin nasıl işlendiği Aydınlatma Metni'nde anlatılmıştır.</p>
<h3>8. Değişiklikler ve iletişim</h3><p>Bu koşullar güncellenebilir; önemli değişiklikler oyunda duyurulur. Sorular için: <a href="mailto:${EPOSTA}">${EPOSTA}</a>. Uyuşmazlıklarda Türkiye Cumhuriyeti hukuku uygulanır.</p>` },

    cerez: { baslik: 'Çerez ve Yerel Depolama Bilgilendirmesi', html: `
<p class="kucuk">Son güncelleme: ${GUNCELLEME}</p>
<p>F2Y Menajer reklam veya takip çerezi kullanmaz. Oyunun çalışması için tarayıcında yalnızca zorunlu bilgiler saklanır:</p>
<ul><li><b>Oyun kaydı (IndexedDB):</b> prototip sürümde kulübünün kaydı yalnızca senin tarayıcında tutulur.</li><li><b>Oturum bilgisi (yerel depolama):</b> üyelik sürümünde giriş yaptığında oturumunun açık kalması için kimlik doğrulama anahtarı saklanır.</li><li><b>Görünüm tercihleri:</b> gece/gündüz teması gibi tercihler.</li></ul>
<p>Bunlar hizmetin sunulması için zorunlu olduğundan ayrıca onay gerektirmez. Tarayıcı ayarlarından silebilirsin; bu durumda oturumun kapanır, prototip sürümde ise kaydın silinir. Ayrıntılar için Aydınlatma Metni'ne bakabilirsin.</p>` }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Yasal; else kok.Yasal = Yasal;
})(typeof window !== 'undefined' ? window : globalThis);
