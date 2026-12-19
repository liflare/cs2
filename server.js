const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '200mb' }));

// 1. Сохранение или обновление раскидки и позиции
app.post('/api/save-lineup', (req, res) => {
  const { mapId, x, y, posId, posName, lineupId, type, title, desc, images, existingImages } = req.body;
  const jsonPath = path.join(__dirname, 'data', 'maps', `${mapId}.json`);

  if (!fs.existsSync(jsonPath)) return res.status(404).json({ error: `Файл ${mapId}.json не найден` });

  try {
    let fileData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

    // Обновляем или создаем позицию
    const posIndex = fileData.positions.findIndex(p => p.id === posId);
    if (posIndex === -1) {
      fileData.positions.unshift({ id: posId, name: posName });
    } else if (posName) {
      fileData.positions[posIndex].name = posName;
    }

    if (x !== undefined && y !== undefined && x !== '') {
      fileData.positionCoords[posId] = { x: Math.round(Number(x)), y: Math.round(Number(y)) };
    }

    const targetDir = path.join(__dirname, 'images', 'lineups');
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    const existingIndex = fileData.lineups.findIndex(l => l.id === lineupId);
    let lineupBlock = existingIndex !== -1 ? { ...fileData.lineups[existingIndex] } : {};

    lineupBlock.id = lineupId;
    lineupBlock.positionId = posId;
    lineupBlock.type = type || 'smoke';
    lineupBlock.title = title;
    lineupBlock.description = desc;
    if (!lineupBlock.video) lineupBlock.video = "";

    // Собираем итоговый список картинок (уже привязанные + новые загруженные)
    let finalPaths = Array.isArray(existingImages) ? [...existingImages] : [];

    if (Array.isArray(images)) {
      images.forEach((base64Data, index) => {
        if (!base64Data) return;
        const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, "");
        const fileName = `${mapId}_${lineupId}_${Date.now()}_${index + 1}.png`;
        fs.writeFileSync(path.join(targetDir, fileName), base64Image, 'base64');
        finalPaths.push(`images/lineups/${fileName}`);
      });
    }

    // Очищаем старые ключи image, image2, image3, image4 и записываем заново по порядку
    ['image', 'image2', 'image3', 'image4', 'image5'].forEach(k => delete lineupBlock[k]);
    finalPaths.slice(0, 4).forEach((imgPath, idx) => {
      const key = idx === 0 ? 'image' : `image${idx + 1}`;
      lineupBlock[key] = imgPath;
    });

    if (existingIndex !== -1) {
      fileData.lineups[existingIndex] = lineupBlock;
    } else {
      fileData.lineups.unshift(lineupBlock);
    }

    fs.writeFileSync(jsonPath, JSON.stringify(fileData, null, 2), 'utf8');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Сохранение новых координат при перетаскивании точки мышкой по радару
app.post('/api/update-coords', (req, res) => {
  const { mapId, posId, x, y } = req.body;
  const jsonPath = path.join(__dirname, 'data', 'maps', `${mapId}.json`);

  if (!fs.existsSync(jsonPath)) return res.status(404).json({ error: `Файл ${mapId}.json не найден` });

  try {
    let fileData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    fileData.positionCoords[posId] = { x: Math.round(Number(x)), y: Math.round(Number(y)) };
    fs.writeFileSync(jsonPath, JSON.stringify(fileData, null, 2), 'utf8');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Массовая загрузка в "Неотсортированные"
app.post('/api/save-unsorted', (req, res) => {
  const { mapId, images } = req.body;
  const jsonPath = path.join(__dirname, 'data', 'maps', `${mapId}.json`);

  if (!fs.existsSync(jsonPath)) return res.status(404).json({ error: `Файл ${mapId}.json не найден` });

  try {
    let fileData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    if (!fileData.unsorted) fileData.unsorted = [];

    const targetDir = path.join(__dirname, 'images', 'lineups');
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    images.forEach((base64Data, index) => {
      if (!base64Data) return;
      const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, "");
      const uniqueName = `${mapId}_unsorted_${Date.now()}_${index}.png`;
      fs.writeFileSync(path.join(targetDir, uniqueName), base64Image, 'base64');
      fileData.unsorted.unshift(`images/lineups/${uniqueName}`);
    });

    fs.writeFileSync(jsonPath, JSON.stringify(fileData, null, 2), 'utf8');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Удаление фото из "Неотсортированных"
app.post('/api/delete-unsorted', (req, res) => {
  const { mapId, imgSrc, keepFile } = req.body;
  const jsonPath = path.join(__dirname, 'data', 'maps', `${mapId}.json`);

  if (!fs.existsSync(jsonPath)) return res.status(404).json({ error: `Файл ${mapId}.json не найден` });

  try {
    let fileData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    if (fileData.unsorted) {
      fileData.unsorted = fileData.unsorted.filter(item => item !== imgSrc);
    }

    if (!keepFile) {
      const fullImgPath = path.join(__dirname, imgSrc);
      if (fs.existsSync(fullImgPath)) fs.unlinkSync(fullImgPath);
    }

    fs.writeFileSync(jsonPath, JSON.stringify(fileData, null, 2), 'utf8');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Смена обложки (превью) карты на главном экране
app.post('/api/update-cover', (req, res) => {
  const { mapId, imageBase64 } = req.body;
  const indexPath = path.join(__dirname, 'data', 'maps-index.json');

  if (!fs.existsSync(indexPath)) return res.status(404).json({ error: 'Файл maps-index.json не найден' });
  if (!imageBase64) return res.status(400).json({ error: 'Картинка не передана' });

  try {
    const mapsDir = path.join(__dirname, 'images', 'maps');
    if (!fs.existsSync(mapsDir)) fs.mkdirSync(mapsDir, { recursive: true });

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const fileName = `${mapId}-cover.jpg`;
    fs.writeFileSync(path.join(mapsDir, fileName), base64Data, 'base64');

    // Обновляем путь в maps-index.json (добавляем ?v=время, чтобы браузер сразу обновил кэш)
    let indexData = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    const mapEntry = indexData.find(m => m.id === mapId);
    if (mapEntry) {
      mapEntry.cover = `images/maps/${fileName}?v=${Date.now()}`;
      fs.writeFileSync(indexPath, JSON.stringify(indexData, null, 2), 'utf8');
    }

    res.json({ success: true, newCover: mapEntry ? mapEntry.cover : `images/maps/${fileName}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


app.listen(PORT, () => console.log(`\n🚀 Полный визуальный редактор запущен на http://localhost:${PORT}`));
