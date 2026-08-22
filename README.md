# İslam Sevgisi

İslam Sevgisi ürün ailesinin pnpm tabanlı monorepo'su. NestJS API ve ortak paketleri içerir; React Native mobil ve Next.js web uygulamaları için workspace alanları ayrılmıştır.

## Mimari

- `apps/api`: NestJS, REST, Swagger ve runtime ORM olarak TypeORM
- `apps/mobile`: ileride oluşturulacak React Native uygulaması
- `apps/web`: ileride oluşturulacak Next.js uygulaması
- `packages/shared`: uygulamalar arasında paylaşılabilen enum, tip ve sabitler
- `packages/api-client`: ileride OpenAPI'den üretilecek TypeScript istemci
- `database/liquibase`: PostgreSQL şemasının tek source of truth'u
- `infrastructure` ve `docs`: platform yapılandırmaları ve mimari dokümanlar

API; kullanıcı, profil, cihaz ve takip modellerini user domain modülünde entity, repository ve service katmanlarına ayırır. Kimlik doğrulama ileride Firebase Authentication ile yapılacak; backend hiçbir zaman kullanıcı parolası saklamayacaktır.

## Windows ön koşulları

- Git
- Node.js 22 veya üzeri
- pnpm 10 veya üzeri
- Native PostgreSQL kurulumu ve çalışan Windows service
- Java 17 veya üzeri
- PATH üzerinde erişilebilen Liquibase CLI

Lokal geliştirme Docker gerektirmez. Java, PostgreSQL ve Liquibase işletim sistemi seviyesinde geliştirici tarafından kurulmalıdır.

## Lokal geliştirme

1. Repository'yi klonlayıp proje dizinine geçin.

   ```powershell
   git clone <repository-url>
   cd islam-sevgisi
   ```

2. Bağımlılıkları kurun.

   ```powershell
   pnpm install
   ```

3. Örnek environment dosyasını kopyalayıp gerçek lokal bilgilerinizi girin. `.env` Git'e eklenmez.

   ```powershell
   Copy-Item .env.example .env
   ```

4. PostgreSQL üzerinde `islam_sevgisi` veritabanını oluşturun. Örneğin `createdb` PATH üzerindeyse:

   ```powershell
   createdb -U postgres islam_sevgisi
   ```

5. Changelog'u doğrulayın ve migration'ları uygulayın.

   ```powershell
   pnpm db:validate
   pnpm db:migrate
   pnpm db:status
   ```

6. API'yi başlatın.

   ```powershell
   pnpm dev:api
   ```

7. `http://localhost:3000/health` ve development ortamında `http://localhost:3000/api/docs` adreslerini kontrol edin.

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `pnpm dev:api` | API'yi watch modunda çalıştırır |
| `pnpm build` | Tüm workspace paketlerini derler |
| `pnpm lint` | Tüm workspace paketlerini lint eder |
| `pnpm test` | Tüm testleri çalıştırır |
| `pnpm db:validate` | Native Liquibase CLI ile changelog'u doğrular |
| `pnpm db:migrate` | Bekleyen Liquibase changeset'lerini uygular |
| `pnpm db:status` | Changeset durumunu ayrıntılı gösterir |
| `pnpm db:rollback` | Son changeset'i geri almayı dener; production verisinde kullanmadan önce rollback desteğini kontrol edin |

Liquibase komut runner'ı `.env` içindeki `DB_*` değerlerini Liquibase environment değişkenlerine aktarır. Parola komut satırı argümanlarında veya repository dosyalarında tutulmaz.

## PostgreSQL ve Liquibase kararları

Liquibase şemanın tek source of truth'udur. TypeORM `synchronize: false` ve `migrationsRun: false` ile yalnızca runtime ORM olarak çalışır; TypeORM migration sistemi kullanılmaz.

Uygulama enum'ları PostgreSQL native enum yerine `varchar` kolonlar ve `CHECK` constraint'leriyle tutulur. Böylece enum değişiklikleri özel PostgreSQL tiplerinin yaşam döngüsüne bağlanmaz.

Uygulanmış changeset dosyaları sonradan değiştirilmemelidir. Her şema değişikliği yeni, sıralı ve değişmez bir changelog dosyası olarak eklenmelidir.

## Redis

Redis; ileride cache, BullMQ, background job ve rate limiting için kullanılacaktır. Şu anda aktif bir Redis/BullMQ provider'ı initialize edilmez ve API başlangıcı Redis bağlantısı beklemez. Lokal varsayılan `REDIS_ENABLED=false` değeridir; Redis kurulumu şu aşamada zorunlu değildir.

## Firebase Authentication

Backend Firebase Authentication desteği lokal geliştirmede varsayılan olarak `FIREBASE_ENABLED=false` ile kapalıdır. Entegrasyonu aktif etmek için ileride bir Firebase Console projesi gerekecektir. Service account credential dosyası repository dışında tutulmalı ve local ortamda `GOOGLE_APPLICATION_CREDENTIALS` üzerinden Google Application Default Credentials mekanizmasına verilmelidir; gerçek credential veya private key repository dosyalarına eklenmemelidir. İsteğe bağlı, secret olmayan proje kimliği `FIREBASE_PROJECT_ID` ile belirtilebilir.
