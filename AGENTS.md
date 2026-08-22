# İslam Sevgisi — Repository Geliştirme Rehberi

Bu dosya repository kökünden itibaren tüm dizinler için geçerlidir. Daha alt bir dizinde ayrıca `AGENTS.md` bulunursa o dosya yalnızca kendi kapsamı için daha özel kurallar tanımlayabilir. Kullanıcının açık talimatları her zaman bu rehberden önceliklidir.

## Proje ve repository yapısı

İslam Sevgisi, pnpm workspace kullanan bir monorepo'dur.

- `apps/api`: Node.js, TypeScript ve NestJS tabanlı backend.
- `apps/mobile`: React Native Android ve iOS uygulaması için ayrılmış alan; henüz uygulama kodu yoktur.
- `apps/web`: Next.js uygulaması için ayrılmış alan; henüz uygulama kodu yoktur.
- `packages/shared`: uygulamalar arasında paylaşılan tip, enum ve sabitler.
- `packages/api-client`: API istemcisi için ayrılmış ortak paket; ileride OpenAPI'den üretim hedeflenir.
- `database/liquibase`: PostgreSQL şemasının changelog ve changeset'leri.
- `docs` ve `infrastructure`: dokümantasyon ve platform altyapısı için ayrılmış alanlar.

Workspace kapsamını veya mevcut paket sınırlarını bir görev gerektirmedikçe değiştirme. Yeni uygulama ya da paketleri kullanıcı istemeden hayata geçirme.

## Backend mimarisi

Backend; NestJS, REST ve Swagger/OpenAPI kullanan bir modular monolith'tir. Domainleri mümkün olduğunca temiz NestJS modül sınırları içinde tut. Bir domainin entity, repository veya iç uygulama ayrıntılarına başka domainlerden doğrudan bağlanmak yerine açık servis/modül sözleşmelerini tercih et. İleride ayrıştırılması gerekebilecek modüller arasında gereksiz sıkı coupling oluşturma; ancak bugün ihtiyaç duyulmayan dağıtık sistem veya enterprise soyutlamaları da ekleme.

Mevcut `user` domaini `users`, `profiles`, `devices` ve `follows` kavramlarını kapsar. Entity, repository ve service ayrımını koru. Domain kuralları arasında Firebase kimliği ile uygulama kullanıcısının ayrılması, kullanıcı-profil ilişkisinin bire bir olması, cihazların kullanıcıya ait olması, takip çiftlerinin benzersiz olması ve kullanıcının kendisini takip edememesi bulunur. Ayrıntılı kolon ve constraint tanımları için mevcut Liquibase changeset'leri ve bunlarla uyumlu TypeORM entity'leri kaynaktır.

Business logic'i controller içine yerleştirme. Controller'ları HTTP uyarlamasıyla, service'leri uygulama/domain davranışıyla, repository'leri veri erişimiyle sınırlı tut. Küçük ve anlaşılır methodlar kullan; sırf katman sayısını artırmak için pass-through abstraction ekleme.

## API kuralları

- API versioning kullanılacaktır. Yeni business endpoint'lerini `/v1/...` altında tasarla ve gerektiğinde NestJS versioning yapılandırmasını bu sözleşmeyle uyumlu biçimde ekle.
- `/health` gibi infrastructure endpoint'lerinin mevcut çalışan convention'ını koru; bunları zorunlu olarak business API prefix'i altına taşıma.
- Request ve response DTO'ları kullan. TypeORM domain entity'lerini doğrudan public response modeli olarak sunmaktan kaçın.
- Gelen veriyi DTO seviyesinde doğrula. Uygulama genelinde validation altyapısı henüz yoksa feature kapsamında gereken en dar ve tutarlı kurulumu yap.
- Swagger dekoratörlerini, response modellerini ve status tanımlarını endpoint davranışıyla birlikte güncel tut. Development ortamındaki mevcut Swagger yolu `/api/docs`'tur.
- HTTP status code'larını semantik anlamlarına uygun seç.
- Mevcut REST yaklaşımını koru; kullanıcı açıkça istemedikçe GraphQL veya farklı bir transport ekleme.

API versioning ve business controller/DTO altyapısı şu anda tam uygulanmış kabul edilmemelidir. Yeni işler bu hedeflere ilerlemeli, fakat unrelated bir görev kapsamında toplu dönüşüm yapılmamalıdır.

## PostgreSQL, TypeORM ve Liquibase

PostgreSQL kalıcı veri deposudur. Runtime database erişimi TypeORM ile yapılır; TypeORM yalnızca ORM'dir.

- `synchronize: false` kesinlikle korunmalıdır.
- `migrationsRun: false` korunmalıdır.
- TypeORM migration sistemi kullanılmamalıdır.
- PostgreSQL şemasının tek source of truth'u Liquibase'tır.
- TypeORM entity metadata'sı, Liquibase tarafından oluşturulan gerçek şemayla uyumlu tutulmalıdır; entity değişikliği tek başına şema değişikliği sayılmaz.

Liquibase YAML changelog'ları `database/liquibase` altında tutulur. Uygulanmış changeset'leri sonradan değiştirme. Her yeni şema değişikliğini yeni, sıralı ve anlamlı kimliğe sahip bir changeset olarak ekle ve master changelog'a dahil et.

Schema tasarımında primary key, foreign key, unique constraint, check constraint ve sorgu ihtiyacına dayalı indexleri açıkça tanımla. Constraint ve index adlarında mevcut naming yaklaşımını (`pk_`, `fk_`, `uq_`, `ck_`, `idx_`) sürdür. Uygulama enumlarının mevcut yaklaşımı PostgreSQL native enum yerine `varchar` ve `CHECK` constraint kullanmaktır; açık bir gereksinim olmadan bunu değiştirme.

Migration içeren bir görev en az `pnpm db:validate` ile doğrulanmadan tamamlanmış sayılmaz. Lokal PostgreSQL ve gerekli erişim mevcutsa `pnpm db:status` çalıştır; uygun ve güvenliyse migration'ı gerçek PostgreSQL üzerinde `pnpm db:migrate` ile uygula. Çalıştırılamayan kontrolleri ve nedenlerini sonuç raporunda açıkça belirt. Rollback veya veri kaybı riski taşıyan işlemleri açık kullanıcı yetkisi olmadan çalıştırma.

## Authentication ve kullanıcı kimliği

Authentication için planlanan sağlayıcı Firebase Authentication'dır. Destek hedefleri guest/anonymous, e-mail, telefon, Google ve Apple'dır. Bu entegrasyon henüz tamamlanmış kabul edilmemelidir; ihtiyaç oluşmadan sahte veya geçici authentication mekanizması ekleme.

Backend kullanıcı şifresi saklamaz. Firebase identity ile PostgreSQL'deki application/domain kullanıcısını ayrı kavramlar olarak ele al. PostgreSQL `users` kaydı uygulama kullanıcısını temsil eder; dış kimlik sağlayıcısına ait kimlik bununla güvenli biçimde eşlenir.

Authentication ve authorization kararlarını server-side uygula. Client'ın gönderdiği user id veya role benzeri güvenlik açısından kritik değerlere körü körüne güvenme. Kullanıcıya ait işlemlerde doğrulanmış authenticated identity'yi esas al.

## Redis ve asenkron altyapı

Redis gelecekte cache, BullMQ, background job ve rate limiting için kullanılabilir. Şu anda optional infrastructure dependency'dir. `REDIS_ENABLED=false` iken API Redis olmadan başlayabilmelidir. Somut bir gereksinim olmadan Redis bağlantısı, BullMQ provider'ı, job worker veya benzeri altyapıları initialize etme.

## Güvenlik

- Secret, token, parola veya credential'ı source code'a yazma.
- `.env` dosyasını commit etme; yalnızca güvenli placeholder içeren `.env.example` sürüm kontrolünde tutulabilir.
- Gerçek secret değerlerini komut çıktısında, logda, hata raporunda veya sonuç özetinde gösterme. İnceleme için gerekmedikçe `.env` içeriğini okuma.
- Mass assignment riskini önlemek için kabul edilen DTO alanlarını açıkça tanımla ve entity'leri request body ile kontrolsüz birleştirme.
- SQL injection'a karşı TypeORM repository/query builder parameterization kullan; dış girdiyi SQL metnine ekleme.
- Yetki kontrolü ve hassas veri filtrelemesini yalnızca client davranışına bırakma.
- Abuse riski taşıyan endpoint'leri ileride rate limiting uygulanabilecek açık sınırlarla tasarla; ihtiyaç oluşmadan Redis bağımlılığı ekleme.

## TypeScript ve kod kalitesi

- Mevcut strict TypeScript yaklaşımını koru. Gereksiz `any`, kontrolsüz type assertion ve tip güvenliğini etkisizleştiren workaround kullanma.
- CommonJS derleme hedefi ve paketlerin gerçek export biçimleriyle uyumlu import kullan; yalnızca `allowSyntheticDefaultImports` seçeneğinin runtime interop sağladığını varsayma.
- Mevcut naming, dosya yerleşimi, format ve lint convention'larına uy.
- Separation of concerns ve YAGNI prensiplerini gözet. Henüz gerekmeyen adapter, base class, event bus, generic repository veya enterprise pattern ekleme.
- Yeni dependency eklemeden önce mevcut platform veya bağımlılıklarla çözülemeyeceğini doğrula. Gereksiz dependency ve config değişikliğinden kaçın.
- İlgisiz kodu refactor etme ve çalışan kodu yalnızca farklı bir yaklaşımı tercih ettiğin için yeniden yazma.

## Test ve doğrulama

Her feature ile birlikte davranışın riskine uygun testleri oluştur veya güncelle. Unit testlerin yanında database, module wiring veya HTTP davranışını etkileyen işlerde ilgili integration/runtime kontrolünü de yap.

Bir kod görevi tamamlanmadan mümkün olduğunca repository kökünden şu sırayı çalıştır:

1. `pnpm build`
2. `pnpm lint`
3. `pnpm test`
4. Değişiklikle ilgili integration veya runtime testi

Database değişikliği varsa bunlara ek olarak Liquibase validate, status ve uygun olduğunda gerçek migration execution kontrolü yap. Başarısız veya çalıştırılamayan bir kontrolü gizleme; nedenini ve etkisini sonuç raporunda belirt. Bir testin neden başarısız olduğunu araştırmadan işi tamamlanmış sayma.

## Genel geliştirme akışı

Yeni bir feature geliştirirken kapsamın gerektirdiği ölçüde şu akışı izle:

1. Mevcut domaini, kodu, testleri ve ilgili dokümantasyonu incele.
2. Gereksinimi ve güvenlik sınırlarını modelle.
3. Database değişikliği gerekiyorsa yeni Liquibase changeset oluştur.
4. Entity, DTO, repository, service ve controller katmanlarından gerekenleri uygula.
5. Swagger/OpenAPI tanımlarını güncelle.
6. Testleri oluştur veya güncelle.
7. Build, lint ve testleri çalıştır.
8. Gerekiyorsa Liquibase validate, status ve migration execution çalıştır.
9. API davranışını runtime olarak doğrula.
10. Değişiklikleri ve doğrulama sonuçlarını raporla.

Bu sıra mekanik bir zorunluluk değildir; görevin kapsamına uymayan adımları ek iş üretmek için uygulama. Ancak atlanan ilgili doğrulamaları raporla.

## Scope ve değişiklik disiplini

Yalnızca talep edilen feature veya düzeltme için gerekli dosyaları değiştir. İlgisiz dosyaları yeniden biçimlendirme, taşımama veya refactor etme. Gelecekte kullanılabilecek özellikleri kullanıcı istemeden implement etme. Mevcut yerel ve uncommitted kullanıcı değişikliklerini koru; bunları geri alma veya üzerine yazma.

Koddan kolayca anlaşılan ayrıntılarla dokümantasyonu şişirme. Önemli mimari karar, public API sözleşmesi veya local development davranışı değiştiğinde README ya da ilgili `docs` içeriğini güncelle.

## Git kuralları

- Mevcut Git remote yapılandırmasına dokunma.
- Kullanıcı açıkça istemedikçe commit oluşturma.
- Kendiliğinden push yapma.
- Kullanıcının ilgisiz değişikliklerini geri alma, stash'leme veya silme.
- Destructive Git komutlarını açık yetki olmadan kullanma.
