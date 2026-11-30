# Wangsheng — Hu Tao fan sayti

## GitHub va Netlify

1. Manba fayllarini GitHub repozitoriysiga joylang.
2. Netlify’da **Add new project → Import an existing project** orqali repozitoriyni tanlang.
3. Repozitoriy ildizidagi `netlify.toml` ochiq fan saytini Node.js 22 bilan yig‘adi. Build buyrug‘i `node scripts/build-netlify.mjs`, nashr papkasi `netlify-dist`. Shu buyruqni mahalliy kompyuterda ham ishlatish mumkin. Netlify muzey va admin manzillarini amaldagi Wangsheng serveriga yo‘naltiradi.

## Kod tuzilishi

- `public/index.html` — ochiq sahifa. `public/guide.css` — Build, materiallar va media galereyasining uslublari.
- `public/build-planner.js` — jamoa qadamlari va materiallar hisobi. `public/explore.js` — hikoya va galereya. `public/site.js` — qurol tanlovi va viktorina.
- `public/seal.js` — headerdagi muhr orqali admin kirishini ochish.
- `public/museum.js`, `public/admin-settings.js` va `public/exhibitions.js` — tashrif so‘rovlari, admin sozlamalari va eksponatlar.
- `worker/museum-admin.js` — admin autentifikatsiyasi va parolni almashtirish. Tashrifchi kodi alohida saqlanadi.
- `node scripts/build.mjs` — fan sayti, muzey va admin panelini Sites uchun yig‘ish. Muzeyga D1 va R2, admin kirishiga serverdagi `MUSEUM_ADMIN_CODE` va `MUSEUM_ADMIN_SESSION_KEY` kerak.

Qahramon, material va qurol tasvirlari Genshin Impact / HoYoverse’ga tegishli. Galereya kartalarida tasvir manbalari, videolarda rasmiy kanal havolalari berilgan.

## Mijozga topshirish

- Bosh sahifadagi qizil Wangsheng muhrini 3 soniya bosib turib admin kirishini oching. Admin panelida **Admin paroli** orqali parolni yangilash mumkin. Parol almashtirilganda ochiq admin seanslari yopiladi.
- **Tashrifchi kodi** bo‘limida muzey kodini belgilang. Tashrifchi o‘z ismi va shu kod bilan so‘rov yuboradi. So‘rovga ruxsat berilgach, muzey so‘rov yuborilgan brauzerda ochiladi.
- **Tashrifchi so‘rovlari** bo‘limida so‘rovni tasdiqlash, rad etish, kirishni yopish yoki yopilgan kirishni qayta ochish mumkin.
- ZIP’da manba kodi va sayt bilan birga keladigan media bor. Jonli muzeydagi tasdiqlar, yuklangan eksponatlar va parol sozlamalari serverdagi ma’lumotlar bazasi va fayl omborida saqlanadi. Netlify nashri shu jonli serverga yo‘naltiradi.
