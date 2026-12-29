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
  menuDiscount: {
    enabled: false,
    percent: 0,
    label: '',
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
      menuDiscount: {
        ...DEFAULT_SETTINGS.menuDiscount,
        ...(parsed.menuDiscount || {}),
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

function updateMenuDiscount({ enabled, percent, label }) {
  const current = getSettings();
  const pctNum = Number(percent);
  const clamped = Number.isFinite(pctNum) ? Math.max(0, Math.min(90, Math.round(pctNum))) : 0;
  const isEnabled = Boolean(enabled) && clamped > 0;
  const nextDiscount = {
    enabled: isEnabled,
    percent: isEnabled ? clamped : 0,
    label: label !== undefined ? String(label).trim().slice(0, 80) : (current.menuDiscount.label || ''),
  };

  const next = { ...current, menuDiscount: nextDiscount };
  ensureSettingsStorage();
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next.menuDiscount;
}

module.exports = {
  getSettings,
  updateHeroCard,
  updateMenuDiscount,
};
