# Wangsheng — Hu Tao fan sayti

## GitHub va Netlify

1. Manba fayllarini GitHub repozitoriysiga joylang.
2. Netlify’da **Add new project → Import an existing project** orqali repozitoriyni tanlang.
3. Repozitoriy ildizidagi `netlify.toml` ochiq fan saytini Node.js 22 bilan yig‘adi. Build buyrug‘i `node scripts/build-netlify.mjs`, nashr papkasi `netlify-dist`. Shu buyruqni mahalliy kompyuterda ham ishlatish mumkin.
4. Muzey va admin havolalari Wangshengning amaldagi manziliga yo‘naltiradi. U yerda hisob, tasdiqlar, zallar, ovozlar va yuklangan rasmlar ishlaydi. Manzil o‘zgarsa, `netlify.toml` dagi ikkita `to` qiymatini yangilang.

## Kod tuzilishi

- `public/index.html` — ochiq sahifa. `public/guide.css` — Build, materiallar va media galereyasining uslublari.
- `public/build-planner.js` — jamoa qadamlari va materiallar hisobi. `public/explore.js` — hikoya va galereya. `public/site.js` — qurol tanlovi va viktorina.
- `worker/`, `drizzle/` va `collection/` — muzey serveri, ma’lumotlar bazasi migratsiyalari va himoyalangan media. Ular Netlify nashr papkasiga kirmaydi. Muzeyning mustaqil ko‘chirilishi hisobni tekshirish, D1 bazasi va R2 saqlash joyini yangi serverda ulashni talab qiladi.
- `node scripts/build.mjs` — amaldagi muzey serveri va ochiq sahifani Sites uchun yig‘ish.

Qahramon, material va qurol tasvirlari Genshin Impact / HoYoverse’ga tegishli. Galereya kartalarida tasvir manbalari, videolarda rasmiy kanal havolalari berilgan.
