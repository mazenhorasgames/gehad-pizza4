const fs = require('fs');
const path = require('path');

const STORAGE_DIR = path.resolve(__dirname, '..', 'storage');
const OFFERS_FILE = path.join(STORAGE_DIR, 'offers.json');

function ensureOffersStorage() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  if (!fs.existsSync(OFFERS_FILE)) {
    fs.writeFileSync(OFFERS_FILE, JSON.stringify({ offers: [] }, null, 2), 'utf8');
  }
}

function readOffers() {
  ensureOffersStorage();
  try {
    const parsed = JSON.parse(fs.readFileSync(OFFERS_FILE, 'utf8'));
    return Array.isArray(parsed.offers) ? parsed.offers : [];
  } catch {
    return [];
  }
}

function writeOffers(offers) {
  ensureOffersStorage();
  fs.writeFileSync(OFFERS_FILE, JSON.stringify({ offers }, null, 2), 'utf8');
}

function getActiveOffers() {
  return readOffers().filter((o) => o.active !== false);
}

function getAllOffers() {
  return readOffers();
}

function addOffer({ title, description, badgeText }) {
  const cleanTitle = String(title || '').trim();
  const cleanDesc = String(description || '').trim();
  if (!cleanTitle || cleanTitle.length < 3) {
    return { error: { status: 400, code: 'INVALID_OFFER_TITLE', message: 'يرجى إدخال عنوان العرض.' } };
  }
  const offers = readOffers();
  const newOffer = {
    id: `offer-${Date.now().toString(36)}`,
    title: cleanTitle,
    description: cleanDesc,
    badgeText: String(badgeText || 'عرض خاص').trim(),
    active: true,
    createdAt: new Date().toISOString(),
  };
  offers.unshift(newOffer);
  writeOffers(offers);
  return { offer: newOffer };
}

function toggleOffer(offerId, active) {
  const offers = readOffers();
  const idx = offers.findIndex((o) => o.id === offerId);
  if (idx === -1) {
    return { error: { status: 404, code: 'OFFER_NOT_FOUND', message: 'العرض غير موجود.' } };
  }
  offers[idx].active = typeof active === 'boolean' ? active : !offers[idx].active;
  writeOffers(offers);
  return { offer: offers[idx] };
}

function deleteOffer(offerId) {
  const offers = readOffers();
  const next = offers.filter((o) => o.id !== offerId);
  if (next.length === offers.length) {
    return { error: { status: 404, code: 'OFFER_NOT_FOUND', message: 'العرض غير موجود.' } };
  }
  writeOffers(next);
  return { deleted: true };
}

module.exports = {
  getActiveOffers,
  getAllOffers,
  addOffer,
  toggleOffer,
  deleteOffer,
};
