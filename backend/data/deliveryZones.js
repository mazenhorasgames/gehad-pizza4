const fs = require('fs');
const path = require('path');
const config = require('../config');

const STORAGE_DIR = path.resolve(__dirname, '..', 'storage');
const ZONES_FILE = path.join(STORAGE_DIR, 'deliveryZones.json');

const DEFAULT_ALLOWED_ZONES = [
  {
    id: 'matareya',
    nameAr: 'المطرية',
    nameEn: 'Al Matareya',
    deliveryFee: 20,
    estimatedMinutes: '30 - 40 دقيقة',
    center: { lat: 30.1215, lng: 31.3135 },
    notes: 'منطقة الفرع الرئيسية — أسرع توصيل',
  },
  {
    id: 'helmya',
    nameAr: 'الحلمية',
    nameEn: 'Helmeyet El Zaitoun',
    deliveryFee: 20,
    estimatedMinutes: '30 - 40 دقيقة',
    center: { lat: 30.1145, lng: 31.3142 },
    notes: 'حلمية الزيتون وميدان النعام',
  },
  {
    id: 'ain-shams',
    nameAr: 'عين شمس',
    nameEn: 'Ain Shams',
    deliveryFee: 22,
    estimatedMinutes: '35 - 45 دقيقة',
    center: { lat: 30.1305, lng: 31.3195 },
    notes: 'عين شمس الشرقية والغربية',
  },
  {
    id: 'gesr-el-suez',
    nameAr: 'جسر السويس',
    nameEn: 'Gesr El Suez',
    deliveryFee: 25,
    estimatedMinutes: '35 - 50 دقيقة',
    center: { lat: 30.1185, lng: 31.3455 },
    notes: 'امتداد جسر السويس حتى الألف مسكن',
  },
  {
    id: 'heliopolis',
    nameAr: 'مصر الجديدة',
    nameEn: 'Heliopolis',
    deliveryFee: 30,
    estimatedMinutes: '40 - 55 دقيقة',
    center: { lat: 30.0915, lng: 31.3245 },
    notes: 'تغطية كاملة لمصر الجديدة',
  },
  {
    id: 'nasr-city',
    nameAr: 'مدينة نصر',
    nameEn: 'Nasr City (Excluding Zahraa Nasr City)',
    deliveryFee: 35,
    estimatedMinutes: '45 - 60 دقيقة',
    center: { lat: 30.0561, lng: 31.3301 },
    notes: 'متاح لجميع أحياء مدينة نصر ما عدا زهراء مدينة نصر',
    exclusionNote: 'ما عدا زهراء مدينة نصر',
  },
  {
    id: 'marg',
    nameAr: 'المرج',
    nameEn: 'El Marg',
    deliveryFee: 28,
    estimatedMinutes: '40 - 55 دقيقة',
    center: { lat: 30.1518, lng: 31.3358 },
    notes: 'المرج القديمة والجديدة',
  },
  {
    id: 'shubra-el-kheima-1',
    nameAr: 'أول شبرا الخيمة',
    nameEn: 'Shubra El Kheima First',
    deliveryFee: 30,
    estimatedMinutes: '45 - 60 دقيقة',
    center: { lat: 30.1286, lng: 31.2422 },
    notes: 'قسم أول شبرا الخيمة',
  },
  {
    id: 'mostorod',
    nameAr: 'مسطرد',
    nameEn: 'Mostorod',
    deliveryFee: 25,
    estimatedMinutes: '35 - 50 دقيقة',
    center: { lat: 30.1365, lng: 31.2875 },
    notes: 'مسطرد والمناطق المحيطة',
  },
];

const DEFAULT_EXCLUDED_ZONES = [
  {
    id: 'zahraa-nasr-city',
    nameAr: 'زهراء مدينة نصر',
    nameEn: 'Zahraa Nasr City',
    reason: 'نأسف، التوصيل غير متاح حالياً لمنطقة زهراء مدينة نصر لأنها خارج نطاق التغطية.',
  },
];

const ZAHRAA_NASR_CITY_BOUNDS = {
  minLat: 30.032,
  maxLat: 30.054,
  minLng: 31.385,
  maxLng: 31.425,
};

function ensureZonesStorage() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  if (!fs.existsSync(ZONES_FILE)) {
    fs.writeFileSync(
      ZONES_FILE,
      JSON.stringify(
        {
          maxRadiusKm: config.branch.maxDeliveryRadiusKm,
          allowedZones: DEFAULT_ALLOWED_ZONES,
          excludedZones: DEFAULT_EXCLUDED_ZONES,
        },
        null,
        2
      ),
      'utf8'
    );
  }
}

function readZonesState() {
  ensureZonesStorage();
  try {
    const parsed = JSON.parse(fs.readFileSync(ZONES_FILE, 'utf8'));
    return {
      maxRadiusKm: Number(parsed.maxRadiusKm || config.branch.maxDeliveryRadiusKm),
      allowedZones: Array.isArray(parsed.allowedZones) ? parsed.allowedZones : DEFAULT_ALLOWED_ZONES,
      excludedZones: Array.isArray(parsed.excludedZones) ? parsed.excludedZones : DEFAULT_EXCLUDED_ZONES,
    };
  } catch {
    return {
      maxRadiusKm: config.branch.maxDeliveryRadiusKm,
      allowedZones: DEFAULT_ALLOWED_ZONES,
      excludedZones: DEFAULT_EXCLUDED_ZONES,
    };
  }
}

function writeZonesState(state) {
  ensureZonesStorage();
  fs.writeFileSync(ZONES_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function getAllowedZones() {
  return readZonesState().allowedZones;
}

function getExcludedZones() {
  return readZonesState().excludedZones;
}

function getMaxRadiusKm() {
  return readZonesState().maxRadiusKm;
}

function updateZoneDeliveryFee(zoneId, { deliveryFee, estimatedMinutes, nameAr, exclusionNote }) {
  const state = readZonesState();
  const idx = state.allowedZones.findIndex((z) => z.id === zoneId);
  if (idx === -1) {
    return { error: { status: 404, code: 'ZONE_NOT_FOUND', message: 'منطقة التوصيل غير موجودة.' } };
  }
  if (deliveryFee !== undefined) {
    const fee = Number(deliveryFee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 500) {
      return { error: { status: 400, code: 'INVALID_DELIVERY_FEE', message: 'رسوم التوصيل يجب أن تكون رقماً بين 0 و 500 ج.م.' } };
    }
    state.allowedZones[idx].deliveryFee = fee;
  }
  if (estimatedMinutes !== undefined && String(estimatedMinutes).trim()) {
    state.allowedZones[idx].estimatedMinutes = String(estimatedMinutes).trim();
  }
  if (nameAr !== undefined && String(nameAr).trim()) {
    state.allowedZones[idx].nameAr = String(nameAr).trim();
  }
  if (exclusionNote !== undefined) {
    state.allowedZones[idx].exclusionNote = String(exclusionNote).trim() || undefined;
  }
  writeZonesState(state);
  return { zone: state.allowedZones[idx] };
}

function addAllowedZone({ nameAr, deliveryFee, estimatedMinutes, exclusionNote }) {
  const cleanName = String(nameAr || '').trim();
  if (!cleanName || cleanName.length < 2) {
    return { error: { status: 400, code: 'INVALID_ZONE_NAME', message: 'يرجى إدخال اسم منطقة التوصيل.' } };
  }
  const fee = Number(deliveryFee);
  if (!Number.isFinite(fee) || fee < 0 || fee > 500) {
    return { error: { status: 400, code: 'INVALID_DELIVERY_FEE', message: 'رسوم التوصيل يجب أن تكون رقماً بين 0 و 500 ج.م.' } };
  }
  const state = readZonesState();
  const normNew = normalizeArabicText(cleanName);
  if (state.allowedZones.some((z) => normalizeArabicText(z.nameAr) === normNew)) {
    return { error: { status: 409, code: 'ZONE_ALREADY_EXISTS', message: 'هذه المنطقة موجودة بالفعل في مناطق التغطية.' } };
  }
  const newZone = {
    id: `zone-${Date.now().toString(36)}`,
    nameAr: cleanName,
    nameEn: cleanName,
    deliveryFee: fee,
    estimatedMinutes: String(estimatedMinutes || '35 - 50 دقيقة').trim(),
    center: { lat: config.branch.lat, lng: config.branch.lng },
    ...(exclusionNote ? { exclusionNote: String(exclusionNote).trim() } : {}),
  };
  state.allowedZones.push(newZone);
  writeZonesState(state);
  return { zone: newZone };
}

function deleteAllowedZone(zoneId) {
  const state = readZonesState();
  const next = state.allowedZones.filter((z) => z.id !== zoneId);
  if (next.length === state.allowedZones.length) {
    return { error: { status: 404, code: 'ZONE_NOT_FOUND', message: 'منطقة التوصيل غير موجودة.' } };
  }
  state.allowedZones = next;
  writeZonesState(state);
  return { deleted: true };
}

function addExcludedZone({ nameAr, reason }) {
  const cleanName = String(nameAr || '').trim();
  if (!cleanName || cleanName.length < 2) {
    return { error: { status: 400, code: 'INVALID_ZONE_NAME', message: 'يرجى إدخال اسم المنطقة المستبعدة.' } };
  }
  const state = readZonesState();
  const newExcl = {
    id: `excl-${Date.now().toString(36)}`,
    nameAr: cleanName,
    nameEn: cleanName,
    reason: String(reason || '').trim() || `نأسف، خدمة التوصيل غير متاحة لمنطقة ${cleanName} حالياً.`,
  };
  state.excludedZones.push(newExcl);
  writeZonesState(state);
  return { zone: newExcl };
}

function deleteExcludedZone(zoneId) {
  const state = readZonesState();
  const next = state.excludedZones.filter((z) => z.id !== zoneId);
  if (next.length === state.excludedZones.length) {
    return { error: { status: 404, code: 'ZONE_NOT_FOUND', message: 'المنطقة المستبعدة غير موجودة.' } };
  }
  state.excludedZones = next;
  writeZonesState(state);
  return { deleted: true };
}

function updateMaxRadius(maxRadiusKm) {
  const r = Number(maxRadiusKm);
  if (!Number.isFinite(r) || r < 1 || r > 50) {
    return { error: { status: 400, code: 'INVALID_RADIUS', message: 'نطاق التوصيل يجب أن يكون بين 1 و 50 كم.' } };
  }
  const state = readZonesState();
  state.maxRadiusKm = r;
  writeZonesState(state);
  return { maxRadiusKm: r };
}

function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function normalizeArabicText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
}

function isInsideZahraaNasrCity(lat, lng) {
  return (
    lat >= ZAHRAA_NASR_CITY_BOUNDS.minLat &&
    lat <= ZAHRAA_NASR_CITY_BOUNDS.maxLat &&
    lng >= ZAHRAA_NASR_CITY_BOUNDS.minLng &&
    lng <= ZAHRAA_NASR_CITY_BOUNDS.maxLng
  );
}

function validateDeliveryLocation({ area, areaId, coordinates, addressText }) {
  const zonesState = readZonesState();
  const { allowedZones, excludedZones, maxRadiusKm } = zonesState;
  const rawArea = area || areaId || '';
  const normArea = normalizeArabicText(rawArea);
  const normAddress = normalizeArabicText(addressText || '');

  if (!normArea) {
    return {
      allowed: false,
      code: 'DELIVERY_AREA_REQUIRED',
      message: 'يرجى اختيار منطقة التوصيل أولاً لإتمام الطلب.',
    };
  }

  // Check against dynamic excluded zones
  const matchedExcluded = excludedZones.find((ez) => {
    const normEz = normalizeArabicText(ez.nameAr);
    return (
      ez.id === rawArea ||
      normArea === normEz ||
      normArea.includes(normEz) ||
      normAddress.includes(normEz)
    );
  });

  if (matchedExcluded) {
    return {
      allowed: false,
      code: 'DELIVERY_ZONE_EXCLUDED',
      message: matchedExcluded.reason || `نأسف، خدمة التوصيل غير متاحة لمنطقة ${matchedExcluded.nameAr} حالياً.`,
    };
  }

  const matchedZone = allowedZones.find((z) => {
    return (
      z.id === rawArea ||
      normalizeArabicText(z.nameAr) === normArea ||
      (z.nameEn && z.nameEn.toLowerCase() === String(rawArea).trim().toLowerCase())
    );
  });

  if (!matchedZone) {
    return {
      allowed: false,
      code: 'DELIVERY_ZONE_NOT_SUPPORTED',
      message: `عذراً، التوصيل غير متاح لمنطقة "${rawArea}". المناطق المتاحة حالياً: ${allowedZones.map((z) => z.nameAr).join('، ')}.`,
    };
  }

  if (coordinates && typeof coordinates.lat === 'number' && typeof coordinates.lng === 'number') {
    const { lat, lng } = coordinates;
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return {
        allowed: false,
        code: 'INVALID_COORDINATES',
        message: 'إحداثيات الموقع المحددة غير صالحة.',
      };
    }
    const zahraaActive = excludedZones.some((ez) => ez.id === 'zahraa-nasr-city');
    if (zahraaActive && isInsideZahraaNasrCity(lat, lng)) {
      return {
        allowed: false,
        code: 'DELIVERY_ZONE_EXCLUDED',
        message: 'الموقع المحدد على الخريطة يقع داخل زهراء مدينة نصر، والتوصيل غير متاح لها حالياً.',
      };
    }
    const distanceKm = haversineDistanceKm(config.branch.lat, config.branch.lng, lat, lng);
    if (distanceKm > maxRadiusKm) {
      return {
        allowed: false,
        code: 'OUT_OF_DELIVERY_RANGE',
        distanceKm: Number(distanceKm.toFixed(2)),
        message: `الموقع المحدد يبعد ${distanceKm.toFixed(1)} كم عن الفرع، وهو خارج نطاق التوصيل الأقصى (${maxRadiusKm} كم).`,
      };
    }
  }

  return {
    allowed: true,
    zone: matchedZone,
  };
}

module.exports = {
  getAllowedZones,
  getExcludedZones,
  getMaxRadiusKm,
  updateZoneDeliveryFee,
  addAllowedZone,
  deleteAllowedZone,
  addExcludedZone,
  deleteExcludedZone,
  updateMaxRadius,
  validateDeliveryLocation,
  haversineDistanceKm,
};
