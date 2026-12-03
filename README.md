# 🌿 Yeşilpelit Öğrenci Yurdu Duyuru Panosu

**Yeşilpelit Öğrenci Yurdu Duyuru Panosu**, yurtta kalan öğrencilerin ve personelin günlük yaşamını kolaylaştırmak amacıyla tasarlanmış modern, dijital bir bilgilendirme ve duyuru platformudur.

---

## 📌 Özellikler ve Entegrasyonlar

### 1. 🕌 Fazilet Takvimi Samsun Atakum Namaz Vakitleri Entegrasyonu
- **Resmi Kaynak:** [namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025](https://namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025)
- **İl / İlçe:** Samsun - Atakum (İlçe Kodu: 2025)
- **Vakitler:** İmsak, Güneş, Öğle, İkindi, Akşam, Yatsı (Fazilet Takvimi şer'î temkinli Atakum vakitleri).
- **Canlı Geri Sayım:** Bir sonraki vakte kalan süre saniyesi saniyesine gösterilir (Europe/Istanbul saat dilimi esaslı).
- **Aktif Vakit Vurgusu:** İçinde bulunulan namaz vakti otomatik olarak parlar ve rozetle öne çıkarılır.
- **Fazilet Takvimi Canlı Penceresi:** Fazilet Takvimi'nin resmi interaktif Samsun Atakum sayfası tek tıkla açılıp incelenebilir.
- **7/24 Otonom Güncelleme:** GitHub Actions botu her gece vakitleri Fazilet Takvimi'nden çekip panoyu otomatik günceller; bilgisayar kapalıyken bile internetteki pano asla eskimez.

### 2. 📜 Kurumsal Kimlik & Logo
- Yeşilpelit Öğrenci Yurdu'nun resmi logosu (`assets/images/logo.png`) sitenin ana başlığında altın çerçeveyle yer alır.

### 3. 📅 Program Vitrini & Akıllı Kronolojik Zaman Çizelgesi
- **Akıllı 3'lü Gün Algılama:** Sistem gün kontrolünü İstanbul saatine göre otomatik yapar; **Hafta İçi**, **Cumartesi** ve **Pazar** programları ayrı sekmelerde yer alır ve günün sekmesi otomatik açılır.
- **Dinamik Namaz & Kronolojik Sıralama:** Zaman çizelgesindeki Akşam/Öğle Namazı gibi vakitli maddeler o günün gerçek Fazilet saatine bağlanır, mevsimsel saat kaymalarında otomatik olarak doğru kronolojik sıraya yerleşir ve çakışan ders saatlerinde öncelikli olarak vurgulanır.
- **Canlı Günlük Zaman Çizelgesi:** Geçmiş, şu anki ve sıradaki tüm etkinlikler durum rozetleriyle listelenir ve aktif etkinliğe otomatik odaklanır.
- **Kayan Duyuru Şeridi:** Yurt idaresinin anlık duyuru ve hatırlatmaları `assets/data/duyurular.json` üzerinden yönetilen kayan şeritte yayınlanır.
- **JSON Tabanlı İçerik:** Tüm program akışı `assets/data/program.json` dosyasından okunur; kod değiştirmeden kolayca düzenlenebilir.
- **Afiş Vitrini, PDF İndir & A4 Yazdır:** Galeri sunumlu poster önizlemesi, tam ekran büyütme (lightbox), A4 PDF indirme ve doğrudan A4 tam sayfa yazdırma desteği.

### 4. 📖 Günün Hikmeti Köşesi (Âyet-i Kerîme & Hadîs-i Şerîf)
- Her günün kendi özel âyeti, hadîsi, kaynağı ve tefekkür notu.
- Âyet, Hadîs ve İkisi Bir Arada (Dual) sekme görünümleri.
- TV ekranları için 15 saniyelik otomatik geçiş ve ilerleme çubuğu.
- Tek tıkla metin kopyalama özelliği.
- `assets/data/hikmet.json` üzerinden kolayca yeni hikmetler eklenebilir.

### 5. 📡 Canlı Senkronizasyon (TV & Kiosk Ekranları)
- Yerel ağdaki TV, tablet veya bilgisayar ekranları sunucuya bağlı kalır (SSE).
- Panoda veya kodda bir güncelleme yapıldığında tüm bağlı TV ekranları 1 saniye içinde kendiliğinden yenilenir.
- **Pano / TV Modu (Kiosk):** F11 veya tam ekran butonu ile lobideki TV ekranlarına tam ekran yansıtma modu.
- **Koyu / Açık Tema:** Gece ve gündüz için göz yormayan renk seçenekleri (hafızada saklanır).

---

## 💻 Nasıl Çalıştırılır?

### 1. Geliştirici Sunucusu ile (Önerilen):
```bash
npm start
```
Tarayıcınızda açın: **[http://localhost:3000](http://localhost:3000)** (aynı Wi-Fi'daki TV ve telefonlar için LAN IP adresi terminalde yazar).

### 2. Tek Tıkla Masaüstü Başlatıcılar (.bat):
- **`Baslat.bat`**: Doğrudan tarayıcıda açar.
- **`Sunucu_Baslat.bat`**: Yerel Node.js sunucusunu başlatır.
- **`Guncelle_ve_Kaydet.bat`**: index.html'i derler, Git'e kaydeder, GitHub Pages'e yükler ve bağlı TV ekranlarını yeniler.
- **`Internet_Yayinla.bat`**: Cloudflare tüneli ile panoyu dış dünyaya açar.

### 3. Komut Satırı Araçları:
```bash
# Panoyu tek parça index.html olarak derle
npm run build

# Fazilet Takvimi'nden güncel vakitleri çek
npm run fetch:prayer

# Afişlerden A4 PDF belgelerini üret
npm run build:pdf
```

---

## 📁 Proje Dosya Yapısı

```
yesilpelit-duyuru-panosu/
├── index.html                   # Dağıtıma hazır, bağımsız (self-contained) tek dosya
├── server.js                    # Yerel web sunucusu, SSE canlı senkronizasyon ve API proxy
├── package.json                 # Bağımlılıklar ve npm scriptleri
├── .github/workflows/
│   └── vakitleri-guncelle.yml   # Her gece çalışan otomatik vakit güncelleme botu
├── assets/
│   ├── css/
│   │   └── style.css            # TEK KAYNAK: Tüm CSS tasarım sistemi ve A4 baskı stilleri
│   ├── js/
│   │   ├── time.js              # Europe/Istanbul saat ve takvim motoru
│   │   ├── prayer.js            # Fazilet Takvimi vakit hesaplama ve kart gösterimi
│   │   ├── app.js               # Canlı saat, akış, Günün Hikmeti, tema, kiosk
│   │   └── sync.js              # TV canlı senkronizasyon (SSE & polling) istemcisi
│   ├── data/
│   │   ├── program.json         # Düzenlenebilir günlük program akışları
│   │   ├── hikmet.json          # Âyet ve Hadîs koleksiyonu
│   │   ├── fazilet_atakum.json  # Biriktirilen Fazilet Atakum vakit arşivi
│   │   └── version.json         # Anlık sürüm numarası
│   ├── images/
│   │   ├── logo.png             # Yeşilpelit Logosu
│   │   ├── haftaici-programi.jpg# Hafta içi afiş görseli
│   │   └── haftasonu-programi.jpg# Hafta sonu afiş görseli
│   └── docs/
│       ├── haftaici-programi.pdf# İndirilebilir A4 Hafta İçi PDF
│       └── haftasonu-programi.pdf# İndirilebilir A4 Hafta Sonu PDF
└── scripts/
    ├── build_standalone.js      # Modüler dosyaları index.html'e derleyen ana betik
    ├── fetch_prayer.js          # Fazilet API'den vakitleri çeken betik
    ├── generate_pdf.js          # Afiş görsellerinden PDF oluşturan betik
    └── lib/
        └── fazilet.js           # Fazilet API ve arşiv birleştirme kütüphanesi
```
