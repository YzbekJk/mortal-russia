# Mortal Russia — битва правителей

Файтинг по мотивам российской истории. Локации — века (IX–XX), бойцы — правители, а способности названы по их добрым делам для государства.

- **Сюжет (без сети):** победи всех правителей (58 боссов, от Рюрика до Ельцина), перед каждым боем — реплики. За победы дают **сливы**.
- **Сливы** тратятся на **сундуки** (выпадают правители с IX века до века твоего текущего этапа) и на оформление профиля (рамки, фоны, титулы).
- **Онлайн:** поиск соперника через Supabase Realtime. Аккаунты — по почте (Supabase Auth).
- Играть можно **на сайте** и **в APK** (скачивается с сайта).

Управление: A/D — движение, W — прыжок, S — блок, J — удар, K — сильный удар, L и U — способности. На телефоне — кнопки на экране.

## 1. Supabase (аккаунты и онлайн)
1. Создай проект на supabase.com.
2. SQL Editor → вставь `supabase/schema.sql` → Run.
3. Authentication → Providers → Email включён. (Если не хочешь подтверждать почту — выключи «Confirm email».)
4. Project Settings → API: скопируй **Project URL** и **anon public key** в `js/config.js`.
5. Authentication → URL Configuration: добавь адрес сайта `https://<твой-логин>.github.io/mortal-russia/`.

Без этих ключей игра всё равно работает: сюжет, сундуки и профиль сохраняются на устройстве.

## 2. GitHub
```bash
git init -b main && git add . && git commit -m "Mortal Russia"
gh repo create mortal-russia --public --source . --push
```
Затем Settings → Pages → Source: **GitHub Actions**. Сайт появится по адресу `https://<логин>.github.io/mortal-russia/`.

## 3. APK
Workflow `Build APK` (Actions) собирает Android-приложение (Capacitor) и кладёт `mortal-russia.apk` в Releases. Кнопка «Скачать APK» на сайте ведёт на `releases/latest/download/mortal-russia.apk` (ссылка задаётся в `js/config.js`, `APK_URL`). Запусти его вручную: Actions → Build APK → Run workflow.

## Структура
`index.html`, `css/` — оболочка и интерфейс · `js/data.js` — правители, века, косметика · `js/art.js` — пиксель-графика (фоны и бойцы рисуются кодом) · `js/engine.js` — боевая система, ИИ · `js/online.js` — Supabase · `js/ui.js` — экраны и режимы.

## Ограничение
Прогресс (сливы, коллекция) хранится в профиле, который клиент может изменить сам — для публичного рейтинга позже стоит перенести начисление на серверные функции.
