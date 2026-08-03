# Macro Tracker

Мобилно приложение за проследяване на калории и макронутриенти (протеини,
въглехидрати, мазнини) чрез снимка на храна. Снимката се анализира с Claude
Vision API, който разпознава продуктите и оценява хранителните стойности.

## Структура

- `backend/` — Express + TypeScript API. Auth (JWT), извикване на Claude за
  анализ на снимки, съхранение на хранения в SQLite (през Prisma).
- `mobile/` — Expo (React Native) приложение. Екрани за вход/регистрация,
  снимане/избор на снимка, преглед и редакция на разпознатите макроси,
  дневник с история и дневни суми.

## Backend — стартиране

```bash
cd backend
npm install
cp .env.example .env
# редактирай .env и сложи истински ANTHROPIC_API_KEY и JWT_SECRET
npx prisma migrate dev --name init
npm run dev
```

Сървърът тръгва на `http://localhost:3000`. Нужен е API ключ от
https://console.anthropic.com за `ANTHROPIC_API_KEY`.

### API endpoints

- `POST /auth/register` `{ email, password, name? }`
- `POST /auth/login` `{ email, password }`
- `POST /meals/analyze` (multipart, поле `photo`) — връща анализ на макросите,
  без да го записва
- `POST /meals` `{ name, calories, proteinG, carbsG, fatG, imageBase64?, eatenAt? }`
  — записва хранене в дневника
- `GET /meals?date=YYYY-MM-DD` — списък с хранения за деня
- `GET /meals/summary/daily?date=YYYY-MM-DD` — дневни суми на макросите
- `DELETE /meals/:id` — изтрива запис

Всички `/meals` endpoint-и изискват `Authorization: Bearer <token>`.

## Mobile — стартиране

```bash
cd mobile
npm install
# ако бекендът не е на localhost (напр. тестваш на телефон), задай:
# EXPO_PUBLIC_API_URL=http://<твоя-IP>:3000
npx expo start
```

Сканирай QR кода с Expo Go (Android) или камерата (iOS), или пусни
`npm run android` / `npm run ios` със симулатор.

**Важно:** когато тестваш на физическо устройство, `localhost` сочи към самия
телефон, не към компютъра ти. Задай `EXPO_PUBLIC_API_URL` с реалния IP адрес
на машината, на която работи бекендът (в същата Wi-Fi мрежа).

## Как работи разпознаването

1. Потребителят снима или избира снимка на храна в приложението.
2. Снимката се качва към `/meals/analyze`.
3. Бекендът я изпраща към Claude (vision + tool use), който връща
   структуриран JSON с разпознатите продукти, количества и оценени
   калории/протеин/въглехидрати/мазнини.
4. Резултатът се показва в приложението с възможност за ръчна корекция
   преди запис в дневника.

Оценките на Claude са приблизителни (базирани на визуален анализ и типични
хранителни стойности) — за по-голяма точност потребителят може да коригира
стойностите преди да запази записа.

## Известни ограничения

- Снимките в историята се пазят като base64 в SQLite базата — добре за MVP,
  но за производствена употреба е по-добре да се качват в обектно хранилище
  (S3 и т.н.) и да се пази само линк.
- `mobile/package.json` е върху Expo SDK 51. `npm audit` показва уязвимости в
  build-tooling-a на Expo (CLI/plist/postcss, ползвани само при `expo start`/
  `expo export`, не в самото приложение) — фиксът изисква ъпгрейд до Expo
  SDK 57, което е breaking change извън обхвата на този MVP.
- За production release трябва JWT_SECRET да е дълга случайна стойност, а
  SQLite вероятно да се замени с Postgres.
