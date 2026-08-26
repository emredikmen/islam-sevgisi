# Web application status

## W2 status

| Capability | Status |
| --- | --- |
| Web Foundation | IMPLEMENTED |
| Design System v1 | IMPLEMENTED |
| App Shell | IMPLEMENTED |
| Static Feed Reference | IMPLEMENTED |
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
| Real Feed API | NOT IMPLEMENTED — W3 |
| Other Domain API Integration | NOT IMPLEMENTED |
| Feed Mutations | NOT IMPLEMENTED |
| Quran API Integration | NOT IMPLEMENTED |
| Dhikr API Integration | NOT IMPLEMENTED |
| Profile API Integration | NOT IMPLEMENTED |
| Prayer Times Integration | NOT IMPLEMENTED |
| Hadith Integration | NOT IMPLEMENTED |
| Search Integration | NOT IMPLEMENTED |
| Admin UI | NOT IMPLEMENTED |

`apps/web` Next.js App Router ve TypeScript kullanır. Development server `pnpm dev:web` ile `http://localhost:3001` üzerinde açılır. W2, Firebase Web Auth ve yalnız auth/application-user lifecycle endpointleri için gerçek API bağlantısı kurar. Feed, Quran, Dhikr ve diğer W1 presentation fixture’ları henüz domain API çağrısı yapmaz. `/dev/design-system` geliştirme vitrinidir ve ana navigasyonda yayınlanmaz.

Public okuma deneyimi ilk açılışta zorunlu kimlik oluşturmaz. Anonymous Firebase oturumu yalnız kullanıcı açıkça misafir devam etmek istediğinde oluşturulur ve local Firebase persistence ile restore edilir. Giriş/çıkış sonrası yeni anonymous UID otomatik üretilmez.

## Web roadmap

- W2: Firebase Auth + Guest Lifecycle — implemented
- W3: Feed & Social API Integration
- W4: Profiles + Follow/Block/Report
- W5: Quran
- W6: Dhikr
- W7: Prayer Times + Qibla
- W8: Hadith UI
- W9: Search
- W10: Notification Preferences / Reminder UI
- W11: Moderation/Admin UI
- W12: Responsive QA / Polish

Backend backlog korunur: Phase 8B Diyanet external access, Phase 9B verified/licensed hadith dataset, Phase 10B Quran audio source/rights ve Phase 11B real FCM delivery/scheduler tamamlanmadan web bu yetenekleri çalışıyor gibi göstermez.
