/**
 * YEŞİLPELİT ÖĞRENCİ YURDU - DİJİTAL DUYURU PANOSU ANA UYGULAMA MANTIĞI
 * Canlı Saat, Akıllı Kronolojik Zaman Çizelgesi, Duyuru Şeridi, Günün Hikmeti, Kiosk/TV Modu ve Tema Yönetimi.
 */

const APP_MODULE = (() => {
  let programData = (typeof EMBEDDED_PROGRAM_DATA !== 'undefined' && EMBEDDED_PROGRAM_DATA) ? EMBEDDED_PROGRAM_DATA : null;
  let hikmetData = (typeof EMBEDDED_HIKMET_DATA !== 'undefined' && EMBEDDED_HIKMET_DATA) ? EMBEDDED_HIKMET_DATA : [];
  let duyuruData = (typeof EMBEDDED_DUYURU_DATA !== 'undefined' && EMBEDDED_DUYURU_DATA) ? EMBEDDED_DUYURU_DATA : null;

  let currentSelectedProgram = 'haftaici'; // 'haftaici', 'cumartesi', 'pazar'
  let userManuallySwitchedTab = false;
  let lastAutoDetectedType = null;
  let lastTimelineSignature = '';

  const DEFAULT_PROGRAM_CONFIG = {
    haftaici: {
      sekme: 'Hafta İçi',
      akisEtiketi: 'Hafta İçi Akışı',
      ikon: 'fa-solid fa-calendar-week text-gold-400',
      baslik: 'HAFTAİÇİ PROGRAMIMIZ',
      altBaslik: 'Düzenli Gün, Verimli Yarınlar — Günlük Zaman Çizelgesi Akışı',
      afisAciklama: 'Yeşilpelit Öğrenci Yurdu Resmi Hafta İçi Düzenli Gün Programıdır.',
      afis: 'assets/images/haftaici-programi.jpg',
      afisAlt: 'Yeşilpelit Hafta İçi Günlük Program Afişi',
      pdf: 'assets/docs/haftaici-programi.pdf',
      pdfAdi: 'Yesilpelit-Haftaici-Programi.pdf',
      akis: []
    },
    cumartesi: {
      sekme: 'Cumartesi',
      akisEtiketi: 'Cumartesi Akışı',
      ikon: 'fa-solid fa-tree text-gold-400',
      baslik: 'BİR HAFTASONU DAHA NASIL GÜZEL GEÇİRİLİR?',
      altBaslik: 'Manevi Sohbetler & Dahili Ders — Cumartesi Zaman Çizelgesi',
      afisAciklama: 'Yeşilpelit Öğrenci Yurdu Resmi Haftasonu Oryantasyon ve İntibak Programıdır.',
      afis: 'assets/images/haftasonu-programi.jpg',
      afisAlt: 'Yeşilpelit Haftasonu Afişi',
      pdf: 'assets/docs/haftasonu-programi.pdf',
      pdfAdi: 'Yesilpelit-Haftasonu-Programi.pdf',
      akis: []
    },
    pazar: {
      sekme: 'Pazar',
      akisEtiketi: 'Pazar Akışı',
      ikon: 'fa-solid fa-sun text-gold-400',
      baslik: 'PAZAR GÜNÜ DİNLENME & İNTİBAK PROGRAMI',
      altBaslik: 'Pazar Kahvaltısı (11:00) & Yeni Haftaya Hazırlık Akışı',
      afisAciklama: 'Pazar günleri kahvaltı 11:00\'de, akşam yemeği 18:00\'de servis edilmektedir.',
      afis: 'assets/images/haftasonu-programi.jpg',
      afisAlt: 'Yeşilpelit Pazar Afişi',
      pdf: 'assets/docs/haftasonu-programi.pdf',
      pdfAdi: 'Yesilpelit-Haftasonu-Programi.pdf',
      akis: []
    }
  };

  function getTodayScheduleType() {
    const day = (typeof TR_TIME !== 'undefined') ? TR_TIME.now().weekday : new Date().getDay();
    if (day === 6) return 'cumartesi';
    if (day === 0) return 'pazar';
    return 'haftaici';
  }

  function normalizeProgramType(type) {
    if (type === 'haftasonu') {
      const today = getTodayScheduleType();
      return today === 'pazar' ? 'pazar' : 'cumartesi';
    }
    if (type === 'cumartesi' || type === 'pazar' || type === 'haftaici') return type;
    return 'haftaici';
  }

  function getProgramConfig(type) {
    const norm = normalizeProgramType(type);
    if (!programData) return DEFAULT_PROGRAM_CONFIG[norm];

    if (norm === 'haftaici') {
      return programData.haftaici || DEFAULT_PROGRAM_CONFIG.haftaici;
    }
    if (norm === 'pazar') {
      return programData.pazar || programData.cumartesi || programData.haftasonu || DEFAULT_PROGRAM_CONFIG.pazar;
    }
    return programData.cumartesi || programData.haftasonu || DEFAULT_PROGRAM_CONFIG.cumartesi;
  }

  function parseTimeToMinutes(str) {
    if (!str) return 0;
    const match = String(str).trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return 0;
    return Number(match[1]) * 60 + Number(match[2]);
  }

  /**
   * Akış maddelerinin dinamik namaz saatlerini çözer, kronolojik sıraya dizer
   * ve çakışan etkinliklerde öncelik / süre kuralını hazırlar.
   */
  function buildResolvedSchedule(rawItems) {
    if (!Array.isArray(rawItems) || rawItems.length === 0) return [];

    // 1. Namaz vakitlerini ve açık başlangıç/bitiş dakikalarını çöz
    const preliminary = rawItems.map((item, rawIdx) => {
      let displayTime = item.saat || item.time || '';
      let explicitStart = null;
      let explicitEnd = null;
      let isDynamicPrayer = false;
      const duration = typeof item.sure === 'number' ? item.sure : (item.vakit ? 20 : null);

      if (item.vakit && typeof PRAYER_MODULE !== 'undefined') {
        const livePrayerTime = PRAYER_MODULE.getPrayerTime(item.vakit);
        if (livePrayerTime) {
          isDynamicPrayer = true;
          explicitStart = parseTimeToMinutes(livePrayerTime);
          if (duration) {
            explicitEnd = explicitStart + duration;
            displayTime = `${livePrayerTime} – ${TR_TIME.fromMinutes(explicitEnd)}`;
          } else {
            displayTime = livePrayerTime;
          }
        }
      }

      if (explicitStart === null) {
        if (displayTime.includes('–') || displayTime.includes('-')) {
          const parts = displayTime.split(/[-–]/);
          explicitStart = parseTimeToMinutes(parts[0]);
          explicitEnd = parseTimeToMinutes(parts[1]);
        } else {
          explicitStart = parseTimeToMinutes(displayTime);
          if (duration) {
            explicitEnd = explicitStart + duration;
          }
        }
      }

      const isNightRest = (item.baslik || item.title || '').toLowerCase().includes('istirahat') || explicitStart >= 23 * 60;

      return {
        rawIdx,
        time: displayTime,
        startLabel: TR_TIME ? TR_TIME.fromMinutes(explicitStart) : displayTime.split(/[-–]/)[0].trim(),
        title: item.baslik || item.title || '',
        desc: item.aciklama || item.desc || '',
        icon: item.ikon || item.icon || 'fa-solid fa-bell',
        startMins: explicitStart,
        explicitEnd,
        isDynamicPrayer,
        isNightRest,
        priority: item.oncelik || (isDynamicPrayer ? 2 : 1)
      };
    });

    // 2. Kronolojik olarak sırala (kışın akşam namazı 17:15'e indiğinde otomatik doğru sıraya geçer)
    preliminary.sort((a, b) => {
      if (a.startMins !== b.startMins) return a.startMins - b.startMins;
      return b.priority - a.priority;
    });

    // 3. Açık bitiş saati olmayan maddelerin bitişini bir sonraki maddenin başlangıcına bağla
    const firstMorningStart = preliminary[0] ? preliminary[0].startMins : (5 * 60 + 30);
    return preliminary.map((item, idx) => {
      let endMins = item.explicitEnd;
      if (endMins === null || endMins === undefined) {
        if (item.isNightRest) {
          endMins = 1440 + firstMorningStart; // Gece boyu sabaha kadar
        } else if (idx + 1 < preliminary.length) {
          endMins = preliminary[idx + 1].startMins;
        } else {
          endMins = 23 * 60;
        }
      }
      if (!item.isNightRest && endMins <= item.startMins) {
        endMins = item.startMins + 30;
      }
      return { ...item, endMins, sortedIdx: idx };
    });
  }

  function updateTodayBadges() {
    const todayType = getTodayScheduleType();
    const map = {
      haftaici: document.getElementById('todayBadgeHaftaici'),
      cumartesi: document.getElementById('todayBadgeCumartesi'),
      pazar: document.getElementById('todayBadgePazar')
    };
    Object.keys(map).forEach(key => {
      if (map[key]) {
        map[key].style.display = (key === todayType) ? 'inline-block' : 'none';
      }
    });
  }

  function selectProgram(type, isManual = true) {
    const normalized = normalizeProgramType(type);
    currentSelectedProgram = normalized;
    if (isManual) userManuallySwitchedTab = true;

    const config = getProgramConfig(normalized);

    // Sekme Butonlarını Güncelle
    const tabMap = {
      haftaici: document.getElementById('btnTabHaftaici'),
      cumartesi: document.getElementById('btnTabCumartesi'),
      pazar: document.getElementById('btnTabPazar')
    };
    Object.keys(tabMap).forEach(key => {
      const btn = tabMap[key];
      if (!btn) return;
      const isSelected = key === normalized;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    // Başlık ve İkon
    const iconEl = document.getElementById('programHeaderIcon');
    const titleEl = document.getElementById('programHeaderTitle');
    const subTitleEl = document.getElementById('programHeaderSubtitle');
    if (iconEl) iconEl.className = config.ikon || config.icon || 'fa-solid fa-calendar-day';
    if (titleEl) titleEl.textContent = config.baslik || config.title || '';
    if (subTitleEl) subTitleEl.textContent = config.altBaslik || config.subtitle || '';

    // Afiş
    const posterImg = document.getElementById('activePosterImg');
    const modalImg = document.getElementById('modalPosterImg');
    const posterSrc = config.afisB64 || config.afis || config.posterSrc || '';
    const posterAlt = config.afisAlt || config.posterAlt || 'Program Afişi';
    if (posterImg) {
      posterImg.src = posterSrc;
      posterImg.alt = posterAlt;
    }
    if (modalImg) {
      modalImg.src = posterSrc;
      modalImg.alt = posterAlt;
    }

    // Alt Açıklama
    const captionText = document.getElementById('captionText');
    if (captionText) captionText.textContent = config.afisAciklama || config.caption || '';

    // PDF İndir Butonu
    const downloadBtn = document.getElementById('downloadPdfBtn');
    if (downloadBtn) {
      downloadBtn.href = config.pdfB64 || config.pdf || config.pdfUrl || '#';
      downloadBtn.download = config.pdfAdi || config.pdfName || 'Yesilpelit-Program.pdf';
    }

    // Zorunlu yeniden çizim için imzayı sıfırla
    lastTimelineSignature = '';
    updateCurrentActivity();
  }

  function updateLiveClock() {
    const timeInfo = (typeof TR_TIME !== 'undefined') ? TR_TIME.now() : null;
    const now = timeInfo ? timeInfo.date : new Date();

    const timeEl = document.getElementById('digitalClock');
    if (timeEl) {
      const h = String(timeInfo ? timeInfo.hour : now.getHours()).padStart(2, '0');
      const m = String(timeInfo ? timeInfo.minute : now.getMinutes()).padStart(2, '0');
      const s = String(timeInfo ? timeInfo.second : now.getSeconds()).padStart(2, '0');
      timeEl.textContent = `${h}:${m}:${s}`;
    }

    const dateEl = document.getElementById('digitalDate');
    if (dateEl) {
      dateEl.textContent = (typeof TR_TIME !== 'undefined')
        ? TR_TIME.formatLongDate(now)
        : now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
    }

    const hijriEl = document.getElementById('digitalHijri');
    if (hijriEl && !hijriEl.dataset.fazilet) {
      hijriEl.textContent = (typeof TR_TIME !== 'undefined')
        ? TR_TIME.formatHijriFallback(now)
        : 'Hicrî Takvim';
    }

    // Gece yarısı gün değiştiyse rozetleri ve otomatik seçili günü güncelle
    const todayType = getTodayScheduleType();
    if (lastAutoDetectedType !== todayType) {
      lastAutoDetectedType = todayType;
      updateTodayBadges();
      if (!userManuallySwitchedTab) {
        selectProgram(todayType, false);
        return;
      }
    }

    updateCurrentActivity();
  }

  function updateCurrentActivity() {
    const config = getProgramConfig(currentSelectedProgram);
    const rawItems = config.akis || config.timeline || [];
    const parsedItems = buildResolvedSchedule(rawItems);
    if (parsedItems.length === 0) return;

    const timeInfo = (typeof TR_TIME !== 'undefined') ? TR_TIME.now() : null;
    const currentMins = timeInfo ? timeInfo.minutes : (new Date().getHours() * 60 + new Date().getMinutes());
    const currentSecs = timeInfo ? timeInfo.second : new Date().getSeconds();
    const firstMorningMins = parsedItems[0].startMins;
    const nightItem = parsedItems.find(it => it.isNightRest);
    const nightStartMins = nightItem ? nightItem.startMins : 23 * 60;

    let activeItem = null;
    let nextItem = null;

    // 1. Gece İstirahat dönemi (23:00 - sabah ilk madde)
    if (currentMins >= nightStartMins || currentMins < firstMorningMins) {
      activeItem = nightItem || {
        sortedIdx: parsedItems.length - 1,
        time: '23:00 – 05:30',
        startLabel: '23:00',
        title: 'Gece İstirahati',
        desc: 'Yurt içi sessizlik ve dinlenme vakti — 23:00\'te kapılar kilitlenir',
        icon: 'fa-solid fa-bed',
        startMins: nightStartMins,
        endMins: 1440 + firstMorningMins
      };
      nextItem = parsedItems[0];
    } else {
      // 2. Şu anki dakikayı kapsayan tüm adayları bul (çakışma çözümü: yüksek öncelik / kısa süre kazanır)
      const activeCandidates = parsedItems.filter(it => !it.isNightRest && currentMins >= it.startMins && currentMins < it.endMins);
      if (activeCandidates.length > 0) {
        activeCandidates.sort((a, b) => {
          if (b.priority !== a.priority) return b.priority - a.priority;
          return (a.endMins - a.startMins) - (b.endMins - b.startMins);
        });
        activeItem = activeCandidates[0];
      } else {
        // Arada boşluk varsa en son başlamış maddeyi baz al
        for (let i = parsedItems.length - 1; i >= 0; i--) {
          if (!parsedItems[i].isNightRest && currentMins >= parsedItems[i].startMins) {
            activeItem = parsedItems[i];
            break;
          }
        }
      }

      // 3. Sıradaki madde: başlangıç saati şu andan ileride olan ilk madde
      nextItem = parsedItems.find(it => it.startMins > currentMins) || parsedItems[0];
    }

    if (!activeItem) {
      activeItem = parsedItems[0];
      nextItem = parsedItems[1] || parsedItems[0];
    }

    // Aktif etkinliğin ilerleme yüzdesini hesapla
    let actElapsedSec = 0;
    let actTotalSec = 1800;
    if (currentMins < firstMorningMins && activeItem.startMins >= nightStartMins) {
      actTotalSec = ((1440 - activeItem.startMins) + firstMorningMins) * 60;
      actElapsedSec = ((1440 - activeItem.startMins) + currentMins) * 60 + currentSecs;
    } else {
      actTotalSec = Math.max(60, (activeItem.endMins - activeItem.startMins) * 60);
      actElapsedSec = Math.max(0, (currentMins - activeItem.startMins) * 60 + currentSecs);
    }
    const actProgressPct = Math.min(100, Math.max(0, (actElapsedSec / actTotalSec) * 100));

    // DOM Güncelle
    const timeEl = document.getElementById('currentActivityTime');
    const titleEl = document.getElementById('currentActivityTitle');
    const descEl = document.getElementById('currentActivityDesc');
    const iconEl = document.getElementById('currentActivityIcon');
    const nextTextEl = document.getElementById('nextActivityText');
    const countdownEl = document.getElementById('activityCountdownTime');
    const periodLabelEl = document.getElementById('currentPeriodLabel');
    const progressEl = document.getElementById('activityProgressFill');

    if (timeEl) timeEl.textContent = activeItem.time;
    if (titleEl) titleEl.textContent = activeItem.title;
    if (descEl) descEl.textContent = activeItem.desc;
    if (iconEl) iconEl.className = activeItem.icon || 'fa-solid fa-bell';
    if (periodLabelEl) {
      periodLabelEl.textContent = config.akisEtiketi || 'Günlük Akış';
    }
    if (progressEl) {
      progressEl.style.width = `${actProgressPct.toFixed(1)}%`;
    }

    if (nextItem) {
      if (nextTextEl) {
        nextTextEl.textContent = `${nextItem.startLabel} — ${nextItem.title}`;
      }

      if (countdownEl) {
        const nowTotalSec = currentMins * 60 + currentSecs;
        let targetSec = nextItem.startMins * 60;
        if (targetSec <= nowTotalSec) {
          targetSec += 1440 * 60;
        }
        const remSec = Math.max(0, targetSec - nowTotalSec);
        const h = Math.floor(remSec / 3600);
        const m = Math.floor((remSec % 3600) / 60);
        const s = String(remSec % 60).padStart(2, '0');
        countdownEl.textContent = (h > 0 ? `${h} sa ` : '') + `${m} dk ${s} sn`;
      }
    }

    renderScheduleTimeline(parsedItems, activeItem, nextItem, currentMins, firstMorningMins, nightStartMins, config);
  }

  function renderScheduleTimeline(parsedItems, activeItem, nextItem, currentMins, firstMorningMins, nightStartMins, config) {
    const listEl = document.getElementById('scheduleTimelineList');
    const countBadgeEl = document.getElementById('timelineCountBadge');
    const titleLabelEl = document.getElementById('timelineHeaderTitle');
    if (!listEl) return;

    const signature = `${currentSelectedProgram}|${activeItem ? activeItem.sortedIdx : -1}|${nextItem ? nextItem.sortedIdx : -1}|${parsedItems.map(i => i.time).join(',')}`;
    if (signature === lastTimelineSignature) return;
    lastTimelineSignature = signature;

    if (titleLabelEl) {
      titleLabelEl.textContent = `${config.sekme || 'Günlük'} Zaman Çizelgesi`;
    }
    if (countBadgeEl) {
      countBadgeEl.textContent = `${parsedItems.length} Etkinlik`;
    }

    const isLateNightEarlyMorning = currentMins < firstMorningMins;

    listEl.innerHTML = parsedItems.map(it => {
      const isActive = activeItem && it.sortedIdx === activeItem.sortedIdx;
      const isNext = !isActive && nextItem && it.sortedIdx === nextItem.sortedIdx;
      let isPast = false;
      if (!isActive && !isNext) {
        if (isLateNightEarlyMorning) {
          isPast = false;
        } else if (currentMins >= nightStartMins) {
          isPast = !it.isNightRest;
        } else {
          isPast = it.endMins <= currentMins;
        }
      }

      const rowClass = isActive ? 'is-active' : (isNext ? 'is-next' : (isPast ? 'is-past' : ''));
      const badgeHtml = isActive
        ? '<span class="timeline-status-tag tag-active">ŞU AN</span>'
        : (isNext ? '<span class="timeline-status-tag tag-next">SIRADAKİ</span>' : '');
      const prayerTagHtml = it.isDynamicPrayer
        ? '<span class="timeline-fazilet-chip" title="Fazilet Takvimi vaktine göre otomatik ayarlanır"><i class="fa-solid fa-mosque"></i> Vakitli</span>'
        : '';

      return `
        <div class="timeline-step-row ${rowClass}" data-idx="${it.sortedIdx}">
          <div class="timeline-step-marker">
            <span class="timeline-dot"><i class="${isPast ? 'fa-solid fa-check' : it.icon}"></i></span>
          </div>
          <div class="timeline-step-time">${it.time}</div>
          <div class="timeline-step-info">
            <div class="timeline-step-title-row">
              <span class="timeline-step-title">${it.title}</span>
              ${prayerTagHtml}
              ${badgeHtml}
            </div>
            <p class="timeline-step-desc">${it.desc}</p>
          </div>
        </div>
      `;
    }).join('');

    // Aktif satırı kendi kutusu içinde yumuşakça ortala (sayfayı kaydırmadan)
    requestAnimationFrame(() => {
      const activeRow = listEl.querySelector('.timeline-step-row.is-active');
      if (activeRow && listEl.scrollHeight > listEl.clientHeight) {
        const targetTop = activeRow.offsetTop - (listEl.clientHeight / 2) + (activeRow.clientHeight / 2);
        listEl.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
    });
  }

  // ==========================================
  // KAYAN DUYURU ŞERİDİ (ANNOUNCEMENT TICKER)
  // ==========================================
  function initAnnouncements() {
    const bar = document.getElementById('announcementBar');
    const track = document.getElementById('announcementTrack');
    const labelEl = document.getElementById('announcementLabelText');
    if (!bar || !track) return;

    if (!duyuruData || duyuruData.aktif === false || !Array.isArray(duyuruData.duyurular) || duyuruData.duyurular.length === 0) {
      bar.style.display = 'none';
      return;
    }

    bar.style.display = 'flex';
    if (labelEl && duyuruData.baslik) {
      labelEl.textContent = duyuruData.baslik;
    }

    const duration = Number(duyuruData.hizSaniye) > 10 ? Number(duyuruData.hizSaniye) : 42;
    track.style.setProperty('--ticker-duration', `${duration}s`);

    const buildItemsHtml = () => duyuruData.duyurular.map(d => {
      const typeClass = d.tur ? `ticker-pill-${d.tur}` : 'ticker-pill-bilgi';
      return `
        <div class="ticker-item">
          <span class="ticker-pill ${typeClass}">
            <i class="${d.ikon || 'fa-solid fa-bullhorn'}"></i>
            ${d.etiket || 'DUYURU'}
          </span>
          <span class="ticker-text">${d.metin || ''}</span>
          <span class="ticker-sep">✦</span>
        </div>
      `;
    }).join('');

    // Kesintisiz sonsuz akış için içeriği iki kez yan yana yerleştir
    const singlePass = buildItemsHtml();
    track.innerHTML = `<div class="ticker-pass">${singlePass}</div><div class="ticker-pass" aria-hidden="true">${singlePass}</div>`;
  }

  function setupLightbox() {
    const poster = document.getElementById('posterTrigger');
    const modal = document.getElementById('posterModal');
    const closeBtn = document.getElementById('closePosterModal');

    if (poster && modal) {
      poster.addEventListener('click', () => {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    }

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
          document.body.style.overflow = '';
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }

  function setupKioskMode() {
    const btn = document.getElementById('btnToggleKiosk');
    if (!btn) return;

    const syncKioskButton = (isActive) => {
      document.body.classList.toggle('tv-kiosk-mode', isActive);
      btn.innerHTML = isActive
        ? '<i class="fa-solid fa-compress text-gold-400"></i>'
        : '<i class="fa-solid fa-tv"></i>';
      btn.title = isActive ? 'TV / Pano Modundan Çık (ESC)' : 'Pano / TV Modu (Tam Ekran)';
    };

    btn.addEventListener('click', () => {
      const willEnter = !document.body.classList.contains('tv-kiosk-mode');
      if (willEnter) {
        syncKioskButton(true);
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else {
        syncKioskButton(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    });

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && document.body.classList.contains('tv-kiosk-mode')) {
        syncKioskButton(false);
      } else if (document.fullscreenElement && !document.body.classList.contains('tv-kiosk-mode')) {
        syncKioskButton(true);
      }
    });
  }

  function setupThemeToggle() {
    const btn = document.getElementById('btnToggleTheme');
    if (!btn) return;

    const savedTheme = localStorage.getItem('yesilpelit_theme');
    if (savedTheme === 'dark') {
      document.body.classList.add('dark-mode');
      btn.innerHTML = '<i class="fa-solid fa-sun text-gold-400"></i>';
    }

    btn.addEventListener('click', () => {
      document.body.classList.toggle('dark-mode');
      const isDark = document.body.classList.contains('dark-mode');
      localStorage.setItem('yesilpelit_theme', isDark ? 'dark' : 'light');
      btn.innerHTML = isDark
        ? '<i class="fa-solid fa-sun text-gold-400"></i>'
        : '<i class="fa-solid fa-moon"></i>';
    });
  }

  function setupPrintAction() {
    const btn = document.getElementById('btnPrintSchedule');
    if (btn) {
      btn.addEventListener('click', () => window.print());
    }
  }

  // ==========================================
  // GÜNÜN HİKMET KÖŞESİ (ÂYET-İ KERÎME VE HADÎS-İ ŞERÎF)
  // ==========================================
  let activeHikmetIndex = 0;
  let activeHikmetTab = 'ayet'; // 'ayet', 'hadis', 'dual'
  let hikmetProgressTimer = null;
  let hikmetProgressPercent = 0;
  let isHikmetManuallyPaused = false;
  const HIKMET_CYCLE_DURATION = 15000;

  function getTodayHikmetIndex() {
    if (!hikmetData || hikmetData.length === 0) return 0;
    const dayNum = (typeof TR_TIME !== 'undefined') ? TR_TIME.dayOfYear() : 1;
    return dayNum % hikmetData.length;
  }

  function initHikmetSection() {
    if (!hikmetData || hikmetData.length === 0) return;
    activeHikmetIndex = getTodayHikmetIndex();
    renderHikmet();
    startHikmetAutoCycle();

    const card = document.getElementById('hikmetCard');
    if (card) {
      card.addEventListener('mouseenter', () => { if (!isHikmetManuallyPaused) pauseHikmetAutoCycle(); });
      card.addEventListener('mouseleave', () => { if (!isHikmetManuallyPaused) startHikmetAutoCycle(); });
    }
  }

  function renderHikmet() {
    if (!hikmetData || hikmetData.length === 0) return;
    const item = hikmetData[activeHikmetIndex];
    if (!item) return;

    const counterEl = document.getElementById('hikmetCounter');
    const dateTagEl = document.getElementById('hikmetDateTag');
    if (counterEl) {
      counterEl.innerHTML = `<i class="fa-regular fa-compass"></i> Hikmet ${activeHikmetIndex + 1} / ${hikmetData.length}`;
    }
    if (dateTagEl) {
      dateTagEl.textContent = item.topic || 'Günün Öğüdü';
    }

    const tabAyet = document.getElementById('tabAyetBtn');
    const tabHadis = document.getElementById('tabHadisBtn');
    const tabDual = document.getElementById('tabDualBtn');
    [tabAyet, tabHadis, tabDual].forEach(b => {
      if (b) {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      }
    });

    if (activeHikmetTab === 'ayet' && tabAyet) {
      tabAyet.classList.add('active');
      tabAyet.setAttribute('aria-selected', 'true');
    } else if (activeHikmetTab === 'hadis' && tabHadis) {
      tabHadis.classList.add('active');
      tabHadis.setAttribute('aria-selected', 'true');
    } else if (activeHikmetTab === 'dual' && tabDual) {
      tabDual.classList.add('active');
      tabDual.setAttribute('aria-selected', 'true');
    }

    const bodyEl = document.getElementById('hikmetBody');
    if (!bodyEl) return;

    if (activeHikmetTab === 'ayet') {
      bodyEl.innerHTML = `
        <div class="hikmet-single-view">
          <div class="hikmet-type-indicator">
            <i class="fa-solid fa-book-open"></i> GÜNÜN ÂYET-İ KERÎMESİ
          </div>
          <div class="hikmet-arabic-wrap">
            <div class="hikmet-arabic-text" dir="rtl">${item.ayet.arabic}</div>
          </div>
          <div class="hikmet-turkish-wrap">
            <div class="hikmet-turkish-text">${item.ayet.turkish}</div>
          </div>
          <div class="hikmet-meta-row">
            <div class="hikmet-source-tag">
              <i class="fa-solid fa-bookmark text-gold-400"></i> ${item.ayet.source}
            </div>
          </div>
          <div class="hikmet-reflection-box">
            <i class="fa-solid fa-lightbulb text-gold-400"></i>
            <span><strong>Tefekkür:</strong> ${item.reflection}</span>
          </div>
        </div>
      `;
    } else if (activeHikmetTab === 'hadis') {
      bodyEl.innerHTML = `
        <div class="hikmet-single-view">
          <div class="hikmet-type-indicator">
            <i class="fa-solid fa-feather-pointed"></i> GÜNÜN HADÎS-İ ŞERÎFİ
          </div>
          <div class="hikmet-arabic-wrap">
            <div class="hikmet-arabic-text" dir="rtl">${item.hadis.arabic}</div>
          </div>
          <div class="hikmet-turkish-wrap">
            <div class="hikmet-turkish-text">${item.hadis.turkish}</div>
          </div>
          <div class="hikmet-meta-row">
            <div class="hikmet-source-tag">
              <i class="fa-solid fa-bookmark text-gold-400"></i> ${item.hadis.source}
            </div>
          </div>
          <div class="hikmet-reflection-box">
            <i class="fa-solid fa-lightbulb text-gold-400"></i>
            <span><strong>Tefekkür:</strong> ${item.reflection}</span>
          </div>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <div class="hikmet-dual-wrapper">
          <div class="hikmet-dual-grid">
            <div class="hikmet-mini-card">
              <div class="hikmet-type-indicator">
                <i class="fa-solid fa-book-open"></i> ÂYET-İ KERÎME
              </div>
              <div class="hikmet-arabic-text" dir="rtl">${item.ayet.arabic}</div>
              <div class="hikmet-turkish-text">${item.ayet.turkish}</div>
              <div class="hikmet-source-tag" style="margin: auto auto 0;">
                <i class="fa-solid fa-bookmark text-gold-400"></i> ${item.ayet.source}
              </div>
            </div>
            <div class="hikmet-mini-card">
              <div class="hikmet-type-indicator">
                <i class="fa-solid fa-feather-pointed"></i> HADÎS-İ ŞERÎF
              </div>
              <div class="hikmet-arabic-text" dir="rtl">${item.hadis.arabic}</div>
              <div class="hikmet-turkish-text">${item.hadis.turkish}</div>
              <div class="hikmet-source-tag" style="margin: auto auto 0;">
                <i class="fa-solid fa-bookmark text-gold-400"></i> ${item.hadis.source}
              </div>
            </div>
          </div>
          <div class="hikmet-reflection-box">
            <i class="fa-solid fa-lightbulb text-gold-400"></i>
            <span><strong>Tefekkür:</strong> ${item.reflection}</span>
          </div>
        </div>
      `;
    }
  }

  function switchHikmetTab(tab) {
    activeHikmetTab = tab;
    renderHikmet();
    resetHikmetProgress();
  }

  function nextHikmet() {
    if (!hikmetData || hikmetData.length === 0) return;
    activeHikmetIndex = (activeHikmetIndex + 1) % hikmetData.length;
    renderHikmet();
    resetHikmetProgress();
  }

  function prevHikmet() {
    if (!hikmetData || hikmetData.length === 0) return;
    activeHikmetIndex = (activeHikmetIndex - 1 + hikmetData.length) % hikmetData.length;
    renderHikmet();
    resetHikmetProgress();
  }

  function randomHikmet() {
    if (!hikmetData || hikmetData.length <= 1) return;
    let nextIdx = activeHikmetIndex;
    while (nextIdx === activeHikmetIndex) {
      nextIdx = Math.floor(Math.random() * hikmetData.length);
    }
    activeHikmetIndex = nextIdx;
    renderHikmet();
    resetHikmetProgress();
  }

  function toggleHikmetPause() {
    isHikmetManuallyPaused = !isHikmetManuallyPaused;
    const btn = document.getElementById('btnPauseHikmet');
    if (isHikmetManuallyPaused) {
      pauseHikmetAutoCycle();
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-play"></i>';
        btn.title = 'Otomatik Geçişi Başlat';
      }
    } else {
      startHikmetAutoCycle();
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        btn.title = 'Otomatik Geçişi Duraklat';
      }
    }
  }

  function copyHikmetText() {
    if (!hikmetData || hikmetData.length === 0) return;
    const item = hikmetData[activeHikmetIndex];
    if (!item) return;

    let text = '';
    if (activeHikmetTab === 'ayet') {
      text = `📖 Âyet-i Kerîme:\n${item.ayet.arabic}\n\n"${item.ayet.turkish}"\n(${item.ayet.source})\n\n💡 Tefekkür: ${item.reflection}\n— Yeşilpelit Öğrenci Yurdu`;
    } else if (activeHikmetTab === 'hadis') {
      text = `🕊️ Hadîs-i Şerîf:\n${item.hadis.arabic}\n\n"${item.hadis.turkish}"\n(${item.hadis.source})\n\n💡 Tefekkür: ${item.reflection}\n— Yeşilpelit Öğrenci Yurdu`;
    } else {
      text = `📖 Âyet-i Kerîme: "${item.ayet.turkish}" (${item.ayet.source})\n\n🕊️ Hadîs-i Şerîf: "${item.hadis.turkish}" (${item.hadis.source})\n\n💡 Tefekkür: ${item.reflection}\n— Yeşilpelit Öğrenci Yurdu`;
    }

    navigator.clipboard.writeText(text).then(() => {
      const btn = document.getElementById('btnCopyHikmet');
      if (btn) {
        const orig = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check" style="color: #22c55e;"></i>';
        setTimeout(() => { btn.innerHTML = orig; }, 1500);
      }
    }).catch(() => {});
  }

  function startHikmetAutoCycle() {
    pauseHikmetAutoCycle();
    const progressEl = document.getElementById('hikmetProgressFill');

    hikmetProgressTimer = setInterval(() => {
      hikmetProgressPercent += (100 / (HIKMET_CYCLE_DURATION / 100));
      if (progressEl) progressEl.style.width = `${Math.min(hikmetProgressPercent, 100)}%`;
      if (hikmetProgressPercent >= 100) {
        hikmetProgressPercent = 0;
        if (activeHikmetTab === 'ayet') {
          activeHikmetTab = 'hadis';
        } else if (activeHikmetTab === 'hadis') {
          activeHikmetTab = 'ayet';
          if (hikmetData && hikmetData.length > 0) {
            activeHikmetIndex = (activeHikmetIndex + 1) % hikmetData.length;
          }
        } else if (activeHikmetTab === 'dual') {
          if (hikmetData && hikmetData.length > 0) {
            activeHikmetIndex = (activeHikmetIndex + 1) % hikmetData.length;
          }
        }
        renderHikmet();
      }
    }, 100);
  }

  function pauseHikmetAutoCycle() {
    if (hikmetProgressTimer) {
      clearInterval(hikmetProgressTimer);
      hikmetProgressTimer = null;
    }
  }

  function resetHikmetProgress() {
    hikmetProgressPercent = 0;
    const progressEl = document.getElementById('hikmetProgressFill');
    if (progressEl) progressEl.style.width = '0%';
  }

  async function loadDataIfStandalone() {
    if (!programData) {
      try {
        const res = await fetch('assets/data/program.json');
        if (res.ok) programData = await res.json();
      } catch (e) {}
    }

    if (!hikmetData || hikmetData.length === 0) {
      try {
        const res = await fetch('assets/data/hikmet.json');
        if (res.ok) hikmetData = await res.json();
      } catch (e) {}
    }

    if (!duyuruData) {
      try {
        const res = await fetch('assets/data/duyurular.json');
        if (res.ok) duyuruData = await res.json();
      } catch (e) {}
    }
  }

  async function init() {
    await loadDataIfStandalone();

    const todayType = getTodayScheduleType();
    lastAutoDetectedType = todayType;
    updateTodayBadges();
    selectProgram(todayType, false);

    initAnnouncements();
    updateLiveClock();
    setInterval(updateLiveClock, 1000);
    setupLightbox();
    setupKioskMode();
    setupThemeToggle();
    setupPrintAction();
    initHikmetSection();

    // Namaz vakti güncellendiğinde akışı ve zaman çizelgesini tazele
    if (typeof PRAYER_MODULE !== 'undefined') {
      PRAYER_MODULE.onUpdate(() => {
        lastTimelineSignature = '';
        updateCurrentActivity();
      });
    }
  }

  return {
    init,
    selectProgram,
    switchHikmetTab,
    nextHikmet,
    prevHikmet,
    randomHikmet,
    toggleHikmetPause,
    copyHikmetText
  };
})();
