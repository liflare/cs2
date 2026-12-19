/* ============================================================
   HOMEPAGE LOGIC — SYMMETRIC EDGE-TO-EDGE WAVE GALLERY
   ============================================================ */

const sliderContainer = document.getElementById('map-grid');
const searchInput = document.getElementById('search');

let allMaps = [];
let filteredMaps = [];
let activeIndex = 0;
const EDGE_PADS = 8; // Сколько декоративных полосок-хвостов по краям, чтобы дуга всегда касалась краёв экрана

async function init() {
  const indexRes = await fetch('data/maps-index.json');
  const index = await indexRes.json();

  allMaps = await Promise.all(index.map(async (m) => {
    try {
      const res = await fetch(`data/maps/${m.id}.json`);
      const data = await res.json();
      return {
        ...m,
        lineupCount: (data.lineups || []).length,
        strategyCount: (data.strategies || []).length,
      };
    } catch (e) {
      return { ...m, lineupCount: 0, strategyCount: 0 };
    }
  }));

  filteredMaps = [...allMaps];
  activeIndex = Math.floor(filteredMaps.length / 2);

  addSliderNav();
  bindGestures();
  buildFanGallery();
}

function createPadSlide() {
  const pad = document.createElement('div');
  pad.className = 'fan-slide pad-slide';
  pad.innerHTML = `<div class="slide-bg" style="background: rgba(255, 255, 255, 0.04);"></div>`;
  return pad;
}

function buildFanGallery() {
  sliderContainer.innerHTML = '';

  if (filteredMaps.length === 0) {
    sliderContainer.innerHTML = `<div class="empty-state">Карта не найдена</div>`;
    return;
  }

  // 1. Левый декоративный хвост
  for (let i = 0; i < EDGE_PADS; i++) {
    sliderContainer.appendChild(createPadSlide());
  }

  // 2. Твои настоящие карты с кнопкой загрузки фото
  filteredMaps.forEach((m, idx) => {
    const isFull = m.lineupCount >= 5;
    const bgImage = m.cover || m.thumb;

    const slide = document.createElement('a');
    slide.href = `map.html?map=${m.id}`;
    slide.className = 'fan-slide real-slide';

    slide.innerHTML = `
      <div class="slide-bg" style="background-image:url('${bgImage}')"></div>
      <div class="slide-content">
        <span class="status-tag" data-full="${isFull}">${isFull ? 'Готово' : 'Шаблон'}</span>
        <button type="button" class="change-cover-btn" title="Заменить фото карточки">📷 Фото</button>
        <h3>${m.name}</h3>
        <div class="meta">${m.lineupCount} раскидок · ${m.strategyCount} стратегий</div>
      </div>
    `;

    // Клик по кнопке "📷 Фото" открывает выбор картинки с ПК
    const coverBtn = slide.querySelector('.change-cover-btn');
    coverBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.onchange = async (ev) => {
        const file = ev.target.files[0];
        if (!file) return;

        coverBtn.textContent = '⏳...';
        const reader = new FileReader();
        reader.onload = async (readEv) => {
          try {
            const resp = await fetch('http://localhost:3000/api/update-cover', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mapId: m.id, imageBase64: readEv.target.result })
            });
            const resData = await resp.json();
            if (resData.success) {
              slide.querySelector('.slide-bg').style.backgroundImage = `url('${resData.newCover}')`;
              m.cover = resData.newCover;
              coverBtn.textContent = '✔ Готово';
              setTimeout(() => { coverBtn.textContent = '📷 Фото'; }, 1500);
            } else {
              alert('Ошибка: ' + resData.error);
              coverBtn.textContent = '📷 Фото';
            }
          } catch (err) {
            alert('❌ Запустите сервер в терминале: node server.js');
            coverBtn.textContent = '📷 Фото';
          }
        };
        reader.readAsDataURL(file);
      };
      fileInput.click();
    });

    // Клик по самой карточке
    slide.addEventListener('click', (e) => {
      if (idx !== activeIndex) {
        e.preventDefault();
        activeIndex = idx;
        updateFanPositions();
      }
    });

    sliderContainer.appendChild(slide);
  });

  // 3. Правый декоративный хвост
  for (let i = 0; i < EDGE_PADS; i++) {
    sliderContainer.appendChild(createPadSlide());
  }

  updateFanPositions();
}

function updateFanPositions() {
  const allSlides = sliderContainer.querySelectorAll('.fan-slide');
  const centerDomIndex = EDGE_PADS + activeIndex;

  allSlides.forEach((slide, domIdx) => {
    const dist = Math.abs(domIdx - centerDomIndex);
    slide.dataset.offset = dist <= 8 ? dist : 'hidden';
  });
}

function stepSlide(dir) {
  if (filteredMaps.length === 0) return;
  const nextIndex = activeIndex + dir;
  if (nextIndex >= 0 && nextIndex < filteredMaps.length) {
    activeIndex = nextIndex;
    updateFanPositions();
  }
}

function addSliderNav() {
  if (document.querySelector('.slider-nav-btn')) return;

  const btnLeft = document.createElement('button');
  btnLeft.className = 'slider-nav-btn left';
  btnLeft.innerHTML = '←';
  btnLeft.addEventListener('click', () => stepSlide(-1));

  const btnRight = document.createElement('button');
  btnRight.className = 'slider-nav-btn right';
  btnRight.innerHTML = '→';
  btnRight.addEventListener('click', () => stepSlide(1));

  document.querySelector('.toolbar').appendChild(btnLeft);
  document.querySelector('.toolbar').appendChild(btnRight);
}

function bindGestures() {
  let wheelLock = false;
  sliderContainer.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (wheelLock) return;
    wheelLock = true;
    stepSlide(e.deltaY > 0 || e.deltaX > 0 ? 1 : -1);
    setTimeout(() => { wheelLock = false; }, 160);
  }, { passive: false });

  let dragStartX = 0;
  let isMouseDown = false;
  sliderContainer.addEventListener('mousedown', (e) => {
    isMouseDown = true;
    dragStartX = e.clientX;
  });
  window.addEventListener('mouseup', (e) => {
    if (!isMouseDown) return;
    isMouseDown = false;
    const diff = dragStartX - e.clientX;
    if (Math.abs(diff) > 35) stepSlide(diff > 0 ? 1 : -1);
  });

  let touchStartX = 0;
  sliderContainer.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  sliderContainer.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].screenX;
    if (Math.abs(diff) > 35) stepSlide(diff > 0 ? 1 : -1);
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement === searchInput) return;
    if (e.key === 'ArrowLeft') stepSlide(-1);
    if (e.key === 'ArrowRight') stepSlide(1);
  });
}

searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim().toLowerCase();
  filteredMaps = allMaps.filter(m => m.name.toLowerCase().includes(q));
  activeIndex = Math.floor(filteredMaps.length / 2);
  buildFanGallery();
});

init();
