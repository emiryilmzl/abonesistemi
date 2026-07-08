# iyzico Ödeme Altyapısı Entegrasyonu Promptu

Bu prompt, mevcut e-ticaret/otomatik gönderim sistemine **iyzico ödeme altyapısı** entegre ettirmek için Codex'e verilecek master prompt olarak hazırlanmıştır.

---

# Görev: iyzico Ödeme Altyapısı Entegrasyonu

Bu projeye iyzico ödeme altyapısı entegre edilecek.

Sistem bir e-ticaret sitesi gibi çalışıyor. Kullanıcı ürünleri sepete ekliyor. Sepette iki farklı satın alma seçeneği var:

1. Tek seferlik satın alma
2. Otomatik gönderim / abonelik ile satın alma

Amaç, iyzico üzerinden hem normal tek seferlik ödeme almak hem de otomatik gönderim seçen kullanıcılar için kart saklama ve her ay otomatik tahsilat yapılabilecek altyapıyı kurmak.

---

## 1. Genel İş Modeli

Kullanıcı sepete ürün ekler.

Sepette kullanıcıya iki seçenek sunulur:

### A) Tek Seferlik Satın Alma

Kullanıcı ürünü normal şekilde satın alır.

Bu senaryoda:

- Ödeme iyzico üzerinden alınır.
- Kart kaydetmek opsiyoneldir.
- Kullanıcı isterse kartını sonraki alışverişler için kaydedebilir.
- Ödeme başarılı olursa sipariş oluşturulur.
- Sipariş admin paneline düşer.
- Ürün kargoya hazırlanır.
- Bu ödeme tekrar etmez.

### B) Otomatik Gönderim ile Satın Alma

Kullanıcı ürünü otomatik gönderim seçeneğiyle satın alır.

Bu senaryoda:

- İlk ödeme hemen alınır.
- Otomatik gönderim seçildiği için kart bilgisi güvenli şekilde iyzico tarafında saklanır.
- Kart bilgileri bizim veritabanımızda saklanmaz.
- Biz sadece iyzico’dan dönen kart token/cardUserKey/subscriptionReference gibi güvenli referansları saklarız.
- Her ay ilk ödemenin yapıldığı gün otomatik tahsilat yapılır.
- Tahsilat başarılı olursa yeni bir sipariş oluşturulur.
- Sipariş admin paneline “otomatik gönderim yenileme siparişi” olarak düşer.
- Ürün tekrar kargoya verilir.
- Kullanıcı profilinden aboneliği iptal ederse bir sonraki ödeme alınmaz ve gönderim durdurulur.

---

## 2. Önemli Güvenlik Kuralı

Kart bilgileri kesinlikle bizim veritabanımıza kaydedilmeyecek.

Şunlar asla kaydedilmemeli:

- Kart numarası
- CVV
- Son kullanma tarihi
- Kart üzerindeki isim dışında hassas kart verisi

Doğru yapı:

```text
Kullanıcı kart bilgisi girer
↓
iyzico güvenli ödeme/kart saklama işlemini yapar
↓
iyzico bize güvenli bir token veya referans döner
↓
Biz sadece bu referansı saklarız
↓
Sonraki aylık tahsilatlar bu referans üzerinden yapılır
```

PCI-DSS yükünü artıracak hiçbir kart saklama işlemi yapılmamalı.

---

## 3. Ortam Değişkenleri

iyzico API bilgileri `.env` / environment variable üzerinden okunmalı.

Örnek environment değişkenleri:

```env
IYZICO_API_KEY=your_api_key
IYZICO_SECRET_KEY=your_secret_key
IYZICO_BASE_URL=https://sandbox-api.iyzipay.com
IYZICO_CALLBACK_URL=https://YOUR_PUBLIC_TUNNEL_URL/api/payments/iyzico/callback
FRONTEND_URL=http://localhost:5173
```

Geliştirme ortamında sandbox kullanılmalı.

Production için base URL ayrıca ayarlanabilir olmalı.

API key ve secret key hiçbir şekilde frontend tarafına gönderilmemeli.

---

## 4. Backend Tarafında Oluşturulacak Ana Modüller

Aşağıdaki yapıya uygun servisler oluştur:

```text
Payments
├── IyzicoPaymentService
├── PaymentController
├── PaymentRepository
├── SubscriptionPaymentJob
├── PaymentWebhookHandler
```

Eğer projede farklı klasör mimarisi varsa mevcut mimariye uygun şekilde yerleştir.

---

## 5. Veritabanı Modelleri

Gerekli entity/model yapısını oluştur.

### Payment

Ödeme kayıtlarını tutar.

Alanlar:

```text
Id
UserId
OrderId
SubscriptionId nullable
PaymentProvider = "IYZICO"
PaymentType = OneTime / SubscriptionInitial / SubscriptionRenewal
Status = Pending / Success / Failed / Cancelled / Refunded
Amount
Currency
IyzicoPaymentId nullable
IyzicoConversationId
FailureReason nullable
CreatedAt
UpdatedAt
```

### SavedCard

Kayıtlı kart referanslarını tutar.

Kart bilgileri değil, sadece iyzico referansları tutulur.

Alanlar:

```text
Id
UserId
Provider = "IYZICO"
CardUserKey nullable
CardToken nullable
CardAlias nullable
BinNumber nullable
LastFourDigits nullable
CardBrand nullable
IsDefault
CreatedAt
UpdatedAt
```

Kart numarası, CVV ve son kullanma tarihi saklanmayacak.

### Subscription

Otomatik gönderim aboneliklerini tutar.

Alanlar:

```text
Id
UserId
Status = Active / Cancelled / PaymentFailed / Paused
StartDate
NextPaymentDate
CancelledAt nullable
CancelReason nullable
Provider = "IYZICO"
ProviderSubscriptionReference nullable
SavedCardId
TotalAmount
Currency
BillingPeriod = Monthly
CreatedAt
UpdatedAt
```

### SubscriptionItem

Aboneliğe bağlı ürünleri tutar.

Alanlar:

```text
Id
SubscriptionId
ProductId
ProductNameSnapshot
Quantity
UnitPriceSnapshot
DiscountRateSnapshot
FinalUnitPriceSnapshot
CreatedAt
```

Amaç: Ürün fiyatı sonradan değişse bile abonelikte satın alınan fiyat ve indirim geçmişi korunabilsin.

### SubscriptionPaymentAttempt

Her otomatik tahsilat denemesini tutar.

Alanlar:

```text
Id
SubscriptionId
PaymentId nullable
AttemptDate
Status = Pending / Success / Failed
FailureReason nullable
IyzicoPaymentId nullable
RetryCount
CreatedAt
```

---

## 6. Sipariş Modeli ile Bağlantı

Mevcut Order/Sipariş yapısına aşağıdaki alanlar eklenebilir:

```text
PaymentId nullable
SubscriptionId nullable
OrderSource = OneTimeCheckout / SubscriptionInitial / SubscriptionRenewal
PaymentStatus = Pending / Paid / Failed / Refunded
ShippingStatus = Preparing / Shipped / Delivered / Cancelled
```

Tek seferlik ödeme başarılı olursa normal sipariş oluştur.

Otomatik gönderim ilk ödeme başarılı olursa:

- Sipariş oluştur.
- Subscription oluştur.
- SubscriptionItem kayıtlarını oluştur.
- NextPaymentDate değerini ilk ödeme tarihinden 1 ay sonrası yap.

Her aylık yenilemede ödeme başarılı olursa:

- Yeni bir Order oluştur.
- OrderSource = SubscriptionRenewal olarak işaretle.
- Admin paneline bu siparişi gönderilecek ürün olarak düşür.

---

## 7. Checkout Akışı

Frontend sepette kullanıcıya iki seçenek sunmalı:

```text
[ ] Tek seferlik satın al
[ ] Otomatik gönderim ile satın al
```

Otomatik gönderim seçilirse:

- Admin panelden belirlenmiş otomatik gönderim indirimi uygulanmalı.
- Kullanıcıya şu bilgi gösterilmeli:

```text
Bu seçeneği seçtiğinizde ilk ödeme bugün alınır. Sonraki ödemeler her ay aynı gün kayıtlı kartınızdan otomatik olarak tahsil edilir. Aboneliğinizi profil sayfanızdan istediğiniz zaman iptal edebilirsiniz.
```

Tek seferlik ödeme seçilirse:

- Kart kaydetme checkbox’ı opsiyonel gösterilebilir:

```text
[ ] Kartımı sonraki alışverişlerim için kaydet
```

Otomatik gönderim seçilirse:

- Kart saklama zorunludur.
- Kullanıcıya açıkça gösterilmelidir.

---

## 8. Backend API Endpointleri

Aşağıdaki endpointleri oluştur.

### Tek Seferlik Ödeme Başlatma

```http
POST /api/payments/iyzico/checkout/one-time
```

Request:

```json
{
  "cartId": "string",
  "saveCard": true
}
```

Davranış:

- Sepeti doğrula.
- Stok/fiyat/indirim kontrollerini yap.
- iyzico checkout/payment isteği oluştur.
- Payment kaydını Pending oluştur.
- Frontend’e ödeme sayfası/form bilgisi döndür.
- Ödeme başarılı olursa Order oluştur.

---

### Otomatik Gönderim İlk Ödeme Başlatma

```http
POST /api/payments/iyzico/checkout/subscription
```

Request:

```json
{
  "cartId": "string"
}
```

Davranış:

- Sepeti doğrula.
- Otomatik gönderim indirimi uygula.
- Kart saklama zorunlu olacak şekilde iyzico ödeme isteği oluştur.
- Payment kaydını `SubscriptionInitial` olarak Pending oluştur.
- Ödeme başarılı olursa:
  - Order oluştur.
  - SavedCard oluştur veya mevcut kart referansını bağla.
  - Subscription oluştur.
  - SubscriptionItem kayıtlarını oluştur.
  - NextPaymentDate = ödeme tarihi + 1 ay yap.

---

### iyzico Callback / Webhook

```http
GET|POST /api/payments/iyzico/callback
```

Davranış:

- iyzico’dan dönen sonucu doğrula.
- ConversationId veya token ile Pending Payment kaydını bul.
- Ödeme başarılıysa Payment status Success yap.
- Ödeme başarısızsa Failed yap.
- Tek seferlik ödeme ise Order oluştur.
- Otomatik gönderim ilk ödemesi ise Order + Subscription oluştur.
- Aynı callback birden fazla gelirse duplicate order oluşturma.
- Idempotency sağla.

---

### Kayıtlı Kartları Listeleme

```http
GET /api/payments/cards
```

Davranış:

- Kullanıcının kayıtlı kartlarını getir.
- Hassas kart bilgisi gösterme.
- Sadece alias, brand, lastFourDigits gibi güvenli bilgiler göster.

---

### Abonelikleri Listeleme

```http
GET /api/subscriptions/my
```

Davranış:

- Login olan kullanıcının aktif/iptal edilmiş aboneliklerini getir.
- Her abonelikte ürünler, miktarlar, sonraki ödeme tarihi, durum ve toplam tutar görünsün.

---

### Abonelik Detayı

```http
GET /api/subscriptions/{id}
```

Davranış:

- Sadece abonelik sahibi kullanıcı veya admin görebilsin.
- Ürünler, ödeme geçmişi, sonraki ödeme tarihi ve durum bilgisi dönsün.

---

### Abonelik İptal Etme

```http
POST /api/subscriptions/{id}/cancel
```

Request:

```json
{
  "reason": "Kullanıcı isteği"
}
```

Davranış:

- Sadece abonelik sahibi kullanıcı veya admin iptal edebilsin.
- Subscription status Cancelled yap.
- CancelledAt ve CancelReason alanlarını doldur.
- Bir sonraki ödeme alınmamalı.
- Yeni sipariş oluşturulmamalı.
- Kullanıcıya mevcut ödenmiş sipariş iptal edilmeden sadece sonraki dönemlerin durdurulduğu açıkça belirtilmeli.

Önemli:

İptal edilen abonelik için scheduled job ödeme denememeli.

---

### Admin Abonelikleri Listeleme

```http
GET /api/admin/subscriptions
```

Davranış:

- Sadece admin erişebilsin.
- Aktif, iptal, ödeme başarısız, duraklatılmış abonelikleri listeleyebilsin.
- Filtreler:
  - status
  - userId
  - nextPaymentDate
  - productId

---

### Admin Ödeme Geçmişi

```http
GET /api/admin/payments
```

Davranış:

- Sadece admin erişebilsin.
- Tüm ödeme kayıtları listelensin.
- Filtreler:
  - status
  - paymentType
  - userId
  - date range

---

## 9. Aylık Otomatik Tahsilat Job’u

Backend’de scheduled job oluştur.

Bu job günde en az 1 kez çalışmalı.

Örnek mantık:

```text
Her gün çalış
↓
Status = Active olan abonelikleri bul
↓
NextPaymentDate <= bugün olanları seç
↓
Her abonelik için otomatik ödeme dene
↓
Başarılıysa:
    Payment oluştur
    Order oluştur
    NextPaymentDate = NextPaymentDate + 1 ay
    Subscription status Active kalır
Başarısızsa:
    PaymentAttempt Failed kaydet
    Subscription status PaymentFailed yap veya retry politikasına göre beklet
    Kullanıcıya bilgilendirme gönderilecek altyapı bırak
```

Retry politikası:

- İlk deneme başarısız olursa aynı gün tekrar tekrar sonsuz deneme yapma.
- RetryCount tutulmalı.
- Örneğin:
  - 1. başarısız deneme: PaymentFailed
  - 2 gün sonra tekrar denenebilir
  - 3 başarısız denemeden sonra abonelik `PaymentFailed` durumunda kalır
- Bu retry sistemi için temel altyapıyı kur, detaylı mail/SMS entegrasyonunu şimdilik TODO olarak bırak.

İptal edilmiş aboneliklerde ödeme denenmemeli.

---

## 10. Tarih Mantığı

İlk ödeme hangi gün yapıldıysa sonraki ödeme her ay aynı gün alınmalı.

Örnek:

```text
İlk ödeme: 12 Temmuz
Sonraki ödeme: 12 Ağustos
Sonraki ödeme: 12 Eylül
```

Ayın 29, 30, 31 gibi günlerinde ödeme yapıldıysa kısa aylar için güvenli tarih hesaplama yapılmalı.

Örnek:

```text
İlk ödeme: 31 Ocak
Sonraki ödeme: 28 Şubat veya ayın son günü
Sonraki ödeme: 31 Mart
```

Bunu güvenli bir date helper ile çöz.

---

## 11. Frontend Checkout Güncellemesi

Sepet/checkout sayfasında aşağıdaki düzenlemeleri yap.

### Satın Alma Tipi Seçimi

Kullanıcıya ödeme tipi seçtir:

```text
○ Tek Seferlik Satın Al
○ Otomatik Gönderim ile Satın Al
```

Otomatik gönderim seçildiğinde:

- İndirim satırı göster.
- Aylık otomatik tahsilat bilgilendirmesi göster.
- Kart saklama zorunlu açıklaması göster.

Örnek fiyat özeti:

```text
Ara Toplam: 1.000 TL
Otomatik Gönderim İndirimi: -100 TL
Ödenecek Tutar: 900 TL
Sonraki aylık ödeme: 900 TL
```

Tek seferlik seçildiğinde:

- Normal fiyat göster.
- İsteğe bağlı kart kaydet checkbox’ı göster.

---

## 12. Frontend Profil / Abonelik Sayfası

Kullanıcı profilinde “Aboneliklerim” alanı oluştur.

Her abonelik kartında şunlar görünsün:

- Abonelik durumu
- Ürünler
- Toplam tutar
- Sonraki ödeme tarihi
- Teslimat/gönderim bilgisi
- Ödeme geçmişi kısa özeti
- Aboneliği iptal et butonu

İptal butonu:

- Kullanıcıya onay modalı göster.
- Modal metni:

```text
Bu aboneliği iptal ederseniz bir sonraki ödeme alınmayacak ve otomatik gönderim durdurulacaktır. Mevcut ödenmiş siparişler bundan etkilenmez.
```

Onaylarsa:

```http
POST /api/subscriptions/{id}/cancel
```

isteği gönder.

Başarılı olursa abonelik durumu ekranda Cancelled olarak güncellensin.

---

## 13. Admin Panel Güncellemesi

Admin panelde ödeme ve abonelik yönetimi için alanlar oluştur.

### Admin Sipariş Listesi

Siparişlerde kaynak bilgisi görünmeli:

- Tek seferlik sipariş
- Otomatik gönderim ilk siparişi
- Otomatik gönderim yenileme siparişi

### Admin Abonelik Listesi

Kolonlar:

```text
Kullanıcı
Abonelik Durumu
Ürünler
Toplam Tutar
Sonraki Ödeme Tarihi
Son Ödeme Durumu
Oluşturulma Tarihi
İşlemler
```

Admin aboneliği iptal edebilmeli.

### Admin Ödeme Listesi

Kolonlar:

```text
Kullanıcı
Sipariş
Ödeme Tipi
Tutar
Durum
iyzico Payment Id
Tarih
Hata Mesajı
```

---

## 14. Hata Yönetimi

Ödeme sırasında hata olursa kullanıcıya anlaşılır mesaj göster.

Örnekler:

- Ödeme alınamadı. Lütfen kart bilgilerinizi kontrol edin.
- Banka işlemi reddetti.
- Kart saklama işlemi başarısız oldu.
- Abonelik oluşturulamadı. Ödeme alındıysa manuel kontrol gerekir.

Kritik senaryolar:

- Ödeme başarılı ama Order oluşturulamadı.
- Ödeme başarılı ama Subscription oluşturulamadı.
- Callback iki kez geldi.
- Kullanıcı ödeme sayfasından çıktı.
- iyzico geç cevap verdi.
- Aylık tahsilat başarılı ama sipariş oluşturulamadı.

Bu durumlar için transaction ve loglama kullan.

Ödeme başarılı olduktan sonra sipariş/abonelik oluşturma işlemlerinde mümkünse database transaction kullan.

---

## 15. Idempotency ve Güvenlik

Aşağıdaki kurallara dikkat et:

- Aynı ödeme callback’i iki kez gelirse iki sipariş oluşturma.
- Aynı subscription renewal job aynı abonelik için aynı gün iki kez ödeme almasın.
- Payment status zaten Success ise tekrar işleme alma.
- Subscription status Cancelled ise ödeme deneme.
- Kullanıcı sadece kendi aboneliğini görebilsin/iptal edebilsin.
- Admin endpointleri role bazlı korunmalı.
- iyzico API key frontend’e sızdırılmamalı.
- Backend loglarında kart bilgisi yazılmamalı.
- Ödeme endpointleri auth gerektirmeli.
- Fiyat hesaplaması frontend’den gelen değere güvenerek yapılmamalı; backend sepetteki ürünlerden yeniden hesaplamalı.

---

## 16. Test Senaryoları

Aşağıdaki testleri ekle veya manuel test edilebilir hale getir:

### Tek seferlik ödeme

- Kullanıcı tek seferlik ödeme yapar.
- Payment Success olur.
- Order oluşturulur.
- Subscription oluşturulmaz.

### Tek seferlik ödeme + kart kaydetme

- Kullanıcı kart kaydetmeyi seçer.
- Ödeme başarılı olur.
- SavedCard kaydı oluşur.
- Subscription oluşmaz.

### Otomatik gönderim ilk ödeme

- Kullanıcı otomatik gönderim seçer.
- İndirim uygulanır.
- Ödeme başarılı olur.
- Payment oluşur.
- Order oluşur.
- Subscription oluşur.
- SubscriptionItem oluşur.
- NextPaymentDate doğru hesaplanır.

### Aylık otomatik tahsilat

- NextPaymentDate bugün olan aktif abonelik bulunur.
- Kayıtlı kart referansı ile ödeme alınır.
- Başarılı olursa yeni Order oluşur.
- NextPaymentDate 1 ay ileri alınır.

### Abonelik iptali

- Kullanıcı aboneliği iptal eder.
- Subscription Cancelled olur.
- Bir sonraki job’da ödeme denenmez.
- Yeni sipariş oluşturulmaz.

### Başarısız ödeme

- Aylık tahsilat başarısız olur.
- PaymentAttempt Failed kaydedilir.
- Subscription PaymentFailed durumuna alınır veya retry planına göre işaretlenir.
- Kullanıcı/admin bu durumu görebilir.

---

## 17. Uygulama Notları

- iyzico entegrasyonunda resmi SDK veya HTTP client kullanılabilir.
- Proje .NET ise iyzico için uygun NuGet paketi veya doğrudan HTTP client kullanılabilir.
- Proje Node.js ise iyzico npm paketi veya HTTP client kullanılabilir.
- Mevcut backend mimarisi neyse ona uygun servis/repository/controller yapısı kullan.
- Kodları temiz, okunabilir ve sürdürülebilir yaz.
- Kullanılmayan import bırakma.
- Build hatasız çalışmalı.
- Migration gerekiyorsa oluştur.
- Örnek `.env.example` dosyasına iyzico değişkenlerini ekle.
- README’ye kısa kurulum notu ekle.

---

## 18. Ek Uygulama Talimatı

Önce mevcut proje mimarisini analiz et.

Backend dili, auth yapısı, order/cart modelleri ve mevcut admin panel yapısını bozmadan iyzico entegrasyonunu ona göre uygula.

Eksik route/model varsa minimum gerekli şekilde oluştur.

Büyük refactor yapmadan, mevcut çalışan akışı koruyarak ilerle.

---

## 19. Kabul Kriterleri

İş tamamlandığında aşağıdaki davranışlar çalışmalı:

- Kullanıcı tek seferlik ödeme başlatabiliyor.
- Kullanıcı otomatik gönderim ödeme başlatabiliyor.
- Otomatik gönderimde kart saklama zorunlu.
- Kart bilgileri bizim veritabanına kaydedilmiyor.
- Sadece iyzico referansları saklanıyor.
- Ödeme başarılıysa sipariş oluşuyor.
- Otomatik gönderim ilk ödeme başarılıysa abonelik oluşuyor.
- Abonelikte ürünler, tutar, indirim ve sonraki ödeme tarihi tutuluyor.
- Her ay aynı gün otomatik tahsilat yapılabilecek scheduled job altyapısı var.
- İptal edilmiş aboneliklerden ödeme alınmıyor.
- Kullanıcı profilinden aboneliğini iptal edebiliyor.
- Admin panelde abonelikler ve ödemeler görüntülenebiliyor.
- Callback/webhook tekrar gelirse duplicate sipariş oluşmuyor.
- API key ve secret frontend’e gitmiyor.
- Build hatasız tamamlanıyor.
