# Master Prompt: Jenerik E-Ticaret + Otomatik Gönderim Sistemi

Sen profesyonel bir full-stack / frontend geliştiricisin. Bana Chewy Autoship mantığından ilham alan, fakat ürün kategorisi henüz belli olmayan jenerik bir e-ticaret + otomatik gönderim sistemi geliştirmeni istiyorum.

## Çok Önemli Ana Kural

Bu proje **“abonelik paketi”**, **“aylık kutu”**, **“hazır paket aboneliği”** veya BarkBox tarzı sabit kutu sistemi değildir.

Bu sistem normal bir sanal mağaza gibi çalışacak.

Kullanıcı:

- Ürünleri listeler.
- Ürün detayına girer.
- Ürünü sepete ekler.
- Sepette isterse “Tek Seferlik Al” seçeneğiyle normal alışveriş yapar.
- İsterse “Otomatik Gönderimle Al” seçeneğini aktif eder.
- Otomatik gönderim seçerse admin panelinden belirlenen indirim uygulanır.
- İlk ödeme hemen alınır.
- Kart bilgisi ödeme sağlayıcısında token olarak saklanır.
- Her ay aynı gün kayıtlı karttan otomatik ödeme çekilir.
- Ödeme başarılı olursa sistem yeni sipariş oluşturur.
- Admin paneline “kargolanacak otomatik sipariş” olarak düşer.
- Firma ürünü kargolar.
- Kullanıcı siteye tekrar girmese bile ürün her ay gönderilmeye devam eder.
- Kullanıcı isterse hesabından otomatik gönderimi duraklatabilir, erteleyebilir veya iptal edebilir.

Yanlış mantık:

- Aylık paket satmak
- Hazır abonelik kutusu satmak
- Kullanıcının paket seçmesi
- “Basic / Premium / Gold” gibi abonelik paketleri oluşturmak

Doğru mantık:

- Normal ürün satışı
- Sepette ürün bazlı otomatik gönderim seçeneği
- Otomatik gönderim seçilirse indirim
- Kart token ile aylık otomatik tahsilat
- Ödeme başarılıysa her ay sipariş oluşturma
- Adminin bu siparişleri kargolaması

Ürün türü şu an belli değil. Sistem ileride pet ürünleri, kitap, kahve, kozmetik, temizlik, bebek ürünleri veya başka bir sektöre uyarlanabilecek şekilde jenerik olmalı.

Bu yüzden:

- Marka adı placeholder olsun.
- Logo placeholder olsun.
- Kategori isimleri jenerik olsun.
- Ürün isimleri jenerik olsun.
- Görseller sektör bağımsız olsun.
- Pet, kitap, kahve gibi spesifik bir sektöre kilitlenme.
- Ama Chewy Autoship’teki kullanıcı deneyimi mantığını kullan: kolay tekrar sipariş, indirim, zamanlama, iptal kolaylığı, yönetim paneli, hatırlatma, kart token ile tekrar ödeme.

---

## 1. Teknoloji ve Mimari

Frontend:

- React
- Vite
- TypeScript
- Tailwind CSS
- React Router
- Zustand veya Context API

Backend:

- Bu aşamada gerçek backend zorunlu değil.
- Mock data / localStorage / fake service layer ile çalışabilir.
- Ama kod gerçek backend’e bağlanmaya hazır modüler yapıda olmalı.
- API servisleri ayrı dosyalarda olmalı.
- UI, data layer’dan bağımsız olmalı.

Ödeme:

- Gerçek ödeme yapılmayacak.
- Mock ödeme simülasyonu yapılacak.
- Gerçek sistemde iyzico / Stripe benzeri ödeme sağlayıcısı kullanılacak varsayımı kod yorumlarında belirtilmeli.
- Kart bilgisi düz metin saklanmayacak.
- Sadece mock paymentToken / savedPaymentMethodId tutulacak.

Tasarım:

- Modern
- Güven veren
- Temiz
- Responsive
- Mobil uyumlu
- Yuvarlatılmış kartlar
- Net CTA butonları
- Açık renkli arka plan
- Vurgu rengi olarak mavi, yeşil veya turuncu kullanılabilir.
- Chewy tasarımını birebir kopyalama; sadece iş mantığından ve UX akışından ilham al.

---

## 2. Sayfa Yapısı

Aşağıdaki sayfaları oluştur:

Public / müşteri tarafı:

- Ana Sayfa
- Kategori Listeleme
- Ürün Listeleme
- Ürün Detay
- Sepet
- Checkout / Ödeme
- Sipariş Başarılı
- Otomatik Gönderim Nasıl Çalışır?
- Yardım / SSS
- Giriş Yap
- Kayıt Ol

Müşteri paneli:

- Profilim
- Siparişlerim
- Otomatik Gönderimlerim
- Adreslerim
- Kayıtlı Kartlarım
- Bildirimlerim
- Destek Taleplerim

Admin paneli:

- Admin Dashboard
- Ürün Yönetimi
- Kategori Yönetimi
- Siparişler
- Otomatik Gönderimler
- Ödeme Denemeleri
- Kargo Yönetimi
- Kullanıcılar
- Ayarlar

---

## 3. Ana Sayfa

Ana sayfa normal bir modern e-ticaret sitesi gibi olmalı.

Navbar:

- Logo placeholder
- Kategoriler
- Kampanyalar
- Otomatik Gönderim
- Yardım
- Giriş Yap / Hesabım
- Sepet ikonu

Hero alanı:

Başlık örneği:

> İhtiyacın olan ürünleri seç, istersen her ay otomatik gelsin.

Alt metin:

> Tek seferlik alışveriş yapabilir veya seçtiğin ürünleri indirimli otomatik gönderime bağlayabilirsin.

CTA butonları:

- Ürünleri Keşfet
- Otomatik Gönderimi İncele

Avantaj kartları:

- Tek seferlik veya otomatik alışveriş
- Otomatik gönderimde ekstra indirim
- Her ay aynı gün ödeme
- İstediğin zaman iptal et
- Kargo takibi ve sipariş geçmişi
- Kayıtlı kartla güvenli tekrar ödeme

Popüler kategoriler:

Jenerik kategori isimleri kullan:

- Kategori A
- Kategori B
- Kategori C
- Kategori D
- Kategori E
- Kategori F

Öne çıkan ürünler:

8-12 adet sahte ürün göster.

Ürün kartlarında:

- Ürün görseli
- Ürün adı
- Kısa açıklama
- Normal fiyat
- Otomatik gönderime uygunsa indirim etiketi
- Puan
- Stok durumu
- Sepete Ekle butonu

Otomatik gönderim anlatım bölümü:

3 adımlı yapı:

1. Ürünü seç
2. Sepette otomatik gönderimi aç
3. Her ay aynı gün kapına gelsin

SSS kısa alanı:

- Otomatik gönderim nedir?
- Kartımdan ne zaman ödeme alınır?
- İstediğim zaman iptal edebilir miyim?
- Tek seferlik alışveriş yapabilir miyim?
- İndirim oranını kim belirler?
- Ödeme başarısız olursa ne olur?

---

## 4. Ürün Listeleme Sayfası

Normal e-ticaret ürün listeleme yapısı kur.

Sol filtre alanı:

- Kategori
- Fiyat aralığı
- Marka placeholder
- Stok durumu
- Otomatik gönderime uygun ürünler
- Otomatik gönderim indirim oranı
- Puan

Sıralama seçenekleri:

- Popüler
- En yeni
- Fiyat artan
- Fiyat azalan
- Otomatik gönderim indirimi yüksekten düşüğe

Grid:

- Desktop: 4 kolon
- Tablet: 2-3 kolon
- Mobil: 1-2 kolon

Ürün kartı:

- Görsel
- Ürün adı
- Marka
- Kısa açıklama
- Normal fiyat
- Karşılaştırma fiyatı varsa üstü çizili göster
- Otomatik gönderime uygunsa:
  - “Otomatik gönderimde %X indirim”
  - “Aylık gönderime uygun”
- Stok durumu
- Puan ve yorum sayısı
- Sepete Ekle
- Detay butonu

Ürünler mock data’dan gelsin.

---

## 5. Ürün Detay Sayfası

Ürün detay sayfası klasik e-ticaret detay sayfası gibi olmalı.

Alanlar:

- Büyük ürün görseli
- Thumbnail görseller
- Ürün adı
- Marka placeholder
- Puan
- Yorum sayısı
- Normal fiyat
- Karşılaştırma fiyatı
- Stok bilgisi
- Kısa açıklama
- Adet seçici
- Sepete Ekle
- Hemen Al

Otomatik gönderim bilgi kutusu:

Eğer ürün otomatik gönderime uygunsa:

Başlık:

> Otomatik gönderime uygun

Metin:

> Bu ürünü sepette otomatik gönderime ekleyerek her ay düzenli gönderim alabilir ve %X indirim kazanabilirsin.

Not:

Ürün detay sayfasında otomatik gönderim direkt başlatılmasın. Asıl seçim sepette yapılsın.

Eğer ürün otomatik gönderime uygun değilse:

> Bu ürün şu anda otomatik gönderime uygun değildir.

Sekmeler:

- Ürün Açıklaması
- Özellikler
- Teslimat ve İade
- Otomatik Gönderim Bilgisi
- Yorumlar

---

## 6. Sepet Sayfası

Sepet bu sistemin en kritik alanıdır.

Her ürün satırında satın alma tipi seçimi olmalı:

1. Tek Seferlik Al
2. Otomatik Gönderimle Al

Varsayılan:

Tek Seferlik Al

Eğer ürün otomatik gönderime uygun değilse:

> Otomatik gönderim bu ürün için kullanılamaz

mesajı göster ve seçim pasif olsun.

Eğer kullanıcı “Otomatik Gönderimle Al” seçerse:

- Adminin belirlediği indirim uygulanır.
- İndirimli fiyat gösterilir.
- Ürün satırında “Her ay otomatik gönderilecek” etiketi gösterilir.
- İlk ödeme tarihi bugünün tarihi olur.
- Sonraki ödeme tarihi bir sonraki ayın aynı günü olur.
- Gönderim sıklığı “Her ay” olarak gösterilir.
- Kartın checkout’ta kayıtlı ödeme yöntemi olarak saklanacağı bilgisi gösterilir.

Sepet ürün satırı:

- Ürün görseli
- Ürün adı
- Adet
- Satın alma tipi toggle
- Normal fiyat
- İndirimli fiyat
- İndirim yüzdesi
- Sonraki ödeme tarihi
- Adet artır/azalt
- Ürünü sil

Sepet özeti:

- Ara toplam
- Otomatik gönderim indirimi
- Kargo
- KDV placeholder
- Genel toplam
- Ödemeye Geç butonu

Çok önemli:

Sepette aynı anda hem tek seferlik hem otomatik gönderimli ürünler olabilir.

Örnek:

- Ürün A: Tek seferlik
- Ürün B: Otomatik gönderim
- Ürün C: Otomatik gönderim
- Ürün D: Tek seferlik

Checkout bu ürünleri doğru ayırmalı.

---

## 7. Checkout / Ödeme Ekranı

Checkout profesyonel, güven veren ve adım adım olmalı.

Adımlar:

1. Teslimat Bilgileri
2. Fatura Bilgileri
3. Ödeme Bilgileri
4. Sipariş Özeti
5. Onay

Checkout’ta siparişler iki grupta gösterilmeli:

- Tek seferlik ürünler
- Otomatik gönderimli ürünler

Eğer sepette otomatik gönderimli ürün varsa özel onay kutusu göster.

Başlık:

> Otomatik gönderim onayı

Metin:

> Sepetinizde otomatik gönderim seçili ürünler var. İlk ödeme bugün alınır. Sonraki aylarda aynı gün kayıtlı kartınızdan otomatik ödeme alınır. Ödeme başarılı olduğunda ürünleriniz kargoya hazırlanır. İstediğiniz zaman hesabınızdan otomatik gönderimi iptal edebilir veya duraklatabilirsiniz.

Kullanıcı bu onayı vermeden ödeme tamamlanmasın.

Ödeme alanı:

- Kart sahibi
- Kart numarası mock input
- Son kullanma tarihi
- CVV
- Kartı otomatik gönderim için güvenli şekilde kaydetme bilgisi

Gerçek kart saklama yapılmayacak.

Mock olarak paymentToken oluşturulacak.

Ödeme tamamlanınca:

- Tek seferlik ürünler için normal sipariş oluştur.
- Otomatik gönderimli ürünler için:
  - İlk sipariş oluştur.
  - AutoshipSubscription kaydı oluştur.
  - SavedPaymentMethod kaydı oluştur.
  - PaymentAttempt kaydı oluştur.
  - NextBillingDate oluştur.
  - Kullanıcı panelinde aktif otomatik gönderim olarak göster.

---

## 8. Müşteri Paneli

Müşteri panelinde şu sayfalar olmalı:

### Profilim

- İsim
- E-posta
- Telefon
- Hesap oluşturma tarihi

### Siparişlerim

- Sipariş numarası
- Sipariş türü
- Tarih
- Tutar
- Ödeme durumu
- Sipariş durumu
- Detay

Sipariş türleri:

- Tek seferlik sipariş
- Otomatik gönderim ilk siparişi
- Otomatik gönderim yenileme siparişi

### Otomatik Gönderimlerim

Bu sayfa çok detaylı olmalı.

Her aktif otomatik gönderim kartında:

- Ürün görseli
- Ürün adı
- Adet
- Aylık fiyat
- Normal fiyat
- İndirim oranı
- Son ödeme tarihi
- Sonraki ödeme tarihi
- Sonraki kargo tarihi
- Durum
- Kayıtlı kart son 4 hane
- Teslimat adresi

Durumlar:

- Aktif
- Duraklatıldı
- İptal edildi
- Ödeme başarısız
- Ödeme bekliyor

Kullanıcı aksiyonları:

- Duraklat
- Devam ettir
- İptal et
- Adet değiştir
- Adres değiştir
- Ödeme kartını değiştir
- Sonraki gönderimi ertele
- Hemen gönder
- Geçmiş gönderimleri görüntüle

Her aksiyon modal ile onaylansın.

İptal modalı:

> Otomatik gönderimi iptal etmek istediğinize emin misiniz? Bu işlem sonrası gelecek aylarda otomatik ödeme alınmaz ve ürün gönderilmez.

Duraklatma modalı:

> Bu otomatik gönderimi duraklatırsanız sonraki ödeme alınmaz. İstediğiniz zaman tekrar aktif edebilirsiniz.

### Kayıtlı Kartlarım

- Kart markası
- Son 4 hane
- Varsayılan kart
- Sil / değiştir butonu
- Gerçek kart verisi gösterilmesin.

### Adreslerim

- Teslimat adresleri
- Varsayılan adres
- Düzenle / sil

### Bildirimlerim

- Ödeme başarılı
- Ödeme başarısız
- Sonraki gönderim hatırlatması
- Kargoya verildi
- Otomatik gönderim iptal edildi
- Otomatik gönderim duraklatıldı

---

## 9. Admin Paneli

Admin paneli mutlaka olmalı.

### Admin Dashboard Kartları

- Toplam sipariş
- Tek seferlik sipariş sayısı
- Otomatik gönderim ilk sipariş sayısı
- Otomatik gönderim yenileme sipariş sayısı
- Aktif otomatik gönderim sayısı
- Bu ay tahsil edilecek otomatik ödeme toplamı
- Başarısız ödeme sayısı
- Kargolanmayı bekleyen siparişler
- En çok otomatik gönderime bağlanan ürünler
- Toplam otomatik gönderim geliri

### Ürün Yönetimi

Admin ürün oluşturabilmeli ve düzenleyebilmeli.

Alanlar:

- Ürün adı
- Slug
- Kategori
- Marka
- Açıklama
- Fiyat
- Karşılaştırma fiyatı
- Stok
- Görsel
- Puan
- Yorum sayısı
- Aktif / Pasif
- Otomatik gönderime uygun mu?
- Otomatik gönderim indirim yüzdesi
- Varsayılan gönderim aralığı
- Minimum sipariş adedi
- Maksimum sipariş adedi

İş kuralları:

- Admin indirim oranını ürün bazlı belirleyebilmeli.
- İndirim oranı 0-100 arasında olmalı.
- Otomatik gönderime uygun olmayan ürünlerde sepette otomatik gönderim seçeneği kapalı olmalı.
- İleride kategori bazlı veya global indirim sistemi eklenebilir şekilde kod esnek yazılmalı.

### Kategori Yönetimi

- Kategori adı
- Açıklama
- Görsel
- Aktif / Pasif
- Sıralama

### Siparişler

Sipariş türleri ayrılmalı:

- ONE_TIME
- AUTOSHIP_INITIAL
- AUTOSHIP_RENEWAL

Sipariş durumları:

- Ödeme bekliyor
- Ödeme alındı
- Hazırlanıyor
- Kargoya verildi
- Teslim edildi
- İptal edildi
- İade edildi
- Ödeme başarısız

Sipariş listesinde:

- Sipariş no
- Kullanıcı
- Sipariş türü
- Tutar
- Ödeme durumu
- Sipariş durumu
- Tarih
- İşlemler

### Otomatik Gönderimler Yönetimi

Admin tüm otomatik gönderimleri görebilmeli.

Kolonlar:

- Kullanıcı
- Ürün
- Adet
- Aylık tutar
- İndirim
- Sonraki ödeme tarihi
- Sonraki kargo tarihi
- Durum
- Son ödeme durumu
- Kayıtlı kart son 4 hane
- İşlemler

Admin aksiyonları:

- Detay gör
- Manuel duraklat
- Manuel iptal et
- Ödeme geçmişini gör
- Kargo oluştur
- Not ekle
- Kullanıcıya bildirim gönder

### Ödeme Denemeleri

- Kullanıcı
- Sipariş
- Otomatik gönderim
- Tutar
- Ödeme tipi
- Durum
- Başarısızlık nedeni
- Tarih

### Kargo Yönetimi

- Kargolanacak siparişler
- Sipariş türü
- Kullanıcı
- Adres
- Kargo durumu
- Takip numarası placeholder
- Kargoya verildi yapma butonu

### Ayarlar

- Global otomatik gönderim indirimi placeholder
- Kargo ücretsiz eşik tutarı
- KDV oranı
- Varsayılan para birimi
- Otomatik ödeme günü davranışı
- Başarısız ödeme tekrar deneme sayısı
- Bildirim ayarları

---

## 10. Otomatik Ödeme Simülasyonu

Mock cron/job sistemi oluştur.

Mantık:

- Sistem her gün otomatik gönderim kayıtlarını kontrol eder.
- Eğer nextBillingDate bugünün tarihiyse ödeme denemesi yapar.
- Ödeme başarılı olursa:
  - Yeni sipariş oluştur.
  - Order type: AUTOSHIP_RENEWAL
  - Payment status: PAID
  - Order status: PAID veya PREPARING
  - Admin panelinde kargolanacak siparişlere ekle.
  - lastBillingDate güncelle.
  - nextBillingDate değerini bir sonraki aya at.
  - nextShipmentDate güncelle.
  - Bildirim oluştur.
- Ödeme başarısız olursa:
  - PaymentAttempt FAILED oluştur.
  - AutoshipSubscription status PAYMENT_FAILED yap.
  - Kullanıcıya mock bildirim oluştur.
  - Admin panelinde başarısız ödeme olarak göster.
  - Retry date placeholder oluştur.

Admin panelinde demo amaçlı şu buton olsun:

> Bugünün Otomatik Ödemelerini Çalıştır

Bu buton mock cron’u manuel çalıştırsın.

Mock ödeme helper fonksiyonu:

```ts
function simulateRecurringPayment(subscriptionId: string) {
  const isSuccess = Math.random() > 0.15;

  if (isSuccess) {
    // Yeni yenileme siparişi oluştur
    // Başarılı ödeme kaydı oluştur
    // nextBillingDate değerini bir sonraki aya taşı
    // Admin kargo listesine ekle
  } else {
    // Başarısız ödeme kaydı oluştur
    // Subscription status PAYMENT_FAILED yap
    // Kullanıcı ve admin bildirimi oluştur
  }
}
```

---

## 11. Veri Modelleri

Aşağıdaki TypeScript modellerini kullan veya bunlara çok yakın bir yapı kur.

```ts
export type Product = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  brandName: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  imageUrl: string;
  gallery?: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  isAutoshipEligible: boolean;
  autoshipDiscountPercent: number;
  defaultAutoshipInterval: "MONTHLY";
  minOrderQuantity: number;
  maxOrderQuantity: number;
  isActive: boolean;
  createdAt: string;
};
```

```ts
export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
};
```

```ts
export type CartItem = {
  id: string;
  productId: string;
  quantity: number;
  purchaseType: "ONE_TIME" | "AUTOSHIP";
  autoshipDiscountPercent?: number;
  autoshipInterval?: "MONTHLY";
  firstPaymentDate?: string;
  nextBillingDate?: string;
};
```

```ts
export type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  lineTotal: number;
  purchaseType: "ONE_TIME" | "AUTOSHIP";
};
```

```ts
export type Order = {
  id: string;
  userId: string;
  orderNumber: string;
  orderType: "ONE_TIME" | "AUTOSHIP_INITIAL" | "AUTOSHIP_RENEWAL";
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  grandTotal: number;
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  orderStatus:
    | "PAYMENT_PENDING"
    | "PAID"
    | "PREPARING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "RETURNED";
  createdAt: string;
};
```

```ts
export type AutoshipSubscription = {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  interval: "MONTHLY";
  discountPercent: number;
  originalPrice: number;
  discountedPrice: number;
  status:
    | "ACTIVE"
    | "PAUSED"
    | "CANCELLED"
    | "PAYMENT_FAILED"
    | "PAYMENT_PENDING";
  firstPaymentDate: string;
  lastBillingDate?: string;
  nextBillingDate: string;
  nextShipmentDate: string;
  shippingAddressId: string;
  savedPaymentMethodId: string;
  createdAt: string;
  cancelledAt?: string;
  pausedAt?: string;
};
```

```ts
export type PaymentAttempt = {
  id: string;
  subscriptionId?: string;
  orderId?: string;
  userId: string;
  amount: number;
  status: "SUCCESS" | "FAILED";
  paymentType: "ONE_TIME" | "AUTOSHIP_INITIAL" | "AUTOSHIP_RENEWAL";
  paymentToken?: string;
  failureReason?: string;
  createdAt: string;
};
```

```ts
export type SavedPaymentMethod = {
  id: string;
  userId: string;
  provider: "MOCK" | "IYZICO" | "STRIPE";
  cardLast4: string;
  cardBrand: string;
  paymentToken: string;
  isDefault: boolean;
  createdAt: string;
};
```

```ts
export type User = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: "CUSTOMER" | "ADMIN";
  createdAt: string;
};
```

```ts
export type Address = {
  id: string;
  userId: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  fullAddress: string;
  isDefault: boolean;
};
```

```ts
export type Notification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | "PAYMENT_SUCCESS"
    | "PAYMENT_FAILED"
    | "SHIPMENT_CREATED"
    | "AUTOSHIP_CANCELLED"
    | "AUTOSHIP_PAUSED"
    | "AUTOSHIP_REMINDER";
  isRead: boolean;
  createdAt: string;
};
```

---

## 12. Hesaplama Kuralları

Fiyat hesaplama yardımcı fonksiyonları yaz.

Kurallar:

- Tek seferlik ürünlerde normal fiyat uygulanır.
- Otomatik gönderimli ürünlerde ürünün autoshipDiscountPercent değeri uygulanır.
- Sepet özeti toplam indirim tutarını göstermeli.
- Kargo ücretsiz eşik tutarı ayarlardan gelmeli.
- Vergi/KDV placeholder hesaplanabilir.
- Para formatı helper ile yazılmalı.

Örnek fonksiyonlar:

- calculateAutoshipPrice(product)
- calculateCartSubtotal(cartItems)
- calculateDiscountTotal(cartItems)
- calculateShippingTotal(cartItems)
- calculateTaxTotal(cartItems)
- calculateGrandTotal(cartItems)
- getNextMonthlyDate(date)

Tarih kuralı:

- Kullanıcı ilk ödemeyi hangi gün yaptıysa sonraki ay aynı gün ödeme alınır.
- Eğer sonraki ayda aynı gün yoksa ayın son günü kullanılabilir.
- Örneğin 31 Ocak’ta başlatılan otomatik gönderim için Şubat’ta 28/29 Şubat kullanılabilir.

---

## 13. Dosya Yapısı

Projeyi şu yapıya yakın kur:

```txt
src/
  app/
    App.tsx
    routes.tsx

  components/
    layout/
      Navbar.tsx
      Footer.tsx
      PageContainer.tsx

    product/
      ProductCard.tsx
      ProductGrid.tsx
      ProductFilters.tsx
      ProductDetailInfo.tsx
      AutoshipBadge.tsx

    cart/
      CartItemRow.tsx
      PurchaseTypeToggle.tsx
      CartSummary.tsx
      AutoshipInfoBox.tsx

    checkout/
      CheckoutSteps.tsx
      ShippingForm.tsx
      BillingForm.tsx
      PaymentForm.tsx
      AutoshipConsentBox.tsx
      OrderSummary.tsx

    account/
      AccountSidebar.tsx
      UserSubscriptionCard.tsx
      SubscriptionActionModal.tsx
      OrderHistoryTable.tsx
      PaymentMethodCard.tsx
      AddressCard.tsx

    admin/
      AdminSidebar.tsx
      AdminStatsCard.tsx
      ProductForm.tsx
      CategoryForm.tsx
      AutoshipTable.tsx
      OrderTable.tsx
      PaymentAttemptTable.tsx

  pages/
    HomePage.tsx
    CategoriesPage.tsx
    CategoryPage.tsx
    ProductListPage.tsx
    ProductDetailPage.tsx
    CartPage.tsx
    CheckoutPage.tsx
    OrderSuccessPage.tsx
    AutoshipInfoPage.tsx
    HelpPage.tsx
    LoginPage.tsx
    RegisterPage.tsx

    account/
      AccountLayout.tsx
      ProfilePage.tsx
      OrdersPage.tsx
      AutoshipsPage.tsx
      AddressesPage.tsx
      PaymentMethodsPage.tsx
      NotificationsPage.tsx
      SupportPage.tsx

    admin/
      AdminLayout.tsx
      AdminDashboardPage.tsx
      AdminProductsPage.tsx
      AdminCategoriesPage.tsx
      AdminOrdersPage.tsx
      AdminAutoshipsPage.tsx
      AdminPaymentAttemptsPage.tsx
      AdminShippingPage.tsx
      AdminUsersPage.tsx
      AdminSettingsPage.tsx

  data/
    mockCategories.ts
    mockProducts.ts
    mockUsers.ts
    mockOrders.ts
    mockAutoships.ts
    mockPaymentMethods.ts
    mockAddresses.ts
    mockNotifications.ts
    mockSettings.ts

  store/
    cartStore.ts
    userStore.ts
    adminStore.ts
    autoshipStore.ts

  services/
    productService.ts
    categoryService.ts
    cartService.ts
    checkoutService.ts
    autoshipService.ts
    paymentService.ts
    orderService.ts
    adminService.ts
    notificationService.ts

  utils/
    dateUtils.ts
    priceUtils.ts
    discountUtils.ts
    mockPaymentUtils.ts
    validationUtils.ts

  types/
    product.ts
    category.ts
    cart.ts
    order.ts
    autoship.ts
    payment.ts
    user.ts
    address.ts
    notification.ts
```

---

## 14. Mock Veriler

Mock data zengin olsun.

En az:

- 6 kategori
- 24 ürün
- 3 kullanıcı
- 1 admin kullanıcı
- 8 normal sipariş
- 6 aktif otomatik gönderim
- 3 duraklatılmış otomatik gönderim
- 2 ödeme başarısız otomatik gönderim
- 12 payment attempt
- 5 kayıtlı kart
- 6 adres
- 10 bildirim

Ürün isimleri jenerik olsun:

- Essential Box Item A
- Daily Use Product B
- Monthly Need Product C
- Premium Placeholder Product D
- Family Pack Product E

Ama Türkçe arayüz kullan:

- Ürün A
- Ürün B
- Kategori A
- Otomatik Gönderim
- Tek Seferlik Al
- Sepete Ekle

Para birimi:

- TL kullan.
- Fiyatlar gerçekçi sanal değerler olsun.
- Örneğin 149.90 TL, 299.90 TL, 499.90 TL gibi.

---

## 15. Demo Senaryolar

Aşağıdaki senaryolar çalışır olmalı.

### Senaryo 1

- Kullanıcı Ürün A’yı sepete ekler.
- Sepette tek seferlik bırakır.
- Ödeme yapar.
- Normal sipariş oluşur.
- Kullanıcı dashboard’unda sadece sipariş geçmişinde görünür.

### Senaryo 2

- Kullanıcı Ürün B’yi sepete ekler.
- Sepette otomatik gönderimi seçer.
- %10 indirim uygulanır.
- İlk ödeme yapılır.
- Normal sipariş + otomatik gönderim kaydı oluşur.
- Dashboard’da aktif otomatik gönderim görünür.
- Sonraki ödeme tarihi gösterilir.

### Senaryo 3

- Kullanıcı sepete hem tek seferlik hem otomatik gönderimli ürün ekler.
- Checkout’ta iki ürün türü ayrı gösterilir.
- Ödeme sonrası:
  - Tek seferlik ürün için normal sipariş
  - Otomatik gönderim ürünü için ilk sipariş
  - Otomatik gönderim kaydı oluşur.

### Senaryo 4

- Admin “Bugünün Otomatik Ödemelerini Çalıştır” butonuna basar.
- Tarihi gelen otomatik gönderimler için mock ödeme denenir.
- Başarılıysa yeni yenileme siparişi oluşur.
- Başarısızsa ödeme başarısız görünür.

### Senaryo 5

- Kullanıcı otomatik gönderimi iptal eder.
- Status “CANCELLED” olur.
- Sonraki ödeme alınmaz.

### Senaryo 6

- Kullanıcı otomatik gönderimi duraklatır.
- Status “PAUSED” olur.
- Mock cron bu kaydı ödeme için işleme almaz.

### Senaryo 7

- Admin ürünün otomatik gönderim indirimini değiştirir.
- Yeni sepete eklenen ürünlerde yeni indirim görünür.
- Mevcut aktif otomatik gönderimler için eski indirim korunabilir.
- Bu davranışı kod yorumunda açık belirt.

---

## 16. UI Detayları

Önemli görsel alanlar:

- Otomatik gönderim badge’i görünür olsun.
- Sepette tek seferlik / otomatik gönderim toggle’ı net olsun.
- İndirim hesaplaması açık gösterilsin.
- Sonraki ödeme tarihi mutlaka gösterilsin.
- Kartın kayıt edileceği bilgisi açık yazılsın.
- Kullanıcı iptal hakkını net görsün.
- Admin panelinde otomatik siparişler ayrı takip edilsin.

Boş durum ekranları:

- Sepet boş
- Sipariş yok
- Otomatik gönderim yok
- Ürün yok
- Kategori yok
- Ödeme denemesi yok

Loading / error state:

- Mock olsa bile loading skeleton veya basit loading state kullan.
- Hata mesajlarını kullanıcı dostu göster.

Responsive:

- Mobilde navbar hamburger olabilir.
- Sepette ürün satırları mobilde kart yapısına dönüşsün.
- Admin panel mobilde basit ama bozulmadan çalışsın.

---

## 17. Güvenlik Notları

Kodda ve yorumlarda şu mimari notlar yer alsın:

- Gerçek sistemde kart numarası, CVV ve son kullanma tarihi veritabanında saklanmaz.
- Ödeme sağlayıcısı kartı saklar.
- Sistem sadece provider token değerini saklar.
- Türkiye için iyzico kart saklama ve tekrarlı ödeme altyapısı değerlendirilebilir.
- Stripe gibi sistemlerde de token / customer id mantığı kullanılabilir.
- Frontend prototipte mock paymentToken üretilecek.
- Gerçek ödeme entegrasyonu eklenene kadar kart inputları sadece demo amaçlıdır.

---

## 18. Geliştirme Önceliği

Önce şu sırayla geliştir:

1. Proje kurulumu
2. Routing
3. Layout / Navbar / Footer
4. Mock data
5. Ana sayfa
6. Ürün listeleme
7. Ürün detay
8. Sepet
9. Sepette tek seferlik / otomatik gönderim seçimi
10. Checkout
11. Ödeme sonrası sipariş ve autoship kaydı oluşturma
12. Müşteri paneli
13. Otomatik Gönderimlerim sayfası
14. Admin panel
15. Ürün yönetimi
16. Otomatik gönderim yönetimi
17. Mock cron ödeme simülasyonu
18. UI iyileştirme
19. Responsive düzenleme

---

## 19. Son Kontrol

Proje tamamlandığında şu soruların cevabı evet olmalı:

- Site normal bir e-ticaret mağazası gibi çalışıyor mu?
- Kullanıcı ürünleri sepete ekleyebiliyor mu?
- Sepette tek seferlik / otomatik gönderim seçebiliyor mu?
- Otomatik gönderimde indirim uygulanıyor mu?
- İlk ödeme sonrası otomatik gönderim kaydı oluşuyor mu?
- Kart bilgisi token mantığıyla mock saklanıyor mu?
- Sonraki ödeme tarihi hesaplanıyor mu?
- Admin otomatik gönderim indirimini ürün bazlı belirleyebiliyor mu?
- Admin otomatik gönderimleri takip edebiliyor mu?
- Mock cron ile her ay ödeme denemesi simüle ediliyor mu?
- Ödeme başarılı olursa yenileme siparişi oluşuyor mu?
- Ödeme başarısız olursa durum doğru güncelleniyor mu?
- Kullanıcı otomatik gönderimi duraklatabiliyor veya iptal edebiliyor mu?
- Sistem herhangi bir ürün kategorisine kilitlenmeden jenerik kalıyor mu?

## En Önemli Tekrar

Bu sistem abonelik paketi satmaz. Normal ürün satar. Kullanıcı sepette isterse ürünü otomatik gönderime bağlar. Her ay aynı gün karttan otomatik tahsilat yapılır ve ürün kargolanır.
