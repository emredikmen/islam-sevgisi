# Web MVP QA

W12 responsive QA, mevcut web MVP yüzeyini yeniden tasarlamadan 390×844, 768×900 ve 1440×900 viewport'larında denetler.

## İncelenen yüzey

- Ana akış, keşfet, kaydedilenler, arama ve public profil
- Kur’an okuyucu, zikir, namaz vakitleri/kıble ve hadis
- Ayarlar, bildirim tercihleri ve hatırlatma yönetimine geçiş
- Giriş, kayıt, onboarding, moderasyon ve özel 404
- Desktop sidebar, mobile bottom navigation, loading/empty/error state'leri ve dialog'lar

Gerçek browser ölçümünde ana route'ların document `scrollWidth` değeri viewport genişliğini aşmamalıdır. Sabit mobil navigasyon iOS safe-area inset'ini hesaba katar; aktif route hem görünür durumla hem `aria-current="page"` ile belirtilir. Dismissible dialog'lar ilk kontrolü focus eder, Escape ile kapanır ve unmount sırasında önceki focus'u geri yükler. Destructive confirmation ortak danger hiyerarşisini kullanır.

## Browser ve runtime kontrolü

Yerelde kurulu Microsoft Edge headless modu kullanılır; ek browser veya test framework'ü kurulmaz. Aşağıdaki rotalar 390 ve 1440 viewport'larında, ana ürün rotaları ayrıca 768 viewport'ında kontrol edilir:

`/`, `/explore`, `/bookmarks`, `/search`, `/quran`, `/dhikr`, `/prayer-times`, `/hadith`, `/settings`, `/moderation`, `/login`, `/register`, `/onboarding` ve bilinmeyen route.

Authorized moderasyon browser kontrolü yerel `user_roles` verisi yoksa blokludur. Rol seed, auth bypass veya test backdoor kullanılmaz. Public route açılışı anonymous Firebase identity üretmemelidir; guest identity yalnız açık kullanıcı eylemiyle oluşturulur.

## Veri ve ürün sınırları

- Runtime fake dini veya sosyal veri kullanılmaz. Test fixture'ları ve navigasyonda yayınlanmayan `/dev/design-system` vitrini production verisi değildir.
- Hadis dataset'i, doğrulanmış Türkçe meal, oynatılabilir Kur’an audio source'u ve resmî prayer provider henüz mevcut değilse arayüz dürüst unavailable/empty state gösterir.
- Hatırlatma tanımı ve notification preference kaydı gerçek notification delivery anlamına gelmez.
- Public `accountType` yalnız rozet sunumudur; moderasyon yetkisi server capability contract'ından gelir.
- Token, Firebase UID, koordinat, moderasyon verisi veya arama sorgusu uygulama loguna/storage'a eklenmez.

## Manuel kontrol listesi

- Gerçek registered hesapla composer ve R2 presigned upload akışını 390px'te tamamla.
- Güvenli test profiliyle follow/unfollow, block/report ve uzun profil/post metni sarımını kontrol et.
- Gerçek ADMIN/MODERATOR rolü ayrı olarak tanımlandığında queue/detail, destructive confirmation ve audit yüzeyini browser'da kontrol et.
- Browser console ve Network panelinde hydration, CORS, tekrarlanan request ve beklenmeyen 4xx/5xx bulunmadığını doğrula.
- Touch cihazda safe-area, mobil klavye, hızlı zikir sayımı ve location permission denied/timeout akışlarını kontrol et.
