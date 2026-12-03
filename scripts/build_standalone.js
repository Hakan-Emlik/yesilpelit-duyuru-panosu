/**
 * YEŞİLPELİT ÖĞRENCİ YURDU DUYURU PANOSU — STANDALONE DERLEYİCİ
 *
 * Bu betik projedeki modüler kaynakları (CSS, JS, JSON verileri, görseller ve PDF'ler)
 * tek bir kendi kendine yeten (self-contained) `index.html` dosyasına derler.
 *
 * Artık:
 * 1. CSS tek kaynaktır: `assets/css/style.css`
 * 2. JS tek kaynaktır: `assets/js/time.js`, `prayer.js`, `app.js`, `sync.js`
 * 3. İçerikler JSON'dur: `assets/data/program.json`, `hikmet.json`, `duyurular.json`, `fazilet_atakum.json`
 * 4. Dosyalarda yapılan herhangi bir düzenleme bu derleyici çalıştırıldığında anında `index.html`'e yansır!
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');

// 1. Dosya Yolları
const paths = {
  styleCss: path.join(ROOT_DIR, 'assets', 'css', 'style.css'),
  timeJs: path.join(ROOT_DIR, 'assets', 'js', 'time.js'),
  prayerJs: path.join(ROOT_DIR, 'assets', 'js', 'prayer.js'),
  appJs: path.join(ROOT_DIR, 'assets', 'js', 'app.js'),
  syncJs: path.join(ROOT_DIR, 'assets', 'js', 'sync.js'),
  programJson: path.join(ROOT_DIR, 'assets', 'data', 'program.json'),
  hikmetJson: path.join(ROOT_DIR, 'assets', 'data', 'hikmet.json'),
  duyuruJson: path.join(ROOT_DIR, 'assets', 'data', 'duyurular.json'),
  faziletJson: path.join(ROOT_DIR, 'assets', 'data', 'fazilet_atakum.json'),
  versionJson: path.join(ROOT_DIR, 'assets', 'data', 'version.json'),

  logoImg: path.join(ROOT_DIR, 'assets', 'images', 'logo.png'),
  posterWeekdayImg: path.join(ROOT_DIR, 'assets', 'images', 'haftaici-programi.jpg'),
  posterWeekendImg: path.join(ROOT_DIR, 'assets', 'images', 'haftasonu-programi.jpg'),
  pdfWeekday: path.join(ROOT_DIR, 'assets', 'docs', 'haftaici-programi.pdf'),
  pdfWeekend: path.join(ROOT_DIR, 'assets', 'docs', 'haftasonu-programi.pdf'),

  outputHtml: path.join(ROOT_DIR, 'index.html')
};

// 2. Metin / Kod Dosyalarını Oku
const styleCss = fs.readFileSync(paths.styleCss, 'utf8');
const timeJs = fs.readFileSync(paths.timeJs, 'utf8');
const prayerJs = fs.readFileSync(paths.prayerJs, 'utf8');
const appJs = fs.readFileSync(paths.appJs, 'utf8');
const syncJs = fs.readFileSync(paths.syncJs, 'utf8');

const hikmetData = JSON.parse(fs.readFileSync(paths.hikmetJson, 'utf8'));
const programData = JSON.parse(fs.readFileSync(paths.programJson, 'utf8'));

let duyuruData = null;
if (fs.existsSync(paths.duyuruJson)) {
  try { duyuruData = JSON.parse(fs.readFileSync(paths.duyuruJson, 'utf8')); } catch (e) {}
}

let faziletData = null;
if (fs.existsSync(paths.faziletJson)) {
  try { faziletData = JSON.parse(fs.readFileSync(paths.faziletJson, 'utf8')); } catch (e) {}
}

// 3. Medya Dosyalarını Base64 Formatına Dönüştür
function toBase64(file, mime) {
  if (fs.existsSync(file)) {
    return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
  }
  return '';
}

const logoB64 = toBase64(paths.logoImg, 'image/png');
const posterWeekdayB64 = toBase64(paths.posterWeekdayImg, 'image/jpeg');
const posterWeekendB64 = toBase64(paths.posterWeekendImg, 'image/jpeg');
const pdfWeekdayB64 = toBase64(paths.pdfWeekday, 'application/pdf');
const pdfWeekendB64 = toBase64(paths.pdfWeekend, 'application/pdf');

// Program verisine gömülü base64 afiş ve PDF'leri ekle (aynı görseli iki kez gömmemek için paylaşımlı referans veya doğrudan eşleme)
if (programData.haftaici) {
  programData.haftaici.afisB64 = posterWeekdayB64 || programData.haftaici.afis;
  programData.haftaici.pdfB64 = pdfWeekdayB64 || programData.haftaici.pdf;
}
if (programData.cumartesi) {
  programData.cumartesi.afisB64 = posterWeekendB64 || programData.cumartesi.afis;
  programData.cumartesi.pdfB64 = pdfWeekendB64 || programData.cumartesi.pdf;
}
if (programData.pazar) {
  programData.pazar.afisB64 = posterWeekendB64 || programData.pazar.afis;
  programData.pazar.pdfB64 = pdfWeekendB64 || programData.pazar.pdf;
}
if (programData.haftasonu) {
  programData.haftasonu.afisB64 = posterWeekendB64 || programData.haftasonu.afis;
  programData.haftasonu.pdfB64 = pdfWeekendB64 || programData.haftasonu.pdf;
}

// 4. Standalone HTML Sayfası Oluştur
const htmlContent = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="0">
  <title>Yeşilpelit Öğrenci Yurdu Duyuru Panosu | Samsun Atakum Namaz Vakitleri & Günlük Program</title>
  <link rel="icon" type="image/png" href="${logoB64}">

  <!-- Google Yazı Tipleri -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cinzel:wght@600;700;800&family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">

  <!-- Font Awesome -->
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">

  <style>
${styleCss}
  </style>
</head>
<body>

  <!-- ==========================================
       ANA BAŞLIK VE KONTROL BARI
       ========================================== -->
  <header class="main-header">
    <div class="header-container">

      <!-- Logo ve Kurumsal Başlık -->
      <a href="#" class="brand-wrapper" aria-label="Yeşilpelit Öğrenci Yurdu Ana Sayfası">
        <div class="logo-frame">
          <img src="${logoB64}" alt="Yeşilpelit Öğrenci Yurdu Logosu">
        </div>
        <div class="brand-titles">
          <h1>YEŞİLPELİT <span>ÖĞRENCİ YURDU</span></h1>
          <div class="brand-subtitle">
            <span>DİJİTAL DUYURU & BİLGİLENDİRME PANOSU</span>
            <div class="live-badge">
              <span class="live-dot"></span>
              <span>YAYINDA</span>
            </div>
          </div>
        </div>
      </a>

      <!-- Dijital Saat & Kontrol Butonları -->
      <div class="header-actions">
        <div class="digital-clock-box">
          <div class="clock-time" id="digitalClock">--:--:--</div>
          <div class="clock-date" id="digitalDate">Yükleniyor...</div>
          <div class="clock-hijri" id="digitalHijri">Hicrî Takvim Hesaplanıyor...</div>
        </div>

        <button class="btn-icon-action" id="btnToggleTheme" title="Koyu / Açık Tema" aria-label="Temayı Değiştir">
          <i class="fa-solid fa-moon"></i>
        </button>

        <button class="btn-icon-action" id="btnToggleKiosk" title="Pano / TV Modu (Tam Ekran)" aria-label="TV Pano Modu">
          <i class="fa-solid fa-tv"></i>
        </button>
      </div>

    </div>
  </header>

  <!-- ==========================================
       ANA İÇERİK ALANI
       ========================================== -->
  <main class="main-content">

    <!-- KAYAN DUYURU & HATIRLATMA BANDI -->
    <aside class="announcement-bar" id="announcementBar" aria-label="Önemli Yurt Duyuruları">
      <div class="announcement-label">
        <i class="fa-solid fa-bullhorn"></i>
        <span id="announcementLabelText">DUYURULAR</span>
      </div>
      <div class="announcement-viewport">
        <div class="announcement-track" id="announcementTrack"></div>
      </div>
    </aside>

    <!-- 1. BÖLÜM: SAMSUN ATAKUM NAMAZ VAKİTLERİ VİTRİNİ -->
    <section class="prayer-board-card" id="namaz-vakitleri" aria-label="Namaz Vakitleri Bölümü">

      <div class="prayer-header-banner">
        <div class="prayer-title-group">
          <div class="prayer-icon-wrap">
            <i class="fa-solid fa-mosque"></i>
          </div>
          <div class="prayer-title-text">
            <h2>SAMSUN ATAKUM NAMAZ VAKİTLERİ</h2>
            <div class="prayer-source-row">
              <a href="https://namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025" target="_blank" rel="noopener noreferrer" class="source-link-tag">
                <i class="fa-solid fa-arrow-up-right-from-square"></i>
                <span>Fazilet Takvimi (Atakum · 2025)</span>
              </a>
              <span class="source-separator">·</span>
              <span class="source-temkin" id="prayerLiveBadge"><i class="fa-solid fa-circle-check text-gold-400"></i> Fazilet Takvimi Güncel</span>
            </div>
          </div>
        </div>

        <div class="prayer-controls-group">
          <div class="next-prayer-countdown-box">
            <i class="fa-regular fa-clock text-gold-400"></i>
            <span class="countdown-label" id="countdownLabel">Sonraki Vakte:</span>
            <span class="countdown-time" id="countdownTime">--:--:--</span>
          </div>

          <button class="btn-toggle-widget" id="btnToggleFazilet" title="Fazilet Takvimi Resmi Penceresini Aç/Kapat">
            <i class="fa-solid fa-calendar-days"></i>
            <span>Resmi Takvim</span>
          </button>
        </div>
      </div>

      <!-- Namaz Vakitleri Kart Grid (6 Vakit) -->
      <div class="prayer-times-grid" id="prayerGrid"></div>

      <!-- Açılır / Kapanır Fazilet Takvimi Resmi Canlı İframe Widget'ı -->
      <div class="fazilet-embed-drawer" id="faziletDrawer">
        <div class="fazilet-iframe-container">
          <iframe
            src="https://namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025"
            title="Fazilet Takvimi Samsun Atakum (2025) Günlük Namaz Vakitleri Resmi Penceresi"
            loading="lazy">
          </iframe>
        </div>
        <p style="font-size: 0.76rem; color: var(--text-subtle); margin-top: 8px; text-align: right;">
          Doğrudan bağlantı: <a href="https://namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025" target="_blank" rel="noopener noreferrer" style="color: var(--gold-600); font-weight: 700;">namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025</a>
        </p>
      </div>

    </section>

    <!-- 2. BÖLÜM: GÜNLÜK PROGRAM VİTRİNİ, ZAMAN ÇİZELGESİ & HİKMET KÖŞESİ -->
    <section class="weekend-program-section" id="gunluk-program" aria-label="Günlük Program ve Zaman Çizelgesi">

      <!-- Bölüm Üst Başlığı, 3'lü Sekme Seçici ve PDF Aksiyonları -->
      <div class="section-top-header">
        <div class="header-titles-group">
          <h2>
            <i id="programHeaderIcon" class="fa-solid fa-calendar-week text-gold-400"></i>
            <span id="programHeaderTitle">HAFTAİÇİ PROGRAMIMIZ</span>
          </h2>
          <p id="programHeaderSubtitle">Düzenli Gün, Verimli Yarınlar — Günlük Zaman Çizelgesi</p>
        </div>

        <!-- Program Seçici Sekmeler (Hafta İçi / Cumartesi / Pazar) -->
        <div class="program-tab-switch" role="tablist" aria-label="Program Dönemi">
          <button class="btn-program-tab" id="btnTabHaftaici" role="tab" aria-selected="false" onclick="APP_MODULE.selectProgram('haftaici')">
            <i class="fa-solid fa-calendar-day"></i>
            <span>Hafta İçi</span>
            <span class="tab-today-badge" id="todayBadgeHaftaici" style="display: none;">Bugün</span>
          </button>
          <button class="btn-program-tab" id="btnTabCumartesi" role="tab" aria-selected="false" onclick="APP_MODULE.selectProgram('cumartesi')">
            <i class="fa-solid fa-tree"></i>
            <span>Cumartesi</span>
            <span class="tab-today-badge" id="todayBadgeCumartesi" style="display: none;">Bugün</span>
          </button>
          <button class="btn-program-tab" id="btnTabPazar" role="tab" aria-selected="false" onclick="APP_MODULE.selectProgram('pazar')">
            <i class="fa-solid fa-sun"></i>
            <span>Pazar</span>
            <span class="tab-today-badge" id="todayBadgePazar" style="display: none;">Bugün</span>
          </button>
        </div>

        <div class="pdf-action-buttons">
          <a href="#" download="Yesilpelit-Program.pdf" class="btn-pdf-download" id="downloadPdfBtn" title="A4 Formatında PDF İndir">
            <i class="fa-solid fa-file-pdf"></i>
            <span id="downloadPdfLabel">PDF İndir</span>
          </a>

          <button class="btn-secondary-action" id="btnPrintSchedule" title="A4 Sayfa Olarak Yazdır">
            <i class="fa-solid fa-print"></i>
            <span>A4 Yazdır</span>
          </button>

          <button class="btn-secondary-action" onclick="document.getElementById('posterTrigger').click()" title="Afişi Tam Boyut İncele">
            <i class="fa-solid fa-magnifying-glass-plus"></i>
            <span>Afişi Büyüt</span>
          </button>
        </div>
      </div>

      <!-- Ana Düzen: Sol Afiş Vitrini + Sağ Canlı Akış & Hikmet -->
      <div class="program-layout-grid">

        <!-- Sol Kolon: Afiş Vitrini -->
        <div class="poster-frame-wrapper">
          <div class="poster-showcase-frame" id="posterTrigger" title="Tam ekran incelemek için tıklayın">
            <img id="activePosterImg" src="" alt="Yeşilpelit Program Afişi">
            <div class="poster-overlay-hint">
              <i class="fa-solid fa-magnifying-glass-plus"></i>
              <span>Büyütmek İçin Tıklayın</span>
            </div>
          </div>
          <div class="poster-footer-caption" id="posterCaption">
            <p><i class="fa-solid fa-circle-info text-gold-600"></i> <span id="captionText">Yeşilpelit Öğrenci Yurdu Resmi Programıdır.</span></p>
          </div>
        </div>

        <!-- Sağ Alan: Şu Anki Etkinlik + Zaman Çizelgesi & Günün Hikmeti -->
        <div class="schedule-flow-wrapper">

          <!-- 1. ŞU ANKİ ETKİNLİK KARTI (Canlı Vurgu & İlerleme) -->
          <div class="current-activity-card" id="currentActivityCard">
            <div class="current-activity-header">
              <div class="current-activity-live-badge">
                <span class="pulse-live-dot"></span>
                <span>ŞU ANDA YURTTAKİ PROGRAM</span>
              </div>
              <div class="current-activity-period">
                <i class="fa-solid fa-clock"></i>
                <span id="currentPeriodLabel">Hafta İçi Akışı</span>
              </div>
            </div>

            <div class="current-activity-main">
              <div class="current-activity-icon-box">
                <i id="currentActivityIcon" class="fa-solid fa-bell"></i>
              </div>
              <div class="current-activity-details">
                <div class="current-activity-time-pill" id="currentActivityTime">--:--</div>
                <h3 class="current-activity-title" id="currentActivityTitle">Program Belirleniyor...</h3>
                <p class="current-activity-desc" id="currentActivityDesc">Lütfen bekleyiniz...</p>
              </div>
            </div>

            <div class="activity-progress-track" title="Mevcut etkinliğin geçen süre oranı">
              <div class="activity-progress-fill" id="activityProgressFill"></div>
            </div>

            <div class="current-activity-footer">
              <div class="next-activity-row">
                <i class="fa-solid fa-forward text-gold-400"></i>
                <span>Sıradaki:</span>
                <strong id="nextActivityText">Hesaplanıyor...</strong>
              </div>
              <div class="activity-countdown-box" id="activityCountdownBox" title="Sonraki programa kalan süre">
                <i class="fa-regular fa-hourglass-half"></i>
                <span id="activityCountdownTime">--:--</span>
              </div>
            </div>
          </div>

          <!-- 2. ALT ÇİFT KOLON: GÜNLÜK ZAMAN ÇİZELGESİ & GÜNÜN HİKMETİ -->
          <div class="right-bottom-grid">

            <!-- Sol Alt: Canlı Günlük Zaman Çizelgesi -->
            <div class="timeline-card" id="timelineCard">
              <div class="timeline-card-header">
                <div class="timeline-header-left">
                  <i class="fa-solid fa-list-check"></i>
                  <span id="timelineHeaderTitle">Günlük Zaman Çizelgesi</span>
                </div>
                <span class="timeline-count-badge" id="timelineCountBadge">12 Etkinlik</span>
              </div>
              <div class="timeline-list" id="scheduleTimelineList"></div>
            </div>

            <!-- Sağ Alt: Günün Hikmet Köşesi -->
            <div class="hikmet-card" id="hikmetCard">
              <div class="hikmet-header">
                <div class="hikmet-title-group">
                  <div class="hikmet-badge">
                    <i class="fa-solid fa-book-quran"></i>
                    <span>GÜNÜN HİKMETİ</span>
                  </div>
                  <span class="hikmet-date-tag" id="hikmetDateTag">Günün Öğüdü</span>
                </div>

                <div class="hikmet-tabs-nav" role="tablist">
                  <button class="hikmet-tab-btn active" id="tabAyetBtn" role="tab" aria-selected="true" onclick="APP_MODULE.switchHikmetTab('ayet')">
                    <i class="fa-solid fa-book-open"></i> Âyet
                  </button>
                  <button class="hikmet-tab-btn" id="tabHadisBtn" role="tab" aria-selected="false" onclick="APP_MODULE.switchHikmetTab('hadis')">
                    <i class="fa-solid fa-feather-pointed"></i> Hadîs
                  </button>
                  <button class="hikmet-tab-btn" id="tabDualBtn" role="tab" aria-selected="false" onclick="APP_MODULE.switchHikmetTab('dual')">
                    <i class="fa-solid fa-table-columns"></i> Birlikte
                  </button>
                </div>
              </div>

              <div class="hikmet-body" id="hikmetBody"></div>

              <div class="hikmet-footer">
                <div class="hikmet-counter" id="hikmetCounter">
                  <i class="fa-regular fa-compass"></i> Hikmet 1 / 10
                </div>

                <div class="hikmet-actions">
                  <button class="hikmet-nav-btn" onclick="APP_MODULE.prevHikmet()" title="Önceki Hikmet">
                    <i class="fa-solid fa-chevron-left"></i>
                  </button>
                  <button class="hikmet-nav-btn" id="btnPauseHikmet" onclick="APP_MODULE.toggleHikmetPause()" title="Otomatik Geçişi Duraklat">
                    <i class="fa-solid fa-pause"></i>
                  </button>
                  <button class="hikmet-nav-btn" onclick="APP_MODULE.randomHikmet()" title="Rastgele Hikmet Getir">
                    <i class="fa-solid fa-shuffle"></i>
                  </button>
                  <button class="hikmet-nav-btn" onclick="APP_MODULE.nextHikmet()" title="Sonraki Hikmet">
                    <i class="fa-solid fa-chevron-right"></i>
                  </button>
                  <button class="hikmet-nav-btn" id="btnCopyHikmet" onclick="APP_MODULE.copyHikmetText()" title="Metni Kopyala">
                    <i class="fa-regular fa-copy"></i>
                  </button>
                </div>
              </div>

              <div class="hikmet-progress-bar" id="hikmetProgressBar">
                <div class="hikmet-progress-fill" id="hikmetProgressFill"></div>
              </div>
            </div>

          </div>

        </div>

      </div>

    </section>

  </main>

  <!-- ==========================================
       MODAL / LIGHTBOX (AFİŞİ BÜYÜT)
       ========================================== -->
  <div class="modal-backdrop" id="posterModal" role="dialog" aria-modal="true" aria-label="Afiş Önizleme">
    <div class="modal-content-wrap">
      <button class="modal-close-btn" id="closePosterModal" aria-label="Kapat">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <img id="modalPosterImg" src="" alt="Yeşilpelit Büyük Boy Afiş">
    </div>
  </div>

  <!-- ==========================================
       ALT BİLGİ (FOOTER)
       ========================================== -->
  <footer class="board-footer">
    <div class="footer-inner">
      <span><strong>Yeşilpelit Öğrenci Yurdu Duyuru Panosu</strong> — İlim, Maneviyat ve Medeniyet Şuuruyla</span>
      <span>•</span>
      <span>Namaz Vakitleri: <a href="https://namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025" target="_blank" rel="noopener noreferrer" style="color: var(--gold-600); text-decoration: underline;">Fazilet Takvimi (Samsun Atakum)</a></span>
    </div>
  </footer>

  <!-- ==========================================
       JAVASCRIPT MANTIĞI (TAM ENTEGRE)
       ========================================== -->
  <script>
    // Gömülü Veriler (Tek Kaynak — Ortak Medya Referanslı)
    const SHARED_WEEKEND_POSTER = ${JSON.stringify(posterWeekendB64)};
    const SHARED_WEEKEND_PDF = ${JSON.stringify(pdfWeekendB64)};
    const EMBEDDED_FAZILET_DATA = ${JSON.stringify(faziletData)};
    const EMBEDDED_PROGRAM_DATA = ${JSON.stringify((() => {
      // Dosya boyutunu şişirmemek için Cumartesi ve Pazar aynı base64 veriyi paylaşır
      const clone = JSON.parse(JSON.stringify(programData));
      if (clone.cumartesi) { delete clone.cumartesi.afisB64; delete clone.cumartesi.pdfB64; }
      if (clone.pazar) { delete clone.pazar.afisB64; delete clone.pazar.pdfB64; }
      if (clone.haftasonu) { delete clone.haftasonu.afisB64; delete clone.haftasonu.pdfB64; }
      return clone;
    })())};
    if (EMBEDDED_PROGRAM_DATA.cumartesi) {
      EMBEDDED_PROGRAM_DATA.cumartesi.afisB64 = SHARED_WEEKEND_POSTER;
      EMBEDDED_PROGRAM_DATA.cumartesi.pdfB64 = SHARED_WEEKEND_PDF;
    }
    if (EMBEDDED_PROGRAM_DATA.pazar) {
      EMBEDDED_PROGRAM_DATA.pazar.afisB64 = SHARED_WEEKEND_POSTER;
      EMBEDDED_PROGRAM_DATA.pazar.pdfB64 = SHARED_WEEKEND_PDF;
    }
    const EMBEDDED_HIKMET_DATA = ${JSON.stringify(hikmetData)};
    const EMBEDDED_DUYURU_DATA = ${JSON.stringify(duyuruData)};

    // 1. İSTANBUL SAATİ MODÜLÜ
${timeJs}

    // 2. NAMAZ VAKİTLERİ VE FAZİLET TAKVİMİ MODÜLÜ
${prayerJs}

    // 3. ANA UYGULAMA MODÜLÜ
${appJs}

    // 4. CANLI SENKRONİZASYON MODÜLÜ
${syncJs}

    // Uygulamayı Başlat
    document.addEventListener('DOMContentLoaded', () => {
      PRAYER_MODULE.init();
      APP_MODULE.init();
      SYNC_MODULE.init();
    });
  </script>
</body>
</html>
`;

// 5. Dosyayı Diske Yaz
fs.writeFileSync(paths.outputHtml, htmlContent, 'utf8');

// 6. Sürüm Bilgisini Güncelle
try {
  fs.writeFileSync(paths.versionJson, JSON.stringify({
    version: Date.now(),
    updatedAt: new Date().toISOString()
  }, null, 2), 'utf8');
} catch (e) {}

console.log(`[Derleme Başarılı] Tam entegre ve kendi kendine yeten index.html üretildi (${(htmlContent.length / 1024 / 1024).toFixed(2)} MB).`);
