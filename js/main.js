/* ============================================================
   HOMEPAGE LOGIC — INFINITE HORIZONTAL SLIDER
   ============================================================ */

const sliderContainer = document.getElementById('map-grid');
const searchInput = document.getElementById('search');

let allMaps = [];
let isDragging = false;
let startX;
let scrollLeft;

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

  renderInfiniteSlider(allMaps);
}

function createSlide(m) {
  const isFull = m.lineupCount >= 5;
  const slide = document.createElement('a');
  slide.href = `map.html?map=${m.id}`;
  slide.className = 'map-slide';
  
  // Если есть cover — берем его, если нет — thumb (радар)
  const bgImage = m.cover || m.thumb;

  slide.innerHTML = `
    <div class="slide-bg" style="background-image:url('${bgImage}')"></div>
    <div class="slide-content">
      <span class="status-tag" data-full="${isFull}">${isFull ? 'Готово' : 'Шаблон'}</span>
      <h3>${m.name}</h3>
      <div class="meta">${m.lineupCount} раскидок · ${m.strategyCount} стратегий</div>
    </div>
  `;
  return slide;
}

function renderInfiniteSlider(maps) {
  sliderContainer.innerHTML = '';
  sliderContainer.className = 'map-slider';

  if (maps.length < 3) {
    maps.forEach(m => sliderContainer.appendChild(createSlide(m)));
    return;
  }

  // Клонируем последние 2 карты в начало
  const lastTwo = maps.slice(-2);
  lastTwo.forEach(m => sliderContainer.appendChild(createSlide(m)));

  // Все настоящие карты
  maps.forEach(m => sliderContainer.appendChild(createSlide(m)));

  // Клонируем первые 2 карты в конец
  const firstTwo = maps.slice(0, 2);
  firstTwo.forEach(m => sliderContainer.appendChild(createSlide(m)));

  // Прокручиваем на первую настоящую карту
  setTimeout(() => {
    const slideWidth = sliderContainer.querySelector('.map-slide').offsetWidth + 20;
    sliderContainer.scrollLeft = slideWidth * 2;
  }, 50);

  setupInfiniteScroll(maps.length);
  addSliderNav();
}

function setupInfiniteScroll(originalCount) {
  let scrollTimeout;
  
  function checkScroll() {
    const slideWidth = sliderContainer.querySelector('.map-slide').offsetWidth + 20;
    
    // Если докрутили до конца (до клонов справа)
    if (sliderContainer.scrollLeft >= slideWidth * (originalCount + 2) - sliderContainer.clientWidth / 2) {
      sliderContainer.style.scrollSnapType = 'none';
      sliderContainer.scrollLeft = slideWidth * 2;
      setTimeout(() => { sliderContainer.style.scrollSnapType = 'x mandatory'; }, 10);
    }
    
    // Если докрутили до начала (до клонов слева)
    if (sliderContainer.scrollLeft <= slideWidth / 2) {
      sliderContainer.style.scrollSnapType = 'none';
      sliderContainer.scrollLeft = slideWidth * originalCount;
      setTimeout(() => { sliderContainer.style.scrollSnapType = 'x mandatory'; }, 10);
    }
  }

  sliderContainer.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(checkScroll, 100);
  });

  // Перетаскивание мышкой
  sliderContainer.addEventListener('mousedown', (e) => {
    isDragging = true;
    sliderContainer.classList.add('active');
    startX = e.pageX - sliderContainer.offsetLeft;
    scrollLeft = sliderContainer.scrollLeft;
    sliderContainer.style.scrollSnapType = 'none';
  });

  sliderContainer.addEventListener('mouseleave', () => {
    if (isDragging) {
      isDragging = false;
      sliderContainer.classList.remove('active');
      sliderContainer.style.scrollSnapType = 'x mandatory';
    }
  });

  sliderContainer.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      sliderContainer.classList.remove('active');
      sliderContainer.style.scrollSnapType = 'x mandatory';
    }
  });

  sliderContainer.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - sliderContainer.offsetLeft;
    const walk = (x - startX) * 2; 
    sliderContainer.scrollLeft = scrollLeft - walk;
  });
}

function addSliderNav() {
  if (document.querySelector('.slider-nav-btn')) return; 

  const btnLeft = document.createElement('button');
  btnLeft.className = 'slider-nav-btn left';
  btnLeft.innerHTML = '←';
  btnLeft.addEventListener('click', () => {
    const slideWidth = sliderContainer.querySelector('.map-slide').offsetWidth + 20;
    sliderContainer.style.scrollSnapType = 'none';
    sliderContainer.scrollBy({ left: -slideWidth, behavior: 'smooth' });
    setTimeout(() => { sliderContainer.style.scrollSnapType = 'x mandatory'; }, 400);
  });

  const btnRight = document.createElement('button');
  btnRight.className = 'slider-nav-btn right';
  btnRight.innerHTML = '→';
  btnRight.addEventListener('click', () => {
    const slideWidth = sliderContainer.querySelector('.map-slide').offsetWidth + 20;
    sliderContainer.style.scrollSnapType = 'none';
    sliderContainer.scrollBy({ left: slideWidth, behavior: 'smooth' });
    setTimeout(() => { sliderContainer.style.scrollSnapType = 'x mandatory'; }, 400);
  });

  document.querySelector('.toolbar').appendChild(btnLeft);
  document.querySelector('.toolbar').appendChild(btnRight);
}

searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim().toLowerCase();
  const filtered = allMaps.filter(m => m.name.toLowerCase().includes(q));
  renderInfiniteSlider(filtered); 
});

init();