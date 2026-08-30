# Web application status

## W10 status

| Capability | Status |
| --- | --- |
| Web Foundation | IMPLEMENTED |
| Design System v1 | IMPLEMENTED |
| App Shell | IMPLEMENTED |
| Real Timeline Feed | IMPLEMENTED |
| Explore Feed | IMPLEMENTED |
| Post Creation | IMPLEMENTED |
| Like / Unlike | IMPLEMENTED |
| Bookmark / Unbookmark | IMPLEMENTED |
| Bookmarks Listing | IMPLEMENTED |
| Existing Media Rendering | IMPLEMENTED |
| Image Composer Upload | IMPLEMENTED |
| Static Quran Reference | REPLACED BY REAL INTEGRATION |
| Static Dhikr Reference | REPLACED BY REAL INTEGRATION |
| Static Profile Reference | IMPLEMENTED |
| Firebase Auth | IMPLEMENTED |
| Anonymous Guest Session | IMPLEMENTED |
| Email/Password Auth | IMPLEMENTED |
| Google Auth | IMPLEMENTED |
| Anonymous → Email Linking | IMPLEMENTED |
| Anonymous → Google Linking | IMPLEMENTED |
| Application User Sync | IMPLEMENTED |
| Auth Gate Foundation | IMPLEMENTED |
| Real Feed API | IMPLEMENTED |
| Other Domain API Integration | PARTIAL — Quran, Dhikr, Prayer/Qibla, Hadith implemented |
| Feed Mutations | IMPLEMENTED |
| Quran API Integration | IMPLEMENTED |
| Quran Surah List | IMPLEMENTED |
| Quran Reading | IMPLEMENTED |
| Canonical Arabic | IMPLEMENTED |
| Tanzil Attribution | IMPLEMENTED |
| Translation / Meal | DEFERRED — no verified dataset |
| Quran Progress | IMPLEMENTED |
| Continue Reading | IMPLEMENTED |
| Quran Bookmarks | IMPLEMENTED |
| Quran Audio Foundation | IMPLEMENTED — production tracks unavailable |
| Playable Quran Audio | UNAVAILABLE — no populated reciter/source/track data |
| Quran Audio Source / Rights | DEFERRED — Phase 10B |
| Juz Navigation | DEFERRED |
| Dhikr Catalog | IMPLEMENTED |
| Dhikr Counting / Progress | IMPLEMENTED |
| Personal Dhikr Goals | IMPLEMENTED |
| Private Custom Dhikr | IMPLEMENTED |
| Verified Dhikr Routines | IMPLEMENTED |
| Routine Persistent Session | NOT IMPLEMENTED — no backend contract |
| Dhikr Reminder Definitions | IMPLEMENTED |
| Reminder Push Delivery | NOT IMPLEMENTED — Phase 11B |
| Gamification / Streaks | NOT IMPLEMENTED BY DESIGN |
| Profile API Integration | IMPLEMENTED |
| Public Profiles | IMPLEMENTED |
| Profile Posts | IMPLEMENTED |
| Profile Editing | IMPLEMENTED |
| Follow / Unfollow | IMPLEMENTED |
| Followers / Following Lists | IMPLEMENTED |
| Block / Unblock | IMPLEMENTED |
| User Report | IMPLEMENTED |
| Post Report | IMPLEMENTED |
| Profile Media | DEFERRED — no dedicated backend contract |
| Qibla Calculation | IMPLEMENTED |
| Calculated Qibla Bearing | IMPLEMENTED |
| Live Device Compass | NOT IMPLEMENTED |
| Browser Location Flow | IMPLEMENTED |
| Location Persistence | NOT IMPLEMENTED BY DESIGN |
| Location Logging | NOT ALLOWED |
| Prayer Times UI | IMPLEMENTED |
| Prayer Times Range UI | IMPLEMENTED |
| Prayer Times Real Provider | UNAVAILABLE — external access pending |
| Diyanet Provider | EXTERNAL ACCESS PENDING — Phase 8B |
| Fake Prayer Fallback | NOT IMPLEMENTED BY DESIGN |
| Prayer Reminders | NOT IMPLEMENTED |
| Hadith Web UI | IMPLEMENTED |
| Hadith Backend Integration | IMPLEMENTED |
| Hadith Dataset | UNAVAILABLE — no imported content |
| Hadith Original Text | IMPLEMENTED WHEN DATASET AVAILABLE |
| Hadith Translation | ONLY ACTUAL IMPORTED DATA |
| Hadith Bookmark List | IMPLEMENTED |
| Hadith Bookmark Mutation UI | DEFERRED — response DTO lacks Hadith ID |
| Hadith Authenticity Inference | NOT IMPLEMENTED BY DESIGN |
| Hadith Recommendations | NOT IMPLEMENTED BY DESIGN |
| Hadith Source / License | PENDING — Phase 9B |
| Search Web UI | IMPLEMENTED |
| Search Backend | POSTGRESQL |
| Search Domains | USERS, POSTS, QURAN, DHIKR, HADITH |
| Semantic / AI Search | NOT IMPLEMENTED BY DESIGN |
| External Search Service | NONE |
| Search Personalization | NOT IMPLEMENTED |
| Application Search History | NO SEPARATE RECORD — URL may remain in browser history |
| Notification Preferences | IMPLEMENTED — Dhikr and Prayer types |
| Dhikr Reminder Definitions | IMPLEMENTED — reused W6 management UI |
| Prayer Reminder Schedule | NOT IMPLEMENTED — no backend contract |
| Notification Delivery | NOT IMPLEMENTED — no sender/scheduler/browser push |
| Moderation Web UI | IMPLEMENTED |
| Moderation Capability Discovery | IMPLEMENTED — fail-closed, PostgreSQL `user_roles` |
| Report Queue and Review | IMPLEMENTED |
| Moderation Assignment Ownership | IMPLEMENTED — server `isAssignedToCurrentActor` |
| Post Remove / Restore | IMPLEMENTED |
| User Suspend / Reactivate | IMPLEMENTED — stable application-user ID |
| Moderation Audit UI | IMPLEMENTED — ADMIN-only |
| Role Management UI | NOT IMPLEMENTED |
| Automatic / AI Moderation | NOT IMPLEMENTED |

`apps/web` Next.js App Router ve TypeScript kullanır. Development server `pnpm dev:web` ile `http://localhost:3001` üzerinde açılır. W2 Firebase Web Auth ve application-user lifecycle bağlantısını, W3 ise timeline, explore, bookmarks, post oluşturma, like/bookmark ve doğrudan görsel yükleme akışını sağlar. Quran, Dhikr ve Prayer/Qibla route'ları gerçek domain API'lerini kullanır. `/dev/design-system` geliştirme vitrinidir ve ana navigasyonda yayınlanmaz.

Quran okuma konumu yalnız kullanıcının ayet üzerindeki “Burada kaldım” eylemiyle güncellenir; scroll sırasında mutation gönderilmez. Continue Reading gerçek kaydedilmiş sure/ayet konumuna `/quran?surah=N&ayah=N` ile gider. Quran bookmark'ları current authenticated actor'a aittir, cursor sayfaları deduplicate edilerek yüklenir ve mutation sırasında ayet başına tek istek çalışır. Canonical Arabic okuma, progress/bookmark/audio alt istekleri başarısız olsa da kullanılabilir kalır.

Quran audio API ve oynatılabilir backend `playbackUrl` sözleşmesi entegredir. Local production-baseline tablolarında reciter, source ve track bulunmadığından arayüz dürüst unavailable durumu gösterir; gerçek track dönmedikçe player veya URL üretilmez. Translation/meal doğrulanmış dataset olmadığı için kapalıdır. Audio kaynak ve kullanım hakları Phase 10B kapsamında beklemektedir.

Dhikr route'u gerçek verified catalog, personalized progress, private custom content, personal goals, verified routines ve reminder-definition API'lerini kullanır. Sayaç her kullanıcı eylemi için ayrı UUID üretir, hızlı tıklamaları sırayla gönderir ve başarısız aynı logical action retry'ında UUID'yi değiştirmez. Optimistic sayı, pending işlem etiketiyle persisted durumdan ayrılır. Reminder günleri Monday bit 0–Sunday bit 6 sırasıyla merkezi helper üzerinden normalize edilir ve browser IANA timezone başlangıç değeri kullanılır. Gerçek push sender/scheduler bulunmadığından reminder kaydı delivery garantisi vermez.

Dhikr içerik modeli şu ayrımı korur: `dhikr identity != routine repetition count != personal goal`. Verified routine tekrarları yalnız rutin detayında; kullanıcı hedefleri yalnız “Kişisel hedef” etiketiyle gösterilir. Custom kullanıcı metni “Kişisel” olarak ayrılır ve verified kaynak iddiası taşımaz. Gamification, streak, reward claim ve yeni dini içerik W6 kapsamında yoktur.

Backend reset sözleşmesi API istemcisinde desteklenir; W6 arayüzünde reset eylemi bilinçli olarak sunulmaz. Rutin oturumu/progress persistence için backend sözleşmesi bulunmadığından arayüz completion kaydı varmış gibi davranmaz.

Prayer/Qibla route'u konum iznini yalnız açık kullanıcı eylemiyle ister ve koordinatları browser storage, URL route state veya loglara yazmaz. Yerel takvim tarihi ve browser IANA timezone günlük/range isteklerinde kullanılır. Qibla değeri backend'in gerçek great-circle hesabından gelir ve sabit bearing olarak sunulur; canlı cihaz pusulası iddiası yoktur. Diyanet adapter'ı Phase 8B resmi erişimini beklediği için prayer-time istekleri kontrollü unavailable durumu gösterir; statik veya üçüncü taraf fallback üretilmez.

Hadith route'u collection, book, topic, source-aware list/detail ve private bookmark-list endpointlerini gerçek backend sözleşmesiyle kullanır. Local dataset boş olduğunda bağlantı hatası yerine kaynak/lisans bekleyen dürüst unavailable durumu gösterilir. Orijinal metin ve çeviri yalnız response içinde bulunduğunda düz metin olarak render edilir; grading, açıklama, öneri veya çeviri üretilmez. Bookmark add/remove endpointleri mevcut olsa da public Hadith response DTO mutation için gereken internal Hadith ID'yi sunmadığından W8 mutation UI açılmaz.

Search route'u mevcut PostgreSQL `GET /v1/search` sözleşmesini kullanır ve USERS, POSTS, QURAN, DHIKR ve HADITH sonuçlarını backend sıralamasını değiştirmeden gruplar. Sorgu yalnız explicit submit ile gönderilir ve reload/back-forward desteği için URL'de tutulur; bu nedenle browser history'de doğal olarak kalabilir. Uygulama ayrıca bir search-history kaydı oluşturmaz, browser storage'a yazmaz ve analytics eklemez. Backend yalnız `hasMore` sağlar; cursor/offset sağlamadığından web limiti 5'ten sözleşmenin üst sınırı 20'ye genişletir ve bundan sonra ek sayfa varmış gibi davranmaz. Dini sonuçlar yalnız backend retrieval çıktısıdır; çeviri, yorum, grading veya öneri üretilmez. Hadith dataset boş olduğu sürece Hadith bölümü doğal olarak sonuç döndürmez.

Settings route'u mevcut notification preference sözleşmesini kullanır. `DHIKR_REMINDER` ve `PRAYER_REMINDER` değerleri backend'in döndürdüğü etkin durumla gösterilir ve yalnız explicit switch değişikliğiyle kaydedilir. Hızlı ardışık değişiklikler tercih türü başına sıraya alınır; son kullanıcı niyeti korunur ve son kayıt başarısız olursa görünüm doğrulanmış değere geri döner. W6 zikir hatırlatma CRUD'ı `/dhikr` altında tek yönetim noktası olarak kalır. Tercih kaydı, hatırlatma tanımı ve gerçek bildirim teslimatı ayrı kavramlardır; sender, scheduler ve browser push bulunmadığından web teslimat iddiası taşımaz.

Moderation route'u ayrı bir admin dashboard'u yerine mevcut tasarım dili içinde queue/detail çalışma alanı sunar. Kuyruk backend'in status, target type ve reason filtrelerini ve opaque cursor pagination sözleşmesini kullanır. Yetkili navigasyon ve `/moderation` erişimi yalnız fail-closed `GET /v1/me/moderation-capabilities` sonucuyla açılır; rol kaynağı PostgreSQL `user_roles` tablosudur ve public `accountType` yetki sağlamaz. Assignment aksiyonları yalnız server-computed `isAssignedToCurrentActor` ile görünür. Claim/release ve resolve/reject backend'in authoritative sonucuyla yenilenir; report finalization post/user aksiyonlarından bağımsızdır. USER hedef aksiyonları profile veya username yerine stabil application-user `targetId` değerini kullanır. Denetim geçmişi read-only ve yalnız ADMIN capability'sine açıktır. Rol yönetimi, otomatik moderasyon ve AI moderasyonu uygulanmamıştır. Local `user_roles` boşsa authorized browser smoke manuel/bloklu olarak raporlanır; test amacıyla rol seed veya auth bypass oluşturulmaz.

Public okuma deneyimi ilk açılışta zorunlu kimlik oluşturmaz. Anonymous Firebase oturumu yalnız kullanıcı açıkça misafir devam etmek istediğinde oluşturulur ve local Firebase persistence ile restore edilir. Giriş/çıkış sonrası yeni anonymous UID otomatik üretilmez.

Backend feed ve explore endpointleri doğrulanmış Firebase identity istediği için unauthenticated web ziyaretçisi otomatik guest yapılmaz; açık bir devam/giriş durumu görür. Authenticated GUEST timeline ve explore okuyabilir. Create, like, bookmark, bookmarks listesi ve media upload server-side REGISTERED kurallarıyla korunur.

## Web roadmap

- W2: Firebase Auth + Guest Lifecycle — implemented
- W3: Feed & Social API Integration — implemented
- W4: Profiles + Follow/Block/Report — implemented
- W5A: Quran Reading Foundation — implemented
- W5B: Quran progress, bookmarks, continue reading and audio availability — implemented
- W6: Dhikr Web Integration — implemented
- W7: Prayer Times + Qibla — implemented; real provider external access pending
- W8: Hadith Web Integration — implemented; dataset/source-license pending
- W9: Search Web Integration — implemented
- W10: Notification Preferences / Reminder UI — implemented; delivery deferred
- W11: Moderation/Admin UI — implemented
- W12: Responsive QA / Polish

W12 QA matrisi, browser viewport kapsamı, erişilebilir dialog/navigation davranışı ve kalan manuel kontroller için [web-qa.md](./web-qa.md) kaynaktır. Responsive polish mobil safe-area padding'ini, mobile navigation active-state semantiğini ve destructive confirmation görsel hiyerarşisini korur; yeni business capability veya fake runtime veri eklemez.

Backend backlog korunur: Phase 8B Diyanet external access, Phase 9B verified/licensed hadith dataset, Phase 10B Quran audio source/rights ve Phase 11B real FCM delivery/scheduler tamamlanmadan web bu yetenekleri çalışıyor gibi göstermez.
