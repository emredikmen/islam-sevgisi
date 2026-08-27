# Web application status

## W4 status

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
| Static Quran Reference | IMPLEMENTED |
| Static Dhikr Reference | IMPLEMENTED |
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
| Other Domain API Integration | NOT IMPLEMENTED |
| Feed Mutations | IMPLEMENTED |
| Quran API Integration | IMPLEMENTED |
| Quran Surah List | IMPLEMENTED |
| Quran Reading | IMPLEMENTED |
| Canonical Arabic | IMPLEMENTED |
| Tanzil Attribution | IMPLEMENTED |
| Translation / Meal | DEFERRED — no verified dataset |
| Quran Progress | DEFERRED — W5B |
| Quran Bookmarks | DEFERRED — W5B |
| Quran Audio | DEFERRED — W5B / production tracks unavailable |
| Juz Navigation | DEFERRED |
| Dhikr API Integration | NOT IMPLEMENTED |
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
| Prayer Times Integration | NOT IMPLEMENTED |
| Hadith Integration | NOT IMPLEMENTED |
| Search Integration | NOT IMPLEMENTED |
| Admin UI | NOT IMPLEMENTED |

`apps/web` Next.js App Router ve TypeScript kullanır. Development server `pnpm dev:web` ile `http://localhost:3001` üzerinde açılır. W2 Firebase Web Auth ve application-user lifecycle bağlantısını, W3 ise timeline, explore, bookmarks, post oluşturma, like/bookmark ve doğrudan görsel yükleme akışını sağlar. Quran, Dhikr ve diğer domainlerin W1 presentation fixture’ları henüz domain API çağrısı yapmaz. `/dev/design-system` geliştirme vitrinidir ve ana navigasyonda yayınlanmaz.

Public okuma deneyimi ilk açılışta zorunlu kimlik oluşturmaz. Anonymous Firebase oturumu yalnız kullanıcı açıkça misafir devam etmek istediğinde oluşturulur ve local Firebase persistence ile restore edilir. Giriş/çıkış sonrası yeni anonymous UID otomatik üretilmez.

Backend feed ve explore endpointleri doğrulanmış Firebase identity istediği için unauthenticated web ziyaretçisi otomatik guest yapılmaz; açık bir devam/giriş durumu görür. Authenticated GUEST timeline ve explore okuyabilir. Create, like, bookmark, bookmarks listesi ve media upload server-side REGISTERED kurallarıyla korunur.

## Web roadmap

- W2: Firebase Auth + Guest Lifecycle — implemented
- W3: Feed & Social API Integration — implemented
- W4: Profiles + Follow/Block/Report — implemented
- W5A: Quran Reading Foundation — implemented
- W5B: Quran progress, bookmarks and later verified capabilities
- W6: Dhikr
- W7: Prayer Times + Qibla
- W8: Hadith UI
- W9: Search
- W10: Notification Preferences / Reminder UI
- W11: Moderation/Admin UI
- W12: Responsive QA / Polish

Backend backlog korunur: Phase 8B Diyanet external access, Phase 9B verified/licensed hadith dataset, Phase 10B Quran audio source/rights ve Phase 11B real FCM delivery/scheduler tamamlanmadan web bu yetenekleri çalışıyor gibi göstermez.
