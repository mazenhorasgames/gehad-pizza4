const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createServer } = require('../server');
const config = require('../config');
const orderService = require('../services/orderService');

const API_KEY = config.externalApiKeys[0];

function request(port, method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = data;
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const authHeaders = { 'x-api-key': API_KEY };
  const adminHeaders = { 'x-api-key': API_KEY, 'x-admin-password': config.adminPassword };

  let passed = 0;
  const test = async (name, fn) => {
    await fn();
    passed += 1;
    console.log(`✅ ${name}`);
  };

  try {
    await test('API Key Auth: rejects missing key (401) and invalid key (403)', async () => {
      const noKey = await request(port, 'GET', '/api/menu');
      assert.strictEqual(noKey.status, 401);
      assert.strictEqual(noKey.body.error.code, 'API_KEY_MISSING');

      const badKey = await request(port, 'GET', '/api/menu', null, { 'x-api-key': 'wrong_key' });
      assert.strictEqual(badKey.status, 403);
      assert.strictEqual(badKey.body.error.code, 'API_KEY_INVALID');
    });

    await test('GET /api/menu returns 12 categories, items, sizes, and toppings', async () => {
      const res = await request(port, 'GET', '/api/menu', null, authHeaders);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.categories.length, 12);
      assert(res.body.items.length >= 25);
      assert.strictEqual(res.body.branch.hours, 'مفتوح 24 ساعة طوال الأسبوع');
    });

    await test('GET /api/delivery-zones returns 9 allowed zones and excludes زهراء مدينة نصر', async () => {
      const res = await request(port, 'GET', '/api/delivery-zones', null, authHeaders);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.allowedZones.length, 9);
      assert(res.body.excludedZones.some((z) => z.nameAr === 'زهراء مدينة نصر'));
    });

    await test('POST /api/orders blocks زهراء مدينة نصر and outside areas', async () => {
      const baseOrder = {
        customer: { name: 'أحمد محمد', phone: '01001234567', address: 'شارع 10 عمارة 5' },
        items: [{ itemId: 'eastern-pizza-7', size: 'M', quantity: 1, toppings: [] }],
      };

      const zahraaRes = await request(
        port,
        'POST',
        '/api/orders',
        { ...baseOrder, delivery: { area: 'زهراء مدينة نصر' } },
        authHeaders
      );
      assert.strictEqual(zahraaRes.status, 403);
      assert.strictEqual(zahraaRes.body.error.code, 'DELIVERY_ZONE_EXCLUDED');

      const maadiRes = await request(
        port,
        'POST',
        '/api/orders',
        { ...baseOrder, delivery: { area: 'المعادي' } },
        authHeaders
      );
      assert.strictEqual(maadiRes.status, 403);
      assert.strictEqual(maadiRes.body.error.code, 'DELIVERY_ZONE_NOT_SUPPORTED');
    });

    let createdOrderId;
    let firstLineId;

    await test('POST /api/orders generates DDMMYYYY-0001 order code and returns edit windows', async () => {
      const res = await request(
        port,
        'POST',
        '/api/orders',
        {
          customer: { name: 'سارة علي', phone: '01112345678', address: '15 شارع الكابلات - المطرية' },
          delivery: { area: 'المطرية', coordinates: { lat: 30.1215, lng: 31.3135 } },
          items: [
            {
              itemId: 'eastern-pizza-7',
              size: 'M',
              quantity: 2,
              toppings: ['extra-cheddar-sauce'],
            },
          ],
          notes: 'بدون فلفل حار',
        },
        authHeaders
      );
      assert.strictEqual(res.status, 201);
      createdOrderId = res.body.order.id;
      assert(/^\d{8}-\d{4}$/.test(createdOrderId), `Expected DDMMYYYY-0001 format, got ${createdOrderId}`);
      firstLineId = res.body.order.items[0].lineId;
      assert.strictEqual(res.body.order.pricing.total, 440);
    });

    await test('GET /api/orders/:id & PATCH /api/orders/:id & PATCH /api/orders/:id/toppings work within windows', async () => {
      const getRes = await request(port, 'GET', `/api/orders/${createdOrderId}`, null, authHeaders);
      assert.strictEqual(getRes.status, 200);

      const patchFull = await request(
        port,
        'PATCH',
        `/api/orders/${createdOrderId}`,
        {
          items: [
            { itemId: 'eastern-pizza-7', size: 'L', quantity: 1, toppings: ['extra-cheddar-sauce'] },
            { itemId: 'drinks-1', size: 'CAN', quantity: 2, toppings: [] },
          ],
        },
        authHeaders
      );
      assert.strictEqual(patchFull.status, 200);
      firstLineId = patchFull.body.order.items[0].lineId;

      const patchToppings = await request(
        port,
        'PATCH',
        `/api/orders/${createdOrderId}/toppings`,
        {
          items: [{ lineId: firstLineId, toppings: ['extra-cheddar-sauce', 'extra-hot-sauce'] }],
        },
        authHeaders
      );
      assert.strictEqual(patchToppings.status, 200);
      assert.strictEqual(patchToppings.body.order.items[0].toppings.length, 2);
    });

    await test('Enforces 5-minute full order edit deadline and 10-minute toppings deadline', async () => {
      const { order } = orderService.getOrderById(createdOrderId);
      const createdMs = new Date(order.createdAt).getTime();

      const plus6Min = createdMs + 6 * 60 * 1000;
      const lateFull = orderService.editFullOrder(createdOrderId, { notes: 'متأخر' }, plus6Min);
      assert.strictEqual(lateFull.error.status, 403);
      assert.strictEqual(lateFull.error.code, 'ORDER_EDIT_WINDOW_EXPIRED');

      const plus11Min = createdMs + 11 * 60 * 1000;
      const lateToppings = orderService.editOrderToppings(
        createdOrderId,
        { items: [{ lineId: firstLineId, toppings: [] }] },
        plus11Min
      );
      assert.strictEqual(lateToppings.error.status, 403);
      assert.strictEqual(lateToppings.error.code, 'TOPPINGS_EDIT_WINDOW_EXPIRED');
    });

    await test('Admin API: login, add item, upload image, edit pricing, and delete item', async () => {
      const badLogin = await request(port, 'POST', '/api/admin/login', { password: 'wrong' }, authHeaders);
      assert.strictEqual(badLogin.status, 401);

      const goodLogin = await request(port, 'POST', '/api/admin/login', { password: config.adminPassword }, authHeaders);
      assert.strictEqual(goodLogin.status, 200);

      // Upload tiny 1x1 PNG
      const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      const uploadRes = await request(port, 'POST', '/api/admin/upload-image', { dataUrl: tinyPng }, adminHeaders);
      assert.strictEqual(uploadRes.status, 201);
      assert(uploadRes.body.imageUrl.startsWith('/uploads/'));

      // Add new item
      const addRes = await request(
        port,
        'POST',
        '/api/admin/items',
        {
          categoryId: 'eastern-pizza',
          nameAr: 'بيتزا اختبار إدارة',
          sizes: [{ code: 'M', labelAr: 'وسط (M)', price: 140 }],
          imageUrl: uploadRes.body.imageUrl,
        },
        adminHeaders
      );
      assert.strictEqual(addRes.status, 201);
      const newItemId = addRes.body.item.id;

      // Update pricing
      const patchRes = await request(
        port,
        'PATCH',
        `/api/admin/items/${newItemId}`,
        { sizes: [{ code: 'M', labelAr: 'وسط (M)', price: 155 }] },
        adminHeaders
      );
      assert.strictEqual(patchRes.status, 200);
      assert.strictEqual(patchRes.body.item.sizes[0].price, 155);

      // Delete test item & uploaded file
      const delRes = await request(port, 'DELETE', `/api/admin/items/${newItemId}`, null, adminHeaders);
      assert.strictEqual(delRes.status, 200);
      const uploadedFilePath = path.resolve(__dirname, '..', '..', 'frontend', uploadRes.body.imageUrl.slice(1));
      if (fs.existsSync(uploadedFilePath)) fs.unlinkSync(uploadedFilePath);
    });

    console.log(`\n🎉 All ${passed} API & Admin test suites passed!`);
  } finally {
    const ordersPath = path.resolve(__dirname, '..', 'storage', 'orders.json');
    if (fs.existsSync(ordersPath)) {
      fs.writeFileSync(ordersPath, JSON.stringify({ orders: {}, dailyCounters: {} }, null, 2), 'utf8');
    }
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});

// Additional verification for Admin Delivery Fees & Offers
(async function verifyDeliveryFeesAndOffers() {
  const { createServer } = require('../server');
  const config = require('../config');
  const http = require('http');
  const assert = require('assert');
  const fs = require('fs');
  const path = require('path');

  function reqJson(port, method, p, body, headers = {}) {
    return new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const r = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: p,
          method,
          headers: {
            'Content-Type': 'application/json',
            ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
            ...headers,
          },
        },
        (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
        }
      );
      r.on('error', reject);
      if (payload) r.write(payload);
      r.end();
    });
  }

  const server = createServer();
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const { port } = server.address();
  const adminHeaders = {
    'x-api-key': config.externalApiKeys[0],
    'x-admin-password': config.adminPassword,
  };

  try {
    // 1. Update delivery fee for matareya and restore it
    const feeRes = await reqJson(port, 'PATCH', '/api/admin/delivery-zones/matareya', { deliveryFee: 33 }, adminHeaders);
    assert.strictEqual(feeRes.status, 200);
    assert.strictEqual(feeRes.body.zone.deliveryFee, 33);
    await reqJson(port, 'PATCH', '/api/admin/delivery-zones/matareya', { deliveryFee: 20 }, adminHeaders);

    // 2. Create, fetch, toggle, and delete offer
    const offerRes = await reqJson(
      port,
      'POST',
      '/api/admin/offers',
      { title: 'عرض تجريبي', badgeText: 'خصم 15%', description: 'تفاصيل العرض' },
      adminHeaders
    );
    assert.strictEqual(offerRes.status, 201);
    const offerId = offerRes.body.offer.id;

    const pubOffers = await reqJson(port, 'GET', '/api/offers', null, { 'x-api-key': config.externalApiKeys[0] });
    assert(pubOffers.body.offers.some((o) => o.id === offerId));

    const delOffer = await reqJson(port, 'DELETE', `/api/admin/offers/${offerId}`, null, adminHeaders);
    assert.strictEqual(delOffer.status, 200);

    console.log('✅ Admin API: delivery fees update & offers announcement work cleanly!');
  } finally {
    const offersFile = path.resolve(__dirname, '..', 'storage', 'offers.json');
    if (fs.existsSync(offersFile)) fs.writeFileSync(offersFile, JSON.stringify({ offers: [] }, null, 2), 'utf8');
    server.close();
  }
})();
