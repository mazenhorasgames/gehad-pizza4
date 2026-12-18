const fs = require('fs');
const path = require('path');

function loadEnvFile() {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const externalKeys = (process.env.EXTERNAL_API_KEYS || 'gehad_ext_live_9f8a7b6c5d4e3f2a1b0c,gehad_pos_key_2026')
  .split(',')
  .map((k) => k.trim())
  .filter(Boolean);

const storefrontKey = (process.env.STOREFRONT_PUBLIC_KEY || 'gehad_web_storefront_2026').trim();

module.exports = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  requireApiKey: String(process.env.REQUIRE_API_KEY || 'true').toLowerCase() === 'true',
  externalApiKeys: externalKeys,
  storefrontPublicKey: storefrontKey,
  allValidApiKeys: Array.from(new Set([...externalKeys, storefrontKey])),
  adminPassword: (process.env.ADMIN_PASSWORD || 'gehad_admin_2026').trim(),
  orderFullEditWindowSeconds: Number(process.env.ORDER_FULL_EDIT_WINDOW_SECONDS || 300),
  toppingsEditWindowSeconds: Number(process.env.TOPPINGS_EDIT_WINDOW_SECONDS || 600),
  branch: {
    name: 'بيتزا جهاد - فرع المطرية / عين شمس',
    address: '13 شارع متحف المطرية - ميدان النعام، حلمية الزيتون / عين شمس، القاهرة',
    hours: 'مفتوح 24 ساعة طوال الأسبوع',
    phones: ['0220678324', '01115529177', '01282566661', '01001931912'],
    lat: Number(process.env.BRANCH_LAT || 30.1205),
    lng: Number(process.env.BRANCH_LNG || 31.3145),
    maxDeliveryRadiusKm: Number(process.env.MAX_DELIVERY_RADIUS_KM || 8.5),
  },
  deliveryFeeEgp: Number(process.env.DELIVERY_FEE_EGP || 25),
};
