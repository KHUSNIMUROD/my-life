# MY LIFE — Personal Planner & Daily Organizer

Shaxsiy rejalashtiruvchi web-ilova: kunlik rejalar, haftalik kalendar, vazifalar, joylar, eslatmalar va statistika. Vaqt zonasi: **Asia/Almaty**.

## Imkoniyatlar
- **Bosh sahifa** — sana, hafta kuni, jonli soat, bugungi/bajarilgan/qolgan rejalar, eng yaqin reja, kunlik progress, ertangi kun, muhim (pin) rejalar, bugungi vazifalar.
- **Kunlik reja** — nom, sana, boshlanish/tugash, joy, manzil, izoh, muhimlik (Past/O‘rta/Yuqori), kategoriya, bajarildi holati. Qo‘shish, tahrirlash, o‘chirish (bekor qilish bilan), bajarildi deb belgilash. Vaqt chizig‘i, bo‘sh vaqtlar, «hozir» chizig‘i, filtrlar.
- **Haftalik kalendar** — Dushanba–Yakshanba; kompyuterda soatlik jadval (sichqoncha bilan boshqa kun/vaqtga sudrash), telefonda ro‘yxat (bosib turib sudrash). Bo‘sh vaqtlar, bugungi kun ajratilgan.
- **Joylar** — Ish, Sport zal, Uchrashuv, Do‘kon, Oila bilan vaqt, Shaxsiy ishlar; manzil, Google Maps / 2GIS havolasi.
- **Vazifalar** — Bugun / Bu hafta / Keyinroq / Bajarilgan, deadline, muddati o‘tganlar belgisi.
- **Eslatmalar** — 5/10/30 daqiqa, 1–2 soat, 1 kun oldin; brauzer bildirishnomasi (service worker orqali) + ilova ichida.
- **Statistika** — kunlik bajarilganlar, haftalik samaradorlik, oylik rejalar, bajarilmaganlar, kategoriyalar bo‘yicha vaqt (Chart.js).
- Qidiruv va sana bo‘yicha filter, takrorlanuvchi rejalar (har kuni / ish kunlari / har hafta / har oy), pin, boshqa sanaga ko‘chirish, PDF va Excel eksport, JSON zaxira/tiklash, yorug‘/qorong‘i mavzu, PWA (oflayn ishlaydi, bosh ekranga o‘rnatiladi).

## Ma’lumotlar qayerda saqlanadi
- **Lokal rejim** (standart): brauzerdagi IndexedDB bazasida — sahifa yangilansa ham yo‘qolmaydi.
- **Hisob + bulut** (Supabase): email/parol bilan kirish, ma’lumotlar bulutdagi PostgreSQL bazasida, barcha qurilmalarda sinxron. Internet bo‘lmasa ham ishlaydi, keyin sinxronlanadi.

### Supabase’ni ulash (5 daqiqa, bepul)
1. https://supabase.com da yangi loyiha yarating.
2. **SQL Editor** → `supabase.sql` faylidagi kodni ishga tushiring.
3. **Authentication → URL Configuration** → Site URL ga saytingiz manzilini yozing.
4. **Project Settings → API** dan `Project URL` va `anon public` kalitni `js/config.js` ga yozing.

## Ishga tushirish
Build kerak emas — oddiy statik sayt. Lokal: `python3 -m http.server` va `http://localhost:8000`. Hostinq: GitHub Pages, Netlify va h.k.

Klaviatura: `N` — yangi reja, `/` — qidiruv, `T` — bugun, `W` — hafta.
