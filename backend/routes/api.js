const fs = require('fs');
const path = require('path');
const config = require('../config');
const menuData = require('../data/menu');
const deliveryZonesData = require('../data/deliveryZones');
const offersData = require('../data/offers');
const settingsData = require('../data/settings');
const { authenticateApiKey } = require('../middleware/auth');
const orderService = require('../services/orderService');

const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'frontend', 'uploads');

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function checkAdminAuth(req) {
  const pass = String(req.headers['x-admin-password'] || '').trim();
  return pass && pass === config.adminPassword;
}

async function handleApiRequest(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      status: 'ok',
      service: 'gehad-pizza-api',
      timestamp: new Date().toISOString(),
    });
  }

  const auth = authenticateApiKey(req);
  if (!auth.authenticated) {
    return sendJson(res, auth.status, {
      success: false,
      error: { code: auth.code, message: auth.message },
    });
  }

  // GET /api/menu
  if (req.method === 'GET' && pathname === '/api/menu') {
    return sendJson(res, 200, {
      success: true,
      branch: config.branch,
      ...menuData.getMenuPayload(),
    });
  }

  // GET /api/delivery-zones
  if (req.method === 'GET' && pathname === '/api/delivery-zones') {
    return sendJson(res, 200, {
      success: true,
      branchLocation: {
        lat: config.branch.lat,
        lng: config.branch.lng,
        maxRadiusKm: deliveryZonesData.getMaxRadiusKm(),
      },
      allowedZones: deliveryZonesData.getAllowedZones(),
      excludedZones: deliveryZonesData.getExcludedZones(),
    });
  }

  // GET /api/offers
  if (req.method === 'GET' && pathname === '/api/offers') {
    return sendJson(res, 200, {
      success: true,
      offers: offersData.getActiveOffers(),
    });
  }

  // GET /api/settings
  if (req.method === 'GET' && pathname === '/api/settings') {
    return sendJson(res, 200, {
      success: true,
      ...settingsData.getSettings(),
    });
  }

  // Admin routes
  if (pathname.startsWith('/api/admin/')) {
    let body = {};
    if (req.method !== 'GET' && req.method !== 'DELETE') {
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, {
          success: false,
          error: {
            code: err.message === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
            message: 'حجم البيانات كبير جداً أو صيغة JSON غير صالحة.',
          },
        });
      }
    }

    if (req.method === 'POST' && pathname === '/api/admin/login') {
      const password = String(body.password || req.headers['x-admin-password'] || '').trim();
      if (password !== config.adminPassword) {
        return sendJson(res, 401, {
          success: false,
          error: { code: 'INVALID_ADMIN_PASSWORD', message: 'كلمة مرور الإدارة غير صحيحة.' },
        });
      }
      return sendJson(res, 200, { success: true, message: 'تم تسجيل دخول الإدارة بنجاح.' });
    }

    if (!checkAdminAuth(req)) {
      return sendJson(res, 401, {
        success: false,
        error: { code: 'ADMIN_UNAUTHORIZED', message: 'غير مصرح. يرجى تسجيل الدخول كمسؤول.' },
      });
    }

    if (req.method === 'POST' && pathname === '/api/admin/upload-image') {
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
      if (!match) {
        return sendJson(res, 400, {
          success: false,
          error: { code: 'INVALID_IMAGE_DATA', message: 'صيغة الصورة غير مدعومة (استخدم PNG أو JPG أو WebP).' },
        });
      }
      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const buffer = Buffer.from(match[2], 'base64');
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const filename = `menu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      return sendJson(res, 201, { success: true, imageUrl: `/uploads/${filename}` });
    }

    if (req.method === 'POST' && pathname === '/api/admin/categories') {
      const result = menuData.addCategory(body);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 201, { success: true, category: result.category });
    }

    if (req.method === 'POST' && pathname === '/api/admin/items') {
      const result = menuData.addMenuItem(body);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 201, { success: true, item: result.item });
    }

    const itemMatch = pathname.match(/^\/api\/admin\/items\/([A-Za-z0-9-]+)$/);
    if (itemMatch) {
      const itemId = itemMatch[1];
      if (req.method === 'PATCH') {
        const result = menuData.updateMenuItem(itemId, body);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, item: result.item });
      }
      if (req.method === 'DELETE') {
        const result = menuData.deleteMenuItem(itemId);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, deleted: true });
      }
    }

    // Toppings / add-ons management
    if (req.method === 'POST' && pathname === '/api/admin/toppings') {
      const result = menuData.addTopping(body);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 201, { success: true, topping: result.topping });
    }

    const toppingMatch = pathname.match(/^\/api\/admin\/toppings\/([A-Za-z0-9-]+)$/);
    if (toppingMatch) {
      const toppingId = toppingMatch[1];
      if (req.method === 'PATCH') {
        const result = menuData.updateTopping(toppingId, body);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, topping: result.topping });
      }
      if (req.method === 'DELETE') {
        const result = menuData.deleteTopping(toppingId);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, deleted: true });
      }
    }

    // Delivery zones & coverage management
    if (req.method === 'PATCH' && pathname === '/api/admin/delivery-settings') {
      const result = deliveryZonesData.updateMaxRadius(body.maxRadiusKm);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 200, { success: true, maxRadiusKm: result.maxRadiusKm });
    }

    if (req.method === 'POST' && pathname === '/api/admin/delivery-zones') {
      const result = deliveryZonesData.addAllowedZone(body);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 201, { success: true, zone: result.zone });
    }

    const zoneMatch = pathname.match(/^\/api\/admin\/delivery-zones\/([A-Za-z0-9-]+)$/);
    if (zoneMatch) {
      const zoneId = zoneMatch[1];
      if (req.method === 'PATCH') {
        const result = deliveryZonesData.updateZoneDeliveryFee(zoneId, body);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, zone: result.zone });
      }
      if (req.method === 'DELETE') {
        const result = deliveryZonesData.deleteAllowedZone(zoneId);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, deleted: true });
      }
    }

    if (req.method === 'POST' && pathname === '/api/admin/excluded-zones') {
      const result = deliveryZonesData.addExcludedZone(body);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 201, { success: true, zone: result.zone });
    }

    const exclMatch = pathname.match(/^\/api\/admin\/excluded-zones\/([A-Za-z0-9-]+)$/);
    if (req.method === 'DELETE' && exclMatch) {
      const result = deliveryZonesData.deleteExcludedZone(exclMatch[1]);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 200, { success: true, deleted: true });
    }

    // Hero card customization
    if (req.method === 'PATCH' && pathname === '/api/admin/hero-card') {
      const heroCard = settingsData.updateHeroCard(body);
      return sendJson(res, 200, { success: true, heroCard });
    }

    // Site-wide menu discount
    if (req.method === 'PATCH' && pathname === '/api/admin/menu-discount') {
      const menuDiscount = settingsData.updateMenuDiscount(body);
      return sendJson(res, 200, { success: true, menuDiscount });
    }

    // Offers management
    if (req.method === 'GET' && pathname === '/api/admin/offers') {
      return sendJson(res, 200, { success: true, offers: offersData.getAllOffers() });
    }
    if (req.method === 'POST' && pathname === '/api/admin/offers') {
      const result = offersData.addOffer(body);
      if (result.error) {
        return sendJson(res, result.error.status, { success: false, error: result.error });
      }
      return sendJson(res, 201, { success: true, offer: result.offer });
    }
    const offerMatch = pathname.match(/^\/api\/admin\/offers\/([A-Za-z0-9-]+)$/);
    if (offerMatch) {
      const offerId = offerMatch[1];
      if (req.method === 'PATCH') {
        const result = offersData.toggleOffer(offerId, body.active);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, offer: result.offer });
      }
      if (req.method === 'DELETE') {
        const result = offersData.deleteOffer(offerId);
        if (result.error) {
          return sendJson(res, result.error.status, { success: false, error: result.error });
        }
        return sendJson(res, 200, { success: true, deleted: true });
      }
    }
  }

  // GET /api/orders (list orders for Cashier Desktop / External POS)
  if (req.method === 'GET' && pathname === '/api/orders') {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const date = parsedUrl.searchParams.get('date') || undefined;
    const since = parsedUrl.searchParams.get('since') || undefined;
    const orders = orderService.listOrders({ date, since });
    return sendJson(res, 200, {
      success: true,
      count: orders.length,
      orders,
    });
  }

  // POST /api/orders
  if (req.method === 'POST' && pathname === '/api/orders') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, {
        success: false,
        error: {
          code: err.message === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
          message: 'صيغة البيانات المرسلة (JSON) غير صالحة.',
        },
      });
    }

    const result = orderService.createOrder(body);
    if (result.error) {
      return sendJson(res, result.error.status, {
        success: false,
        error: { code: result.error.code, message: result.error.message },
      });
    }

    return sendJson(res, 201, {
      success: true,
      message: 'تم استلام طلبك بنجاح!',
      order: result.order,
    });
  }

  // PATCH /api/orders/:id/toppings
  const toppingsMatch = pathname.match(/^\/api\/orders\/([A-Za-z0-9-]+)\/toppings$/);
  if (req.method === 'PATCH' && toppingsMatch) {
    const orderId = toppingsMatch[1];
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, {
        success: false,
        error: { code: 'INVALID_JSON', message: 'صيغة البيانات المرسلة (JSON) غير صالحة.' },
      });
    }

    const result = orderService.editOrderToppings(orderId, body);
    if (result.error) {
      return sendJson(res, result.error.status, {
        success: false,
        error: {
          code: result.error.code,
          message: result.error.message,
          editWindows: result.error.editWindows,
        },
      });
    }

    return sendJson(res, 200, {
      success: true,
      message: 'تم تعديل الإضافات بنجاح.',
      order: result.order,
    });
  }

  // GET / PATCH /api/orders/:id
  const orderMatch = pathname.match(/^\/api\/orders\/([A-Za-z0-9-]+)$/);
  if (orderMatch) {
    const orderId = orderMatch[1];

    if (req.method === 'GET') {
      const result = orderService.getOrderById(orderId);
      if (result.error) {
        return sendJson(res, result.error.status, {
          success: false,
          error: { code: result.error.code, message: result.error.message },
        });
      }
      return sendJson(res, 200, { success: true, order: result.order });
    }

    if (req.method === 'PATCH') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, {
          success: false,
          error: { code: 'INVALID_JSON', message: 'صيغة البيانات المرسلة (JSON) غير صالحة.' },
        });
      }

      const result = orderService.editFullOrder(orderId, body);
      if (result.error) {
        return sendJson(res, result.error.status, {
          success: false,
          error: {
            code: result.error.code,
            message: result.error.message,
            editWindows: result.error.editWindows,
          },
        });
      }

      return sendJson(res, 200, {
        success: true,
        message: 'تم تعديل الطلب بالكامل بنجاح.',
        order: result.order,
      });
    }
  }

  return sendJson(res, 404, {
    success: false,
    error: { code: 'ENDPOINT_NOT_FOUND', message: 'نقطة النهاية المطلوبة غير موجودة.' },
  });
}

module.exports = { handleApiRequest };
