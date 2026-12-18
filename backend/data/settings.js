const fs = require('fs');
const path = require('path');

const STORAGE_DIR = path.resolve(__dirname, '..', 'storage');
const SETTINGS_FILE = path.join(STORAGE_DIR, 'settings.json');

const DEFAULT_SETTINGS = {
  heroCard: {
    svgKey: 'pizza-cheese-mix',
    imageUrl: null,
    priceLabel: 'أسعار تبدأ من',
    priceValue: '25 ج.م',
  },
};

function ensureSettingsStorage() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  if (!fs.existsSync(SETTINGS_FILE)) {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(DEFAULT_SETTINGS, null, 2), 'utf8');
  }
}

function getSettings() {
  ensureSettingsStorage();
  try {
    const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    return {
      heroCard: {
        ...DEFAULT_SETTINGS.heroCard,
        ...(parsed.heroCard || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function updateHeroCard({ svgKey, imageUrl, priceLabel, priceValue }) {
  const current = getSettings();
  const nextHero = { ...current.heroCard };

  if (svgKey !== undefined && String(svgKey).trim()) {
    nextHero.svgKey = String(svgKey).trim();
  }
  if (imageUrl !== undefined) {
    nextHero.imageUrl = imageUrl ? String(imageUrl).trim() : null;
  }
  if (priceLabel !== undefined && String(priceLabel).trim()) {
    nextHero.priceLabel = String(priceLabel).trim();
  }
  if (priceValue !== undefined && String(priceValue).trim()) {
    nextHero.priceValue = String(priceValue).trim();
  }

  const next = { ...current, heroCard: nextHero };
  ensureSettingsStorage();
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next.heroCard;
}

module.exports = {
  getSettings,
  updateHeroCard,
};
