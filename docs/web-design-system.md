# İslam Sevgisi Web Design System v1

## Product character

İslam Sevgisi sakin, modern ve güvenilir bir dijital alan olarak tasarlanır. Görsel dil yaklaşık yüzde 60 minimal/contemporary, yüzde 40 warm/spiritual dengededir. Geleneksel dini portal, gürültülü sosyal ağ, SaaS dashboard veya abonelik wellness uygulaması görünümünden kaçınılır.

## Color tokens

Light theme kaynağı `apps/web/src/app/globals.css` içindeki CSS değişkenleridir. Ana arka plan `#F7F6F2`, kart yüzeyi `#FFFFFF`, yumuşak yüzey `#F1F3EF`, primary `#3F6B59`, primary-soft `#E7EFEA`, metinler `#1E2924`/`#68736D`, border `#E2E6E2` ve kontrollü gold vurgu `#B99B5F` değerlerini kullanır. Green büyük yüzeyleri kaplamaz; gold CTA değildir.

## Typography

UI ve gövde metni `next/font` üzerinden Geist kullanır. Başlıklar 28–34 px, section başlıkları 20–22 px, body 15–16 px, secondary 13–14 px ve caption 11–12 px ölçeğindedir. Satır aralıkları uzun okumayı destekler.

### Arabic typography

Yalnız Arapça içerik kapsayıcıları `dir="rtl"` kullanır. Naskh karakterli sistem font zinciri ayrı `--font-arabic` token’ında tutulur. Quran ve dhikr satırları yüksek line-height ile hareke clipping riskini azaltır. W1 Quran yüzeyi canonical metin veya meal içermez.

## Spacing, radius, and shadow

Spacing ölçeği 4, 8, 12, 16, 24, 32, 48 ve 64 px’tir. Radius tokenları 8 px small, 12 px control, 14 px card ve 20 px elevated paneldir. Kartlar beyaz yüzey ve ince border ile ayrılır. Shadow yalnız dropdown, dialog, toast ve floating audio player gibi elevated yüzeylerde kullanılır.

## Layout and sidebar

Maksimum uygulama genişliği 1440 px’tir. Desktop shell 248 px sidebar, sayfaya göre 640–700 px ana alan ve 280–310 px optional panel kullanır. Sidebar bölümlü, sabit ve kaydırılabilirdir; active item primary-soft yüzey taşır. Medium ekranlarda sağ panel kalkar, tablet sidebar’ı ikon kolonuna dönüşür, 640 px altında alt mobil navigasyon devreye girer.

## Buttons, cards, and badges

Primary, secondary ve ghost button türleri aynı focus ve disabled dilini paylaşır. Cards ağır shadow kullanmaz. Verified badge primary kimlik göstergesidir; Official badge kontrollü gold ile account type/provenance belirtir. Authorization rolleri public profile bileşenine ait değildir.

## Post card

PostCard avatar, kimlik, zaman, text, optional CSS media placeholder ve erişilebilir action row içerir. Feed ve profile aynı component’i kullanır. W1 aksiyonları network çağrısı yapmaz.

## Quran reading

Quran workspace sosyal panellerden daha geniştir. Continue card, disabled meal/juz state, sağ sure navigasyonu, geniş RTL okuma geometrisi ve disabled bottom audio player bulunur. Gerçek Quran/meal/audio içeriği W5’e bırakılmıştır.

## Dhikr focus

Focus card yüksek whitespace, doğrulanmış repository Arapça metni, açıkça kişisel hedef ve yalnız local ephemeral sayaç içerir. Katalog kartlarında global tekrar sayısı yoktur; routine tekrarları yalnız routine bağlamında temsil edilir. Streak/gamification kullanılmaz.

## Profile

Profile kapaksız, açık editoryal header; avatar, isim, username, bio ve sade takipçi/takip istatistikleri kullanır. Minimal Paylaşımlar/Medya tabları ve ortak PostCard görünümü korunur. Moderator/admin rolleri gösterilmez.

## Loading, empty, and error

Skeleton yumuşak nötr pulse kullanır ve reduced-motion tercihine uyar. Empty state küçük ikon, kısa açıklama ve optional CTA’dan oluşur. Error state teknik detay, stack veya sahte request ID göstermez.

## Responsive principles

1440 px’te tam üç kolon, 1024 px’te ana içerik + compact sidebar, 768 px’te ikon sidebar ve reflow, 390 px’te tek kolon + alt navigation hedeflenir. Right panel ana içeriği sıkıştırmadan önce kaldırılır; kartlar viewport dışına taşmaz.

## Dark mode future

Component renkleri semantic CSS tokenlarından gelir. Gelecekte theme scope altında token değerleri değiştirilerek dark mode eklenebilir; W1 yalnız onaylı light mode’u uygular.
