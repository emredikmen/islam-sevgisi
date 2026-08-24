# Web application status

## W1 status

| Capability | Status |
| --- | --- |
| Web Foundation | IMPLEMENTED |
| Design System v1 | IMPLEMENTED |
| App Shell | IMPLEMENTED |
| Static Feed Reference | IMPLEMENTED |
| Static Quran Reference | IMPLEMENTED |
| Static Dhikr Reference | IMPLEMENTED |
| Static Profile Reference | IMPLEMENTED |
| Firebase Auth | NOT IMPLEMENTED — W2 |
| Real API Integration | NOT IMPLEMENTED |
| Feed Mutations | NOT IMPLEMENTED |
| Quran API Integration | NOT IMPLEMENTED |
| Dhikr API Integration | NOT IMPLEMENTED |
| Profile API Integration | NOT IMPLEMENTED |
| Prayer Times Integration | NOT IMPLEMENTED |
| Hadith Integration | NOT IMPLEMENTED |
| Search Integration | NOT IMPLEMENTED |
| Admin UI | NOT IMPLEMENTED |

`apps/web` Next.js App Router ve TypeScript kullanır. Development server `pnpm --filter @islam-sevgisi/web dev` ile `http://localhost:3001` üzerinde açılır. W1 sayfaları yalnız açıkça belirtilen local synthetic presentation fixture’larını kullanır; API veya Firebase çağrısı yapmaz. `/dev/design-system` geçici W1 geliştirme vitrinidir ve ana navigasyonda yayınlanmaz.

## Web roadmap

- W2: Firebase Auth + Guest Lifecycle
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
