# توثيق واجهة برمجة التطبيقات — بيتزا جهاد (Gehad Pizza REST API)

تتيح هذه الواجهة لأي برنامج خارجي (مثل نظام الكاشير POS، تطبيق موبايل، أو بوت واتساب) الاتصال بالمنيو، والتحقق من مناطق التوصيل، وإنشاء الطلبات، وتعديلها ضمن النوافذ الزمنية المحددة.

## المصادقة (Authentication)
جميع نقاط النهاية تحت `/api/*` (باستثناء `/api/health`) تتطلب إرسال مفتاح API صالح في الترويسة:
- `x-api-key: <YOUR_EXTERNAL_API_KEY>`
- أو `Authorization: Bearer <YOUR_EXTERNAL_API_KEY>`

المفاتيح الافتراضية في `.env.example`:
- للأنظمة الخارجية: `gehad_ext_live_9f8a7b6c5d4e3f2a1b0c`
- لواجهة المتجر: `gehad_web_storefront_2026`

---

## 1. جلب المنيو الكامل
`GET /api/menu`

**الاستجابة `200 OK`:**
```json
{
  "success": true,
  "currency": "EGP",
  "currencySymbolAr": "ج.م",
  "categories": [{ "id": "eastern-pizza", "nameAr": "بيتزا شرقي" }],
  "toppings": [{ "id": "extra-mozzarella", "nameAr": "إضافة موتزاريلا", "price": 20, "type": "savory" }],
  "items": [
    {
      "id": "ep-cheese-mix-gehad",
      "categoryId": "eastern-pizza",
      "nameAr": "بيتزا مشكل جبن جهاد",
      "sizes": [
        { "code": "S", "labelAr": "صغير (S)", "price": 116 },
        { "code": "M", "labelAr": "وسط (M)", "price": 132 },
        { "code": "L", "labelAr": "كبير (L)", "price": 154 }
      ]
    }
  ]
}
```

---

## 2. جلب مناطق التوصيل المعتمدة والمستبعدة
`GET /api/delivery-zones`

**الاستجابة `200 OK`:**
```json
{
  "success": true,
  "branchLocation": { "lat": 30.1205, "lng": 31.3145, "maxRadiusKm": 8.5 },
  "allowedZones": [
    { "id": "matareya", "nameAr": "المطرية", "deliveryFee": 20, "estimatedMinutes": "30 - 40 دقيقة" }
  ],
  "excludedZones": [
    { "id": "zahraa-nasr-city", "nameAr": "زهراء مدينة نصر", "reason": "..." }
  ]
}
```

---

## 3. إنشاء طلب جديد
`POST /api/orders`

**جسم الطلب (Request Body):**
```json
{
  "customer": {
    "name": "أحمد محمد",
    "phone": "01001234567",
    "address": "15 شارع الكابلات، الدور الثالث"
  },
  "delivery": {
    "area": "المطرية",
    "coordinates": { "lat": 30.1215, "lng": 31.3135 }
  },
  "items": [
    {
      "itemId": "ep-cheese-mix-gehad",
      "size": "M",
      "quantity": 2,
      "toppings": ["extra-mozzarella"],
      "itemNotes": "بدون فلفل"
    }
  ],
  "notes": "رن الجرس"
}
```

**الاستجابة الناجحة `201 Created`:** ترجع تفاصيل الطلب مع `editWindows` (مهلة 300 ثانية للتعديل الكامل و600 ثانية للإضافات).
**في حال الحظر الجغرافي `403 Forbidden`:**
- `DELIVERY_ZONE_EXCLUDED` (عند اختيار زهراء مدينة نصر)
- `DELIVERY_ZONE_NOT_SUPPORTED` (عند اختيار منطقة خارج القائمة)
- `OUT_OF_DELIVERY_RANGE` (عند تجاوز 8.5 كم)

---

## 4. استعلام عن طلب وحالة النوافذ الزمنية
`GET /api/orders/:id`

**الاستجابة `200 OK`:** ترجع بيانات الطلب كاملة مع `editWindows.fullOrderEdit.remainingSeconds` و`editWindows.toppingsEdit.remainingSeconds`.
**في حال عدم الوجود:** `404 Not Found` (`ORDER_NOT_FOUND`).

---

## 5. تعديل الطلب بالكامل (خلال 5 دقائق فقط)
`PATCH /api/orders/:id`

**جسم الطلب:**
```json
{
  "items": [
    { "itemId": "ep-cheese-mix-gehad", "size": "L", "quantity": 1, "toppings": ["extra-mozzarella"] }
  ],
  "notes": "تقطيع 8 قطع"
}
```
**في حال انتهاء الـ 5 دقائق:** `403 Forbidden` برمز خطأ `ORDER_EDIT_WINDOW_EXPIRED`.

---

## 6. تعديل الإضافات فقط (خلال 10 دقائق فقط)
`PATCH /api/orders/:id/toppings`

**جسم الطلب:**
```json
{
  "items": [
    { "lineId": "line_1_a1b2", "toppings": ["extra-mozzarella", "extra-jalapeno"] }
  ]
}
```
**في حال انتهاء الـ 10 دقائق:** `403 Forbidden` برمز خطأ `TOPPINGS_EDIT_WINDOW_EXPIRED`.
