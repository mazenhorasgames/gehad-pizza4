const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config');
const { findMenuItem, findTopping } = require('../data/menu');
const { validateDeliveryLocation } = require('../data/deliveryZones');
const settingsData = require('../data/settings');

const STORAGE_DIR = path.resolve(__dirname, '..', 'storage');
const ORDERS_FILE = path.join(STORAGE_DIR, 'orders.json');

function ensureStorage() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(
      ORDERS_FILE,
      JSON.stringify({ orders: {}, dailyCounters: {} }, null, 2),
      'utf8'
    );
  }
}

function readOrdersState() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      orders: parsed && typeof parsed.orders === 'object' ? parsed.orders : {},
      dailyCounters:
        parsed && typeof parsed.dailyCounters === 'object' ? parsed.dailyCounters : {},
    };
  } catch {
    return { orders: {}, dailyCounters: {} };
  }
}

function writeOrdersState(state) {
  ensureStorage();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function getCairoDateParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const parts = formatter.formatToParts(date);
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  return `${day}${month}${year}`;
}

function generateOrderId(state) {
  const datePrefix = getCairoDateParts(new Date());
  const currentSeq = Number(state.dailyCounters[datePrefix] || 0) + 1;
  state.dailyCounters[datePrefix] = currentSeq;
  const paddedSeq = String(currentSeq).padStart(4, '0');
  return `${datePrefix}-${paddedSeq}`;
}

function buildNormalizedItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      error: {
        status: 400,
        code: 'EMPTY_ORDER_ITEMS',
        message: 'يجب إضافة صنف واحد على الأقل لإتمام الطلب.',
      },
    };
  }

  const normalized = [];
  let subtotal = 0;

  for (let i = 0; i < rawItems.length; i += 1) {
    const entry = rawItems[i];
    const menuItem = findMenuItem(entry.itemId);
    if (!menuItem) {
      return {
        error: {
          status: 400,
          code: 'INVALID_MENU_ITEM',
          message: `الصنف غير موجود في المنيو: ${entry.itemId}`,
        },
      };
    }

    const sizeCode = String(entry.size || menuItem.sizes[0].code).toUpperCase();
    const sizeObj = menuItem.sizes.find((s) => s.code === sizeCode);
    if (!sizeObj) {
      return {
        error: {
          status: 400,
          code: 'INVALID_ITEM_SIZE',
          message: `الحجم "${sizeCode}" غير متاح للصنف "${menuItem.nameAr}".`,
        },
      };
    }

    const quantity = Number(entry.quantity || 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return {
        error: {
          status: 400,
          code: 'INVALID_QUANTITY',
          message: 'الكمية يجب أن تكون رقماً صحيحاً بين 1 و 50.',
        },
      };
    }

    const rawToppings = Array.isArray(entry.toppings) ? entry.toppings : [];
    const uniqueToppingIds = Array.from(new Set(rawToppings));
    const resolvedToppings = [];
    let toppingsUnitTotal = 0;

    for (const toppingId of uniqueToppingIds) {
      const topping = findTopping(toppingId);
      if (!topping) {
        return {
          error: {
            status: 400,
            code: 'INVALID_TOPPING',
            message: `الإضافة غير موجودة: ${toppingId}`,
          },
        };
      }
      resolvedToppings.push({
        id: topping.id,
        nameAr: topping.nameAr,
        price: topping.price,
      });
      toppingsUnitTotal += topping.price;
    }

    const unitPrice = sizeObj.price + toppingsUnitTotal;
    const lineTotal = unitPrice * quantity;
    subtotal += lineTotal;

    normalized.push({
      lineId: entry.lineId || `line_${i + 1}_${crypto.randomBytes(2).toString('hex')}`,
      itemId: menuItem.id,
      nameAr: menuItem.nameAr,
      svgKey: menuItem.svgKey,
      size: sizeObj.code,
      sizeLabelAr: sizeObj.labelAr,
      basePrice: sizeObj.price,
      quantity,
      toppings: resolvedToppings,
      toppingsUnitTotal,
      unitPrice,
      lineTotal,
      itemNotes: entry.itemNotes ? String(entry.itemNotes).trim().slice(0, 200) : '',
    });
  }

  return { items: normalized, subtotal };
}

function computeEditWindows(order, nowMs = Date.now()) {
  const createdMs = new Date(order.createdAt).getTime();
  const fullEditDeadlineMs = createdMs + config.orderFullEditWindowSeconds * 1000;
  const toppingsDeadlineMs = createdMs + config.toppingsEditWindowSeconds * 1000;

  const fullOrderRemainingSeconds = Math.max(0, Math.floor((fullEditDeadlineMs - nowMs) / 1000));
  const toppingsRemainingSeconds = Math.max(0, Math.floor((toppingsDeadlineMs - nowMs) / 1000));

  return {
    fullOrderEdit: {
      allowed: fullOrderRemainingSeconds > 0,
      windowSeconds: config.orderFullEditWindowSeconds,
      remainingSeconds: fullOrderRemainingSeconds,
      expiresAt: new Date(fullEditDeadlineMs).toISOString(),
    },
    toppingsEdit: {
      allowed: toppingsRemainingSeconds > 0,
      windowSeconds: config.toppingsEditWindowSeconds,
      remainingSeconds: toppingsRemainingSeconds,
      expiresAt: new Date(toppingsDeadlineMs).toISOString(),
    },
  };
}

function formatOrderResponse(order, nowMs = Date.now()) {
  return {
    ...order,
    editWindows: computeEditWindows(order, nowMs),
  };
}

function createOrder(payload) {
  const customer = payload.customer || {};
  const customerName = String(customer.name || '').trim();
  const customerPhone = String(customer.phone || '').trim();
  const isPickup = String(payload.fulfillmentType || payload.delivery?.type || 'delivery').toLowerCase() === 'pickup';
  const rawAddressText = String(customer.address || '').trim();
  const addressText = isPickup
    ? (rawAddressText || 'استلام من المطعم — 13 شارع متحف المطرية - ميدان النعام')
    : rawAddressText;

  if (!customerName || customerName.length < 2) {
    return {
      error: {
        status: 400,
        code: 'CUSTOMER_NAME_REQUIRED',
        message: 'يرجى إدخال اسم العميل بشكل صحيح.',
      },
    };
  }

  if (!/^01[0125][0-9]{8}$/.test(customerPhone)) {
    return {
      error: {
        status: 400,
        code: 'INVALID_EGYPT_PHONE',
        message: 'يرجى إدخال رقم موبايل مصري صحيح مكون من 11 رقماً (يبدأ بـ 010 أو 011 أو 012 أو 015).',
      },
    };
  }

  let deliveryObj;
  let deliveryFee = 0;

  if (isPickup) {
    deliveryFee = 0;
    deliveryObj = {
      type: 'pickup',
      zoneId: 'pickup',
      area: 'استلام من المطعم',
      estimatedMinutes: '15 - 25 دقيقة',
      deliveryFee: 0,
      coordinates: null,
    };
  } else {
    if (!addressText || addressText.length < 5) {
      return {
        error: {
          status: 400,
          code: 'ADDRESS_REQUIRED',
          message: 'يرجى كتابة العنوان بالتفصيل (الشارع، رقم العمارة، الدور/الشقة).',
        },
      };
    }

    const deliveryCheck = validateDeliveryLocation({
      area: payload.delivery?.area || customer.area,
      areaId: payload.delivery?.areaId,
      coordinates: payload.delivery?.coordinates,
      addressText,
    });

    if (!deliveryCheck.allowed) {
      return {
        error: {
          status: 403,
          code: deliveryCheck.code,
          message: deliveryCheck.message,
        },
      };
    }

    deliveryFee = deliveryCheck.zone.deliveryFee;
    deliveryObj = {
      type: 'delivery',
      zoneId: deliveryCheck.zone.id,
      area: deliveryCheck.zone.nameAr,
      estimatedMinutes: deliveryCheck.zone.estimatedMinutes,
      deliveryFee,
      coordinates: payload.delivery?.coordinates || null,
    };
  }

  const itemsResult = buildNormalizedItems(payload.items);
  if (itemsResult.error) {
    return { error: itemsResult.error };
  }

  const ordersState = readOrdersState();
  const orderId = generateOrderId(ordersState);
  const nowIso = new Date().toISOString();
  const subtotal = itemsResult.subtotal;
  const menuDiscount = settingsData.getSettings().menuDiscount || { enabled: false, percent: 0, label: '' };
  const discountPercent = menuDiscount.enabled && menuDiscount.percent > 0 ? menuDiscount.percent : 0;
  const discountAmount = discountPercent > 0 ? Math.round((subtotal * discountPercent) / 100) : 0;
  const total = Math.max(0, subtotal - discountAmount) + deliveryFee;

  const order = {
    id: orderId,
    fulfillmentType: isPickup ? 'pickup' : 'delivery',
    fulfillmentTypeAr: isPickup ? 'استلام من المطعم' : 'توصيل للمنزل',
    status: 'confirmed',
    statusAr: 'تم تأكيد الطلب وجاري التجهيز',
    createdAt: nowIso,
    updatedAt: nowIso,
    customer: {
      name: customerName,
      phone: customerPhone,
      address: addressText,
    },
    delivery: deliveryObj,
    items: itemsResult.items,
    notes: payload.notes ? String(payload.notes).trim().slice(0, 400) : '',
    paymentMethod: 'cash_on_delivery',
    paymentMethodAr: isPickup ? 'الدفع عند الاستلام من المطعم' : 'الدفع عند الاستلام',
    pricing: {
      subtotal,
      discountPercent,
      discountAmount,
      discountLabel: discountPercent > 0 ? (menuDiscount.label || '') : '',
      deliveryFee,
      total,
      currency: 'EGP',
    },
    editHistory: [],
  };

  ordersState.orders[order.id] = order;
  writeOrdersState(ordersState);

  return { order: formatOrderResponse(order) };
}

function getOrderById(orderId) {
  const ordersState = readOrdersState();
  const order = ordersState.orders[orderId];
  if (!order) {
    return {
      error: {
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: `لم يتم العثور على طلب برقم ${orderId}.`,
      },
    };
  }
  return { order: formatOrderResponse(order) };
}

function editFullOrder(orderId, payload, nowMs = Date.now()) {
  const ordersState = readOrdersState();
  const order = ordersState.orders[orderId];
  if (!order) {
    return {
      error: {
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: `لم يتم العثور على طلب برقم ${orderId}.`,
      },
    };
  }

  const windows = computeEditWindows(order, nowMs);
  if (!windows.fullOrderEdit.allowed) {
    return {
      error: {
        status: 403,
        code: 'ORDER_EDIT_WINDOW_EXPIRED',
        message: 'انتهت مهلة الـ 5 دقائق المسموحة لتعديل الطلب بالكامل. يمكنك تعديل الإضافات فقط إذا كانت مهلة الـ 10 دقائق ما زالت سارية.',
        editWindows: windows,
      },
    };
  }

  if (payload.items !== undefined) {
    const itemsResult = buildNormalizedItems(payload.items);
    if (itemsResult.error) {
      return { error: itemsResult.error };
    }
    order.items = itemsResult.items;
    order.pricing.subtotal = itemsResult.subtotal;
    const dp1 = order.pricing.discountPercent || 0;
    const da1 = dp1 > 0 ? Math.round((itemsResult.subtotal * dp1) / 100) : 0;
    order.pricing.discountAmount = da1;
    order.pricing.total = Math.max(0, itemsResult.subtotal - da1) + order.pricing.deliveryFee;
  }

  if (payload.notes !== undefined) {
    order.notes = String(payload.notes || '').trim().slice(0, 400);
  }

  order.updatedAt = new Date(nowMs).toISOString();
  order.editHistory.push({
    type: 'full_order_edit',
    at: order.updatedAt,
  });

  ordersState.orders[order.id] = order;
  writeOrdersState(ordersState);

  return { order: formatOrderResponse(order, nowMs) };
}

function editOrderToppings(orderId, payload, nowMs = Date.now()) {
  const ordersState = readOrdersState();
  const order = ordersState.orders[orderId];
  if (!order) {
    return {
      error: {
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: `لم يتم العثور على طلب برقم ${orderId}.`,
      },
    };
  }

  const windows = computeEditWindows(order, nowMs);
  if (!windows.toppingsEdit.allowed) {
    return {
      error: {
        status: 403,
        code: 'TOPPINGS_EDIT_WINDOW_EXPIRED',
        message: 'انتهت مهلة الـ 10 دقائق المسموحة لتعديل الإضافات والتخصيصات على هذا الطلب.',
        editWindows: windows,
      },
    };
  }

  const updates = Array.isArray(payload.items) ? payload.items : [];
  if (updates.length === 0) {
    return {
      error: {
        status: 400,
        code: 'TOPPINGS_UPDATES_REQUIRED',
        message: 'يرجى تحديد الأصناف المراد تعديل إضافاتها.',
      },
    };
  }

  for (const update of updates) {
    const targetLine = order.items.find(
      (line) => line.lineId === update.lineId || line.itemId === update.itemId
    );
    if (!targetLine) {
      return {
        error: {
          status: 400,
          code: 'ORDER_LINE_NOT_FOUND',
          message: `لم يتم العثور على الصنف المطلوب تعديله في الطلب (${update.lineId || update.itemId}).`,
        },
      };
    }

    const rawToppings = Array.isArray(update.toppings) ? update.toppings : [];
    const uniqueToppings = Array.from(new Set(rawToppings));
    const resolvedToppings = [];
    let toppingsUnitTotal = 0;

    for (const toppingId of uniqueToppings) {
      const topping = findTopping(toppingId);
      if (!topping) {
        return {
          error: {
            status: 400,
            code: 'INVALID_TOPPING',
            message: `الإضافة غير موجودة: ${toppingId}`,
          },
        };
      }
      resolvedToppings.push({
        id: topping.id,
        nameAr: topping.nameAr,
        price: topping.price,
      });
      toppingsUnitTotal += topping.price;
    }

    targetLine.toppings = resolvedToppings;
    targetLine.toppingsUnitTotal = toppingsUnitTotal;
    targetLine.unitPrice = targetLine.basePrice + toppingsUnitTotal;
    targetLine.lineTotal = targetLine.unitPrice * targetLine.quantity;
  }

  const newSubtotal = order.items.reduce((sum, item) => sum + item.lineTotal, 0);
  order.pricing.subtotal = newSubtotal;
  const dp2 = order.pricing.discountPercent || 0;
  const da2 = dp2 > 0 ? Math.round((newSubtotal * dp2) / 100) : 0;
  order.pricing.discountAmount = da2;
  order.pricing.total = Math.max(0, newSubtotal - da2) + order.pricing.deliveryFee;
  order.updatedAt = new Date(nowMs).toISOString();
  order.editHistory.push({
    type: 'toppings_edit',
    at: order.updatedAt,
  });

  ordersState.orders[order.id] = order;
  writeOrdersState(ordersState);

  return { order: formatOrderResponse(order, nowMs) };
}

function listOrders({ date, since } = {}) {
  const ordersState = readOrdersState();
  let list = Object.values(ordersState.orders || {});
  if (date) {
    list = list.filter((o) => String(o.createdAt || '').startsWith(date));
  }
  if (since) {
    const sinceMs = new Date(since).getTime();
    if (!Number.isNaN(sinceMs)) {
      list = list.filter((o) => {
        const updated = new Date(o.updatedAt || o.createdAt).getTime();
        return updated >= sinceMs;
      });
    }
  }
  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const nowMs = Date.now();
  return list.map((o) => formatOrderResponse(o, nowMs));
}

module.exports = {
  createOrder,
  getOrderById,
  listOrders,
  editFullOrder,
  editOrderToppings,
  computeEditWindows,
};
