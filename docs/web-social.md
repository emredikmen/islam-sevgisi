# Web social integration

W3, mevcut Firebase Bearer oturumunu ve backend social sözleşmesini değiştirmeden web feed'e bağlar.

## Endpoints and pagination

- Timeline: `GET /v1/feed`
- Explore: `GET /v1/explore/posts`
- Bookmarks: `GET /v1/me/bookmarks`
- Create: `POST /v1/posts`
- Like/bookmark: `POST` ve `DELETE /v1/posts/:postId/{like|bookmark}`

Listeler `limit=20` ve backend tarafından üretilen opaque `cursor` kullanır. Cursor frontend tarafından çözülmez. Sonraki sayfalar post id üzerinden deduplicate edilir.

## Authentication and state

Feed endpointleri Firebase authentication gerektirir. Web public route açılışında otomatik anonymous identity üretmez; unauthenticated kullanıcıya explicit guest/login akışı sunar. GUEST timeline/explore okuyabilir. Yazma işlemleri W2 registered-action gate üzerinden geçirilir; nihai yetkilendirme backend'dedir.

Post DTO'ları merkezi social API katmanında güvenli view model'e çevrilir. Like ve bookmark tek in-flight işlemle optimistic güncellenir ve hata halinde geri alınır. Post create pessimistic çalışır; draft yalnız başarılı response sonrasında temizlenir.

## Media

Composer JPEG, PNG ve WebP için mevcut protokolü kullanır:

1. API'den upload intent ve kısa ömürlü presigned PUT alınır.
2. Binary doğrudan object storage'a gönderilir; API body üzerinden geçirilmez.
3. Upload API ile tamamlanır.
4. READY upload id post create requestine eklenir.

Upload başarısızlığında unattached intent best-effort abort edilir. Presigned URL persist veya log edilmez; storage credentials browser'a verilmez. Backend type ve size açısından source of truth'tur.

## Rendering and errors

User content React plain-text escaping ile ve satır sonları korunarak render edilir; raw HTML veya linkification yoktur. Backend'in döndürdüğü IMAGE ve VIDEO media URL'leri responsive gösterilir. 401, 403, 429 ve 5xx mesajları merkezi W2 API client tarafından ayrıştırılır; request id varsa güvenli retry bağlamında gösterilir.

## Profiles, relationships and reports

W4 public profil, profil postları, followers/following cursor listeleri, follow/unfollow, block/unblock ve user/post report sözleşmelerini mevcut Firebase Bearer oturumuna bağlar. Profil postları feed ile aynı merkezi post projection ve `PostCard` kullanır. Backend ayrı bir media listesi sunmadığı için profil Medya sekmesi veri varmış gibi davranmaz ve devre dışı gösterilir.

Follow/unfollow tek in-flight işlemle optimistic uygulanır; hata halinde durum ve follower sayısı geri alınır. Block işlemi açık onay ister. Başarılı block sonrası karşılıklı follow temizliğinin ve görünürlük kararının source of truth'u backend'dir. Her iki yöndeki block nedeniyle backend'in verdiği 404, hangi tarafın engellediğini açığa çıkarmayan nötr unavailable durumu olarak gösterilir.

Report nedeni backend enum sözleşmesindeki değerlerden seçilir; user ve post report aynı diyalogu paylaşır. Bildirmek otomatik engelleme yapmaz. `accountType` yalnız public profil rozeti üretir; moderator/admin rolü değildir ve authorization amacıyla kullanılmaz.
