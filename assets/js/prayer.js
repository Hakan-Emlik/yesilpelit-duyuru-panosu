/**
 * YEŞİLPELİT ÖĞRENCİ YURDU - SAMSUN ATAKUM NAMAZ VAKİTLERİ VE FAZİLET TAKVİMİ MODÜLÜ
 * Kaynak: https://namaz-vakitleri.fazilettakvimi.com/samsun-atakum/2025
 *
 * Bu modül:
 * 1. TR_TIME üzerinden Europe/Istanbul saatini esas alır.
 * 2. Gömülü veya harici arşiv verisini (assets/data/fazilet_atakum.json) ve canlı API'yi destekler.
 * 3. Günün namaz vakitlerini, Hicrî tarihini, geçmiş/aktif/sıradaki vakit durumlarını ve ilerleme oranını ekrana basar.
 * 4. Gece yarısı gün geçişlerini otomatik algılar.
 * 5. Namaz vakitleri güncellendiğinde dinleyicileri (örn. app.js akşam namazı akışı) bilgilendirir.
 */

const PRAYER_MODULE = (() => {
  const FAZILET_DIRECT_API = 'https://backend.fazilettakvimi.com/content/public/daily?districtId=2025&lang=tr';

  // Varsayılan / Yedek Samsun Atakum temkinli vakitleri
  let prayerTimes = {
    name: 'Samsun Atakum',
    fajr: '05:48',
    sunrise: '07:34',
    dhuhr: '12:35',
    asr: '14:58',
    maghrib: '17:15',
    isha: '18:50'
  };

  let tomorrowPrayerTimes = null;
  let lastRawArchive = null;
  let lastRenderedDateStr = '';
  let currentHijriDate = '';
  let dataStatus = 'loading'; // 'live', 'archive', 'stale', 'fallback'
  const listeners = [];

  function onUpdate(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function notifyListeners() {
    listeners.forEach(fn => {
      try { fn(prayerTimes, tomorrowPrayerTimes); } catch (e) { console.error(e); }
    });
  }

  function getTodayStr() {
    if (typeof TR_TIME !== 'undefined') return TR_TIME.now().dateStr;
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
  }

  /**
   * Fazilet verisini uygular.
   * Hem arşiv formatını (gunler: { 'YYYY-MM-DD': { imsak, ... } })
   * hem de doğrudan API ham formatını (vakitler: [...]) destekler.
   */
  function applyFaziletData(data, sourceLabel) {
    if (!data) return false;
    lastRawArchive = data;

    const todayStr = getTodayStr();
    const tomorrowStr = (typeof TR_TIME !== 'undefined') ? TR_TIME.addDays(todayStr, 1) : todayStr;
    const bolge = 'Samsun Atakum';

    // 1. Arşiv Biçimi (gunler objesi)
    if (data.gunler && typeof data.gunler === 'object') {
      const todayRecord = data.gunler[todayStr];
      const tomorrowRecord = data.gunler[tomorrowStr];

      tomorrowPrayerTimes = tomorrowRecord ? {
        fajr: tomorrowRecord.imsak,
        sunrise: tomorrowRecord.gunes,
        dhuhr: tomorrowRecord.ogle,
        asr: tomorrowRecord.ikindi,
        maghrib: tomorrowRecord.aksam,
        isha: tomorrowRecord.yatsi
      } : null;

      if (todayRecord) {
        prayerTimes = {
          name: bolge,
          fajr: todayRecord.imsak || prayerTimes.fajr,
          sunrise: todayRecord.gunes || prayerTimes.sunrise,
          dhuhr: todayRecord.ogle || prayerTimes.dhuhr,
          asr: todayRecord.ikindi || prayerTimes.asr,
          maghrib: todayRecord.aksam || prayerTimes.maghrib,
          isha: todayRecord.yatsi || prayerTimes.isha
        };
        currentHijriDate = todayRecord.hicri || '';
        dataStatus = sourceLabel === 'live' ? 'live' : 'archive';
        lastRenderedDateStr = todayStr;
        updateUI(true);
        saveToCache(todayStr, prayerTimes, tomorrowPrayerTimes, currentHijriDate);
        notifyListeners();
        return true;
      }

      // Bugün arşivde yoksa en yakın günü bul
      const availableDates = Object.keys(data.gunler).sort();
      if (availableDates.length > 0) {
        const fallbackDate = availableDates[availableDates.length - 1];
        const rec = data.gunler[fallbackDate];
        prayerTimes = {
          name: bolge,
          fajr: rec.imsak || prayerTimes.fajr,
          sunrise: rec.gunes || prayerTimes.sunrise,
          dhuhr: rec.ogle || prayerTimes.dhuhr,
          asr: rec.ikindi || prayerTimes.asr,
          maghrib: rec.aksam || prayerTimes.maghrib,
          isha: rec.yatsi || prayerTimes.isha
        };
        currentHijriDate = rec.hicri || '';
        dataStatus = 'stale';
        lastRenderedDateStr = todayStr;
        updateUI(false, `Yaklaşık Vakit (${fallbackDate})`);
        notifyListeners();
        return false; // Daha taze kaynak aramaya devam etsin
      }
    }

    // 2. Ham Fazilet API Biçimi (vakitler dizisi)
    if (data.vakitler && Array.isArray(data.vakitler)) {
      const tz = data.bolge_saatdilimi || 'Europe/Istanbul';
      const formatTimeStr = (iso) => {
        if (!iso) return '';
        const d = new Date(iso);
        return new Intl.DateTimeFormat('tr-TR', {
          hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz
        }).format(d);
      };

      const tomorrowRec = data.vakitler.find(v => v.tarih === tomorrowStr);
      if (tomorrowRec) {
        tomorrowPrayerTimes = {
          fajr: formatTimeStr(tomorrowRec.imsak?.[0]?.tarih),
          sunrise: formatTimeStr(tomorrowRec.gunes?.[0]?.tarih),
          dhuhr: formatTimeStr(tomorrowRec.ogle?.[0]?.tarih),
          asr: formatTimeStr(tomorrowRec.ikindi?.[0]?.tarih),
          maghrib: formatTimeStr(tomorrowRec.aksam?.[0]?.tarih),
          isha: formatTimeStr(tomorrowRec.yatsi?.[0]?.tarih)
        };
      }

      let dayRecord = data.vakitler.find(v => v.tarih === todayStr);
      let isExact = true;
      if (!dayRecord) {
        dayRecord = data.vakitler[1] || data.vakitler[0];
        isExact = false;
      }

      if (dayRecord) {
        prayerTimes = {
          name: bolge,
          fajr: formatTimeStr(dayRecord.imsak?.[0]?.tarih) || prayerTimes.fajr,
          sunrise: formatTimeStr(dayRecord.gunes?.[0]?.tarih) || prayerTimes.sunrise,
          dhuhr: formatTimeStr(dayRecord.ogle?.[0]?.tarih) || prayerTimes.dhuhr,
          asr: formatTimeStr(dayRecord.ikindi?.[0]?.tarih) || prayerTimes.asr,
          maghrib: formatTimeStr(dayRecord.aksam?.[0]?.tarih) || prayerTimes.maghrib,
          isha: formatTimeStr(dayRecord.yatsi?.[0]?.tarih) || prayerTimes.isha
        };

        if (data.takvimler && Array.isArray(data.takvimler)) {
          const takvim = data.takvimler.find(t => t.tarih === todayStr) || data.takvimler[0];
          if (takvim && takvim.hicri_tarih) {
            currentHijriDate = takvim.hicri_tarih;
          }
        }

        dataStatus = isExact ? (sourceLabel === 'live' ? 'live' : 'archive') : 'stale';
        lastRenderedDateStr = todayStr;
        updateUI(isExact);
        if (isExact) saveToCache(todayStr, prayerTimes, tomorrowPrayerTimes, currentHijriDate);
        notifyListeners();
        return isExact;
      }
    }

    return false;
  }

  function saveToCache(dateStr, times, tomorrowTimes, hijri) {
    try {
      localStorage.setItem('fazilet_atakum_vakitleri', JSON.stringify({
        date: dateStr,
        times,
        tomorrowTimes,
        hijri,
        districtId: 2025,
        timestamp: Date.now()
      }));
    } catch (e) {}
  }

  function updateUI(isCurrentDay, customBadgeText) {
    const badge = document.getElementById('prayerLiveBadge');
    if (badge) {
      if (dataStatus === 'live') {
        badge.className = 'source-temkin is-live';
        badge.innerHTML = '<i class="fa-solid fa-circle-check text-gold-400"></i> Fazilet Takvimi Canlı';
      } else if (dataStatus === 'archive' && isCurrentDay) {
        badge.className = 'source-temkin is-live';
        badge.innerHTML = '<i class="fa-solid fa-calendar-check text-gold-400"></i> Fazilet Takvimi Güncel';
      } else {
        badge.className = 'source-temkin is-stale';
        badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${customBadgeText || 'Temkinli Yedek Vakitler'}`;
      }
    }

    if (currentHijriDate) {
      const hijriEl = document.getElementById('digitalHijri');
      if (hijriEl) {
        hijriEl.textContent = currentHijriDate;
        hijriEl.dataset.fazilet = 'true';
      }
    }

    renderPrayerCards();
  }

  async function fetchLivePrayerTimes() {
    const todayStr = getTodayStr();

    // 1. LocalStorage kontrolü (hızlı ilk boyama)
    try {
      const rawStored = localStorage.getItem('fazilet_atakum_vakitleri');
      if (rawStored) {
        const stored = JSON.parse(rawStored);
        if (stored.date === todayStr && stored.times) {
          prayerTimes = stored.times;
          if (stored.tomorrowTimes) tomorrowPrayerTimes = stored.tomorrowTimes;
          if (stored.hijri) currentHijriDate = stored.hijri;
          dataStatus = 'archive';
          lastRenderedDateStr = todayStr;
          updateUI(true);
          notifyListeners();
        }
      }
    } catch (e) {}

    // 2. Canlı ve yerel kaynakları sırayla dene
    const isHttp = window.location.protocol.startsWith('http');
    const endpoints = [];
    if (isHttp) {
      endpoints.push({ url: '/api/fazilet/atakum', type: 'live' });
      endpoints.push({ url: 'assets/data/fazilet_atakum.json', type: 'archive' });
    }
    endpoints.push({ url: FAZILET_DIRECT_API, type: 'live' });

    for (const ep of endpoints) {
      try {
        const res = await fetch(ep.url, { cache: 'no-cache' });
        if (res.ok) {
          const data = await res.json();
          if (applyFaziletData(data, ep.type)) {
            return;
          }
        }
      } catch (err) {}
    }
  }

  function getTimesArray() {
    return [
      { id: 'imsak',  name: 'İmsak',  subtitle: 'Sahur / Fecir', time: prayerTimes.fajr,    icon: 'fa-solid fa-star-and-crescent' },
      { id: 'gunes',  name: 'Güneş',  subtitle: 'İşrak Vakti',   time: prayerTimes.sunrise, icon: 'fa-solid fa-sun' },
      { id: 'ogle',   name: 'Öğle',   subtitle: 'Zuhr',          time: prayerTimes.dhuhr,   icon: 'fa-regular fa-sun' },
      { id: 'ikindi', name: 'İkindi', subtitle: 'Asr',           time: prayerTimes.asr,     icon: 'fa-solid fa-cloud-sun' },
      { id: 'aksam',  name: 'Akşam',  subtitle: 'Mağrib',        time: prayerTimes.maghrib, icon: 'fa-solid fa-cloud-moon' },
      { id: 'yatsi',  name: 'Yatsı',  subtitle: 'İşa',           time: prayerTimes.isha,    icon: 'fa-solid fa-moon' }
    ];
  }

  function calculateCurrentAndNext() {
    const timeInfo = (typeof TR_TIME !== 'undefined') ? TR_TIME.now() : null;
    const nowMinutes = timeInfo ? timeInfo.minutes : (new Date().getHours() * 60 + new Date().getMinutes());
    const nowSeconds = timeInfo ? timeInfo.second : new Date().getSeconds();
    const nowTotalSec = nowMinutes * 60 + nowSeconds;

    const parseM = (str) => {
      if (!str) return 0;
      const [h, m] = str.split(':').map(Number);
      return h * 60 + (m || 0);
    };

    const times = getTimesArray().map((p, index) => ({
      ...p,
      index,
      totalMinutes: parseM(p.time)
    }));

    let currentPrayer = times[times.length - 1];
    let nextPrayer = times[0];
    let windowTotalSec = 3600;
    let remainingSecTotal = 0;

    if (nowMinutes < times[0].totalMinutes) {
      // Gece yarısı ile imsak arası (Yatsı aktif, sıradaki İmsak)
      currentPrayer = times[times.length - 1];
      nextPrayer = times[0];
      const yatsiM = times[times.length - 1].totalMinutes;
      const imsakM = times[0].totalMinutes;
      windowTotalSec = ((1440 - yatsiM) + imsakM) * 60;
      remainingSecTotal = Math.max(0, imsakM * 60 - nowTotalSec);
    } else if (nowMinutes >= times[times.length - 1].totalMinutes) {
      // Yatsıdan sonra gece yarısına kadar
      currentPrayer = times[times.length - 1];
      nextPrayer = times[0];
      const yatsiM = times[times.length - 1].totalMinutes;
      const tomorrowImsakM = tomorrowPrayerTimes ? parseM(tomorrowPrayerTimes.fajr) : times[0].totalMinutes;
      windowTotalSec = ((1440 - yatsiM) + tomorrowImsakM) * 60;
      remainingSecTotal = Math.max(0, ((1440 * 60) - nowTotalSec) + tomorrowImsakM * 60);
    } else {
      // Gün içi vakitler
      let activeIdx = 0;
      for (let i = 0; i < times.length; i++) {
        if (nowMinutes >= times[i].totalMinutes) {
          activeIdx = i;
        }
      }
      currentPrayer = times[activeIdx];
      nextPrayer = times[(activeIdx + 1) % times.length];
      windowTotalSec = Math.max(60, (nextPrayer.totalMinutes - currentPrayer.totalMinutes) * 60);
      remainingSecTotal = Math.max(0, nextPrayer.totalMinutes * 60 - nowTotalSec);
    }

    const elapsedSec = Math.max(0, windowTotalSec - remainingSecTotal);
    const progressPercent = Math.min(100, Math.max(0, (elapsedSec / windowTotalSec) * 100));

    const pad = (n) => String(n).padStart(2, '0');
    const remHours = Math.floor(remainingSecTotal / 3600);
    const remMins = Math.floor((remainingSecTotal % 3600) / 60);
    const remSecs = remainingSecTotal % 60;
    const countdownString = `${pad(remHours)}:${pad(remMins)}:${pad(remSecs)}`;

    return { currentPrayer, nextPrayer, countdownString, progressPercent, nowMinutes, times };
  }

  function renderPrayerCards() {
    const grid = document.getElementById('prayerGrid');
    if (!grid) return;

    const { currentPrayer, nextPrayer, countdownString, progressPercent, nowMinutes, times } = calculateCurrentAndNext();

    grid.innerHTML = times.map(p => {
      const isActive = p.id === currentPrayer.id;
      const isNext = p.id === nextPrayer.id && !isActive;
      const isPassed = !isActive && !isNext && nowMinutes >= times[0].totalMinutes && p.totalMinutes < currentPrayer.totalMinutes;

      const stateClass = isActive ? 'active' : (isNext ? 'is-next' : (isPassed ? 'is-passed' : ''));
      const statusBadge = isActive
        ? '<span class="prayer-state-pill active-pill"><span class="prayer-active-dot"></span>Vakit İçinde</span>'
        : (isNext ? '<span class="prayer-state-pill next-pill">Sıradaki</span>' : '');

      return `
        <div class="prayer-card ${stateClass}" id="card-${p.id}">
          <div class="prayer-card-top">
            <div class="prayer-card-lead">
              <div class="prayer-card-icon">
                <i class="${p.icon}"></i>
              </div>
              <div class="prayer-name-stack">
                <div class="prayer-name">${p.name}</div>
              </div>
            </div>
            ${statusBadge}
          </div>
          <div class="prayer-time">${p.time}</div>
          ${isActive ? `<div class="prayer-card-progress"><div class="prayer-card-progress-fill" id="activePrayerBar" style="width: ${progressPercent.toFixed(1)}%"></div></div>` : ''}
        </div>
      `;
    }).join('');

    const cdLabel = document.getElementById('countdownLabel');
    const cdTime = document.getElementById('countdownTime');
    if (cdLabel) cdLabel.textContent = `${nextPrayer.name} Vaktine:`;
    if (cdTime) cdTime.textContent = countdownString;
  }

  function setupDrawer() {
    const btn = document.getElementById('btnToggleFazilet');
    const drawer = document.getElementById('faziletDrawer');
    if (!btn || !drawer) return;

    btn.addEventListener('click', () => {
      drawer.classList.toggle('open');
      const isOpen = drawer.classList.contains('open');
      btn.innerHTML = isOpen
        ? '<i class="fa-solid fa-chevron-up"></i> <span>Kapat</span>'
        : '<i class="fa-solid fa-calendar-days"></i> <span>Resmi Takvim</span>';
    });
  }

  function init() {
    setupDrawer();
    if (typeof EMBEDDED_FAZILET_DATA !== 'undefined' && EMBEDDED_FAZILET_DATA) {
      applyFaziletData(EMBEDDED_FAZILET_DATA, 'archive');
    } else {
      renderPrayerCards();
    }
    fetchLivePrayerTimes();

    // Her 20 dakikada bir arka planda vakitleri kontrol et (7/24 açık TV'ler için)
    setInterval(fetchLivePrayerTimes, 20 * 60 * 1000);

    setInterval(() => {
      const todayStr = getTodayStr();
      if (lastRenderedDateStr && lastRenderedDateStr !== todayStr) {
        if (lastRawArchive) applyFaziletData(lastRawArchive, dataStatus);
        fetchLivePrayerTimes();
      }

      const { currentPrayer, nextPrayer, countdownString, progressPercent } = calculateCurrentAndNext();
      const cdLabel = document.getElementById('countdownLabel');
      const cdTime = document.getElementById('countdownTime');
      if (cdLabel) cdLabel.textContent = `${nextPrayer.name} Vaktine:`;
      if (cdTime) cdTime.textContent = countdownString;

      const activeBar = document.getElementById('activePrayerBar');
      if (activeBar) activeBar.style.width = `${progressPercent.toFixed(1)}%`;

      const activeCard = document.getElementById(`card-${currentPrayer.id}`);
      if (!activeCard || !activeCard.classList.contains('active')) {
        renderPrayerCards();
      }
    }, 1000);
  }

  return {
    init,
    calculateCurrentAndNext,
    getPrayerTimes: () => ({ ...prayerTimes }),
    getPrayerTime: (id) => {
      const map = {
        imsak: prayerTimes.fajr,
        gunes: prayerTimes.sunrise,
        ogle: prayerTimes.dhuhr,
        ikindi: prayerTimes.asr,
        aksam: prayerTimes.maghrib,
        yatsi: prayerTimes.isha
      };
      return map[id] || null;
    },
    onUpdate
  };
})();
