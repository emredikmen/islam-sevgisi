# İslam Sevgisi

İslam Sevgisi ürün ailesinin pnpm tabanlı monorepo'su. Bugün NestJS API ve yerel altyapıyı içerir; React Native mobil ve Next.js web uygulamaları için workspace alanları ayrılmıştır.

## Mimari

- `apps/api`: NestJS, REST, Swagger ve runtime ORM olarak TypeORM
- `apps/mobile`: ileride oluşturulacak React Native uygulaması
- `apps/web`: ileride oluşturulacak Next.js uygulaması
- `packages/shared`: uygulamalar arasında paylaşılabilen enum, tip ve sabitler
- `packages/api-client`: ileride OpenAPI'den üretilecek TypeScript istemci
- `database/liquibase`: PostgreSQL şemasının tek source of truth'u
- `infrastructure` ve `docs`: platform yapılandırmaları ve mimari dokümanlar

API; kullanıcı, profil, cihaz ve takip modellerini tek bir user domain modülünde entity, repository ve service katmanlarına ayırır. Şimdilik gereksiz CRUD endpoint'leri yoktur. Kimlik doğrulama ileride Firebase Authentication ile yapılacak; backend parola saklamayacaktır.

## Ön koşullar

- Node.js 22+
- pnpm 10+
- Docker Desktop / Docker Compose

Host üzerinde PostgreSQL, Redis, Java veya Liquibase kurulması gerekmez.

## Yerel geliştirme

```bash
copy .env.example .env
pnpm install
pnpm db:up
pnpm db:validate
pnpm db:migrate
pnpm dev:api
```

API varsayılan olarak `http://localhost:3000`, health endpoint'i `GET /health`, development Swagger arayüzü `http://localhost:3000/api/docs` adresindedir. Varsayılan 5432 veya 6379 host portu doluysa `.env` içindeki `POSTGRES_HOST_PORT` veya `REDIS_HOST_PORT` değiştirilebilir. API hosttan çalıştığı için `POSTGRES_PORT` ve `REDIS_PORT` değerleri de aynı host portlarına ayarlanmalıdır.

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `pnpm dev:api` | API'yi watch modunda çalıştırır |
| `pnpm build` | Tüm workspace paketlerini derler |
| `pnpm lint` | Tüm workspace paketlerini lint eder |
| `pnpm test` | Tüm testleri çalıştırır |
| `pnpm db:up` | PostgreSQL ve Redis'i başlatır |
| `pnpm db:down` | Container'ları durdurur; named volume'ları korur |
| `pnpm db:validate` | Changelog'u Docker içindeki Liquibase ile doğrular |
| `pnpm db:migrate` | Bekleyen Liquibase changeset'lerini uygular |

## Veritabanı kararları

Liquibase şemanın tek source of truth'udur. TypeORM `synchronize: false` ve `migrationsRun: false` ile yalnızca runtime ORM olarak çalışır; TypeORM migration sistemi kullanılmaz.

Uygulama enum'ları PostgreSQL native enum yerine `varchar` kolonlar ve `CHECK` constraint'leriyle tutulur. Böylece yeni değer ekleme, eski değeri dönüştürme ve rollback senaryoları özel enum tiplerinin yaşam döngüsüne bağlanmaz; her değişiklik açık bir Liquibase changeset'i olur.

Uygulanmış changeset dosyaları sonradan değiştirilmemelidir. Her şema değişikliği yeni, sıralı ve değişmez bir changelog dosyası olarak eklenmelidir.

PostgreSQL ve Redis verileri Docker named volume'larında saklanır. `docker compose down` veriyi silmez; volume'ların ayrıca silinmesi veri kaybına yol açar.
