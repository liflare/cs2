/* ============================================================
   THEME CUSTOMIZER — Цвета (3 настройки), Фон и Тексты
   ============================================================ */

(function () {
  const STORAGE_KEY = 'cs2_theme_settings';
  const TEXT_KEY = 'cs2_text_settings';

  const DEFAULTS = {
    accent: '#ff7a33',
    textColor: '#e9e7dc',      // Основной текст
    textDim: '#a3a695',        // Вторичный текст (описания)
    bgType: 'default',
    bgColor: '#0c0e0c',
    bgImage: ''
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
    } catch (e) {
      return { ...DEFAULTS };
    }
  }

  function saveSettings(s) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function applySettings(s) {
    const root = document.documentElement;
    
    // Применяем 3 цвета
    root.style.setProperty('--accent', s.accent);
    root.style.setProperty('--text', s.textColor);
    root.style.setProperty('--text-dim', s.textDim);

    // Фон
    const defaultGrid = `linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)`;
    const bodyEl = document.body;

    bodyEl.style.backgroundSize = '';
    bodyEl.style.backgroundRepeat = '';
    bodyEl.style.backgroundPosition = '';
    bodyEl.style.backgroundAttachment = '';

    if (s.bgType === 'default') {
      root.style.setProperty('--custom-bg-color', '#0c0e0c');
      root.style.setProperty('--custom-bg-image', defaultGrid);
    } 
    else if (s.bgType === 'color') {
      root.style.setProperty('--custom-bg-color', s.bgColor);
      root.style.setProperty('--custom-bg-image', 'none');
    } 
    else if (s.bgType === 'gradient') {
      root.style.setProperty('--custom-bg-color', '#0c0e0c');
      root.style.setProperty('--custom-bg-image', `linear-gradient(135deg, ${s.bgColor}, #0c0e0c)`);
    } 
    else if (s.bgType === 'image' && s.bgImage) {
      root.style.setProperty('--custom-bg-color', '#0c0e0c');
      root.style.setProperty('--custom-bg-image', `url("${s.bgImage}")`);
      bodyEl.style.backgroundSize = 'cover';
      bodyEl.style.backgroundRepeat = 'no-repeat';
      bodyEl.style.backgroundPosition = 'center center';
      bodyEl.style.backgroundAttachment = 'fixed';
    }
  }

  function applyTexts() {
    const saved = JSON.parse(localStorage.getItem(TEXT_KEY) || '{}');
    const h1 = document.querySelector('.main-title');
    const p = document.querySelector('.main-desc');
    const mapTitle = document.getElementById('map-title');
    const lineupHeading = document.getElementById('lineup-heading');

    if (saved.indexH1 && h1) h1.textContent = saved.indexH1;
    if (saved.indexP && p) p.textContent = saved.indexP;
    if (saved.mapTitle && mapTitle && mapTitle.textContent !== 'Загрузка...') {
      mapTitle.textContent = saved.mapTitle;
    }
    if (saved.lineupHeading && lineupHeading) {
      lineupHeading.textContent = saved.lineupHeading;
    }
  }

  function createPanelHTML() {
    const panel = document.createElement('div');
    panel.id = 'theme-panel';
    panel.style.cssText = `position: fixed; right: 20px; bottom: 20px; z-index: 99999; font-family: sans-serif; color: #fff;`;
    
    panel.innerHTML = `
      <button id="theme-toggle" style="width: 50px; height: 50px; border-radius: 50%; border: none; background: var(--accent); color: #fff; font-size: 20px; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.5);">🎨</button>
      
      <div id="theme-body" style="display: none; position: absolute; right: 0; bottom: 60px; width: 280px; background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 15px; box-shadow: 0 8px 24px rgba(0,0,0,0.6);">
        
        <div style="display: flex; gap: 10px; margin-bottom: 15px; border-bottom: 1px solid #333; padding-bottom: 10px;">
          <button id="tab-btn-design" style="flex: 1; padding: 6px; background: #333; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">Дизайн</button>
          <button id="tab-btn-texts" style="flex: 1; padding: 6px; background: transparent; color: #aaa; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">Тексты</button>
        </div>

        <!-- Дизайн -->
        <div id="theme-tab-design">
          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Цвет акцента (кнопки)</label>
          <input type="color" id="theme-accent" style="width: 100%; height: 35px; margin-bottom: 15px; cursor: pointer; border: none; background: #111;">

          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Цвет текста (основной)</label>
          <input type="color" id="theme-text" style="width: 100%; height: 35px; margin-bottom: 15px; cursor: pointer; border: none; background: #111;">

          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Цвет описания (вторичный текст)</label>
          <input type="color" id="theme-text-dim" style="width: 100%; height: 35px; margin-bottom: 15px; cursor: pointer; border: none; background: #111;">

          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Фон сайта</label>
          <select id="theme-bg-type" style="width: 100%; padding: 8px; margin-bottom: 10px; background: #111; color: #fff; border: 1px solid #333; border-radius: 4px;">
            <option value="default">Сетка (по умолчанию)</option>
            <option value="color">Сплошной цвет</option>
            <option value="gradient">Градиент</option>
            <option value="image">Картинка</option>
          </select>

          <div id="wrap-color" style="display: none;">
            <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Цвет фона</label>
            <input type="color" id="theme-bg-color" style="width: 100%; height: 35px; margin-bottom: 15px; cursor: pointer; border: none; background: #111;">
          </div>

          <div id="wrap-image" style="display: none;">
            <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Файл</label>
            <input type="file" id="theme-bg-file" accept="image/*" style="width: 100%; font-size: 11px; margin-bottom: 8px; color: #aaa;">
            <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">...или URL</label>
            <input type="text" id="theme-bg-url" placeholder="https://..." style="width: 100%; padding: 6px; margin-bottom: 15px; background: #111; color: #fff; border: 1px solid #333; border-radius: 4px; box-sizing: border-box;">
          </div>
        </div>

        <!-- Тексты -->
        <div id="theme-tab-texts" style="display: none;">
          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Главный заголовок</label>
          <input type="text" id="txt-h1" style="width: 100%; padding: 8px; margin-bottom: 12px; background: #111; color: #fff; border: 1px solid #333; border-radius: 4px; box-sizing: border-box; font-family: inherit;">

          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Описание</label>
          <textarea id="txt-p" rows="4" style="width: 100%; padding: 8px; margin-bottom: 12px; background: #111; color: #fff; border: 1px solid #333; border-radius: 4px; box-sizing: border-box; font-family: inherit; resize: vertical;"></textarea>

          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Заголовок карты</label>
          <input type="text" id="txt-map-title" style="width: 100%; padding: 8px; margin-bottom: 12px; background: #111; color: #fff; border: 1px solid #333; border-radius: 4px; box-sizing: border-box; font-family: inherit;">

          <label style="display: block; font-size: 12px; margin-bottom: 5px; color: #aaa;">Список (Все позиции)</label>
          <input type="text" id="txt-lineup-heading" style="width: 100%; padding: 8px; margin-bottom: 12px; background: #111; color: #fff; border: 1px solid #333; border-radius: 4px; box-sizing: border-box; font-family: inherit;">
        </div>

        <button id="theme-reset" style="width: 100%; padding: 8px; background: #e74c3c; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; margin-top: 15px;">Сбросить всё</button>
      </div>
    `;
    document.body.appendChild(panel);

    const toggle = panel.querySelector('#theme-toggle');
    const bodyEl = panel.querySelector('#theme-body');
    toggle.addEventListener('click', () => {
      bodyEl.style.display = bodyEl.style.display === 'none' ? 'block' : 'none';
    });

    const btnDesign = panel.querySelector('#tab-btn-design');
    const btnTexts = panel.querySelector('#tab-btn-texts');
    const tabDesign = panel.querySelector('#theme-tab-design');
    const tabTexts = panel.querySelector('#theme-tab-texts');

    btnDesign.addEventListener('click', () => {
      btnDesign.style.background = '#333'; btnDesign.style.color = '#fff';
      btnTexts.style.background = 'transparent'; btnTexts.style.color = '#aaa';
      tabDesign.style.display = 'block';
      tabTexts.style.display = 'none';
    });

    btnTexts.addEventListener('click', () => {
      btnTexts.style.background = '#333'; btnTexts.style.color = '#fff';
      btnDesign.style.background = 'transparent'; btnDesign.style.color = '#aaa';
      tabDesign.style.display = 'none';
      tabTexts.style.display = 'block';
    });

    const accentInput = panel.querySelector('#theme-accent');
    const textInput = panel.querySelector('#theme-text');
    const textDimInput = panel.querySelector('#theme-text-dim'); // Новый инпут
    const bgTypeSel = panel.querySelector('#theme-bg-type');
    const bgColorInput = panel.querySelector('#theme-bg-color');
    const bgFile = panel.querySelector('#theme-bg-file');
    const bgUrl = panel.querySelector('#theme-bg-url');
    const wrapColor = panel.querySelector('#wrap-color');
    const wrapImage = panel.querySelector('#wrap-image');
    const resetBtn = panel.querySelector('#theme-reset');

    let settings = loadSettings();

    function syncInputs() {
      accentInput.value = settings.accent;
      textInput.value = settings.textColor;
      textDimInput.value = settings.textDim;
      bgTypeSel.value = settings.bgType;
      bgColorInput.value = settings.bgColor;
      bgUrl.value = settings.bgImage && !settings.bgImage.startsWith('data:') ? settings.bgImage : '';
      wrapColor.style.display = (settings.bgType === 'color' || settings.bgType === 'gradient') ? 'block' : 'none';
      wrapImage.style.display = settings.bgType === 'image' ? 'block' : 'none';
    }

    function commit() {
      saveSettings(settings);
      applySettings(settings);
    }

    accentInput.addEventListener('input', () => { settings.accent = accentInput.value; commit(); });
    textInput.addEventListener('input', () => { settings.textColor = textInput.value; commit(); });
    textDimInput.addEventListener('input', () => { settings.textDim = textDimInput.value; commit(); }); // Новый слушатель
    bgTypeSel.addEventListener('change', () => { settings.bgType = bgTypeSel.value; syncInputs(); commit(); });
    bgColorInput.addEventListener('input', () => { settings.bgColor = bgColorInput.value; commit(); });
    bgUrl.addEventListener('input', () => { settings.bgImage = bgUrl.value.trim(); commit(); });

    bgFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        settings.bgImage = ev.target.result;
        settings.bgType = 'image';
        syncInputs();
        commit();
      };
      reader.readAsDataURL(file);
    });

    const txtH1 = panel.querySelector('#txt-h1');
    const txtP = panel.querySelector('#txt-p');
    const txtMapTitle = panel.querySelector('#txt-map-title');
    const txtLineupHeading = panel.querySelector('#txt-lineup-heading');

    const savedTexts = JSON.parse(localStorage.getItem(TEXT_KEY) || '{}');
    const currentH1 = document.querySelector('.main-title');
    const currentP = document.querySelector('.main-desc');
    
    if (savedTexts.indexH1) txtH1.value = savedTexts.indexH1;
    else if (currentH1) txtH1.value = currentH1.textContent;

    if (savedTexts.indexP) txtP.value = savedTexts.indexP;
    else if (currentP) txtP.value = currentP.textContent;

    if (savedTexts.mapTitle) txtMapTitle.value = savedTexts.mapTitle;
    if (savedTexts.lineupHeading) txtLineupHeading.value = savedTexts.lineupHeading;

    function saveTexts() {
      const texts = {
        indexH1: txtH1.value,
        indexP: txtP.value,
        mapTitle: txtMapTitle.value,
        lineupHeading: txtLineupHeading.value
      };
      localStorage.setItem(TEXT_KEY, JSON.stringify(texts));
      applyTexts();
    }

    txtH1.addEventListener('input', saveTexts);
    txtP.addEventListener('input', saveTexts);
    txtMapTitle.addEventListener('input', saveTexts);
    txtLineupHeading.addEventListener('input', saveTexts);

    resetBtn.addEventListener('click', () => {
      if (!confirm('Сбросить оформление и тексты?')) return;
      settings = { ...DEFAULTS };
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TEXT_KEY);
      syncInputs();
      applySettings(settings);
      location.reload(); 
    });

    syncInputs();
  }

  function init() {
    const settings = loadSettings();
    applySettings(settings);
    createPanelHTML();
    setTimeout(applyTexts, 100);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();