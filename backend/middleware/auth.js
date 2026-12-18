const config = require('../config');

function authenticateApiKey(req) {
  if (!config.requireApiKey) {
    return { authenticated: true, keyType: 'disabled' };
  }

  const headerKey = req.headers['x-api-key'];
  const authHeader = req.headers['authorization'];
  const bearerKey =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : null;

  const providedKey = (headerKey || bearerKey || '').trim();

  if (!providedKey) {
    return {
      authenticated: false,
      status: 401,
      code: 'API_KEY_MISSING',
      message: 'مفتاح الـ API مطلوب في الترويسة (x-api-key).',
    };
  }

  if (!config.allValidApiKeys.includes(providedKey)) {
    return {
      authenticated: false,
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'مفتاح الـ API غير صالح أو غير مصرح له.',
    };
  }

  const keyType = config.externalApiKeys.includes(providedKey) ? 'external' : 'storefront';
  return { authenticated: true, keyType };
}

module.exports = { authenticateApiKey };
