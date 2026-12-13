# Muhammed Emin Balcı

MB Model 06 adını verdiğim osiloskobun büyük düğmesiyle yıllar arasında gezebilirsin. Küçük düğmeler yüksekliği ve hızı değiştirir. Ekrana dokunduğunda Yılan açılır. GitHub Pages için derleme gerektirmeyen HTML, CSS ve JavaScript ile hazırlandı. Eski HTML adresleri yeni sayfadaki karşılıklarına yönlenir.

## Yerel geliştirme

Depo kökünde `python -m http.server 8000` çalıştırıp [ana sayfayı](http://localhost:8000/) veya [düzenleyiciyi](http://localhost:8000/admin/) aç. JSON ve modüller HTTP üzerinden okunur. Tarayıcıda doğrudan dosyayı açmak yeterli olmaz.

- `profil.json` tüm düzenlenebilir içeriği taşır. Zaman çizelgesinde yıllar artan sırada olmalıdır. Son durak profil bilgilerinden oluşur.
- `assets/app.js` zaman çizelgesini, sekmeleri ve proje pencerelerini yönetir. Metinler HTML olarak çalıştırılmaz. Proje adreslerinde HTTPS kullanılır.
- `assets/instrument.js` osiloskop ekranını Canvas 2D ile çizer. Ekran görünmediğinde çizim durur. Hareket azaltma tercihiyle ekran sabit başlar. Oyun kodu yalnızca ekran açıldığında yüklenir.
- `assets/sound.js` yalnızca kullanıcı ortam sesini açtığında yüklenir.
- `assets/demo.js` ve `assets/samples.js` proje örneklerini çalıştırır. Kayıp Eşya için kullanıcı metin benzerliğini seçer. FZD yalnızca iki örnek katalog satırını karşılaştırır. GEZENTİ örneği durakları sırayla bağlar. Bu örnekler gerçek bir mağazaya, modele veya rota servisine bağlanmaz.
- `assets/cv.js` PDF'yi tarayıcıda, güncel veriden oluşturur. PDF kitaplığı ve gömülü yazı tipleri indirme sırasında alınır.

## Düzenleme ve yayın

1. Site adresinin sonuna `/admin/` ekle. Profil, deneyim, eğitim, beceri, sertifika, zaman akışı ve proje kayıtlarını düzenle. İlk üç proje sayfada açıkça görünür. Diğerlerine arşivden ulaşılır. Örnek türünü projeye göre seç veya “Yalnızca metin” olarak bırak.
2. Taslak bu tarayıcıdaki yerel depolamada tutulur. Önizle düğmesi aynı cihazda ayrı sekme açar. Taslağı taşımak için **Yedek indir** ve diğer cihazda **Yedek yükle** kullan. Yedek, yayınlandığında herkese açık olacak bilgileri içermelidir.
3. Önizleme sunucuları ve yerel kurulumda uzaktan yazma kapalıdır. Panelin arayüzü statik dosyadır. Düzenleyiciyi gören bir ziyaretçi yalnızca kendi yerel kopyasını değiştirebilir.
4. Bu sürüm main dalına alındıktan sonra asıl yayın adresi [GitHub Pages yönetim paneli](https://mebalci.github.io/Kisisel-Profil/admin/) olur. GitHub'da yalnızca **Mebalci/Kisisel-Profil** deposuna erişen, kısa süreli bir [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new) için **Contents** yetkisini **Read and write** olarak ayarla. Yayınlama penceresine gir. Anahtar dosyaya, tarayıcı depolamasına veya URL'ye yazılmaz. Paneli başka sayfa içine gömmeden aç. Anahtarı paylaşma.
5. Gönderim GitHub'daki son içerikle taslağın temel sürümünü karşılaştırır. Uyuşmazlıkta yazma durur. Yedek al, güncel veriyi yükle ve farkları karşılaştır. Başarılı gönderim yalnızca `profil.json` için bir commit oluşturur. Pages durumunu GitHub Actions'dan kontrol et.
6. Anahtar kullanmadan yayınlamak için yedeği inceleyip `profil.json` dosyasını GitHub üzerinden güncelle. Eski bir sürüme dönmek için dosya geçmişinden önceki içeriği geri yükleyebilirsin.

## Doğrulama

Node.js 22.13+ veya 24 ile `node --test tests/*.mjs` çalıştır. Testler veri şemasını, güvenli bağlantıları, özel önizleme kısıtını, GitHub sürüm çakışmasını, puanlamayı, ürün seçimini, rota sırasını ve PDF üretimini denetler. Ağ istekleri test içinde taklit edilir.

## Kaynaklar

- Manrope yazı tipi, SIL Open Font License. Lisans metni `assets/OFL.txt` içinde.
- jsPDF 4.2.1, MIT. Dağıtım ve lisans `assets/pdf/` içinde.
- İnteraktif osiloskop için özel üretilmiş temsili gövde görseli `assets/mb06.webp` dosyasındadır.
- Inter ve Caveat, SIL Open Font License. Lisanslar `assets/inter-OFL.txt` ve `assets/hand-OFL.txt` dosyalarındadır.
