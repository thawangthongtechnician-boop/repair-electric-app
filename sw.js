/* Service Worker — ระบบแจ้งซ่อมไฟฟ้า เทศบาลตำบลท่าวังทอง
   - เก็บตัวแอป (index.html + ไอคอน) ไว้ในเครื่อง เพื่อให้เปิดแอปได้เร็วและเปิดหน้าแรกได้แม้เน็ตหลุด
   - เปิดหน้าเว็บ: ลองโหลดเวอร์ชันล่าสุดจากเน็ตก่อนเสมอ ถ้าไม่ได้จึงใช้ที่เก็บไว้
   - ไม่ยุ่งกับการส่งข้อมูลไป Apps Script (ข้อมูลต้องออนไลน์เสมอ) และไม่เก็บข้อมูลส่วนตัวใดๆ
   เมื่อแก้ไขไฟล์ในอนาคต ให้เปลี่ยนเลขเวอร์ชัน CACHE ด้านล่าง (เช่น v2) */
const CACHE = 'twt-repair-v1';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                       // การส่งข้อมูล (POST) ปล่อยผ่านตามปกติ
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;        // Apps Script / แผนที่ / รูปจาก Drive ปล่อยผ่านตามปกติ

  if (req.mode === 'navigate') {                          // เปิดหน้าเว็บ (ทุก ?page=... ใช้ index.html ไฟล์เดียวกัน)
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }); }
        return res;
      }).catch(function () { return caches.match('./index.html'); })
    );
    return;
  }

  e.respondWith(                                          // ไฟล์อื่นในโฟลเดอร์เดียวกัน (ไอคอน ฯลฯ): ใช้ที่เก็บไว้ก่อน
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    })
  );
});
