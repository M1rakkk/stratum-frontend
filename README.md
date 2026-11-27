# Stratum Frontend

Frontend SaaS-платформы Stratum для сбора, обработки и анализа экологических измерений из CSV, SQLite, REST API и Webhook.

## Возможности MVP

- авторизация по рабочему пространству с ролями `editor` и `viewer`;
- обзор фактических показателей и последних загрузок;
- создание и настройка источников, расписания, пауза и ручной запуск;
- выпуск webhook-ключа с однократным показом секрета;
- журнал заданий, карточка обработки, повтор failed-загрузки и карантин;
- актуальные измерения с фильтрами и история ревизий;
- адаптивные desktop/mobile представления и русскоязычный интерфейс.

Backend и OpenAPI-контракт: [Vlone111/stratum-backend](https://github.com/Vlone111/stratum-backend).

## Требования

- Node.js 20.19+ или 22.12+
- npm 10+
- запущенный backend Stratum на `http://127.0.0.1:8000`

## Запуск

```sh
cp .env.example .env.local
npm ci
npm run generate:api
npm run dev
```

Приложение откроется на `http://127.0.0.1:5173`.

## Проверки

```sh
npm run lint
npm run test
npm run build
npm audit
```

E2E-тесты не содержат учётных данных. Для сценариев с авторизацией передайте временные переменные окружения:

```sh
STRATUM_E2E_WORKSPACE=ural \
STRATUM_E2E_LOGIN=editor \
STRATUM_E2E_PASSWORD='<локальный пароль demo>' \
STRATUM_E2E_VIEWER_WORKSPACE=ural \
STRATUM_E2E_VIEWER_LOGIN=viewer \
STRATUM_E2E_VIEWER_PASSWORD='<локальный пароль viewer>' \
STRATUM_E2E_EMPTY_WORKSPACE=volga \
STRATUM_E2E_EMPTY_LOGIN=editor \
STRATUM_E2E_EMPTY_PASSWORD='<локальный пароль volga>' \
npm run test:e2e
```

Пароли создаются командой `python -m scripts.demo` в локальном файле backend `.demo/demo-login.txt`. Не копируйте этот файл в frontend и не добавляйте его в Git.

## Контракт API

Закреплённая копия OpenAPI находится в `openapi/stratum.openapi.json`. Типы генерируются в `src/api/generated.ts`; generated-файл вручную не редактируется.

Токен сессии хранится только в памяти. После обновления страницы требуется повторный вход.

Базовый URL задаётся только через `VITE_API_BASE_URL`. Файл `.env.example` содержит безопасное локальное значение; реальные секреты в Vite-переменные добавлять нельзя, поскольку они попадают в браузерный bundle.

## Структура

```text
src/
├── api/          # типизированный клиент и OpenAPI-типы
├── app/          # маршрутизация и провайдеры
├── auth/         # сессия в памяти и guards ролей
├── components/   # AppShell и общие UI-компоненты
├── features/     # session, overview, sources, runs, readings
└── shared/       # дизайн-токены, тема и форматирование
```

## Production build

```sh
npm ci
npm run build
```

Статические файлы создаются в `dist/`. Для SPA хостинг должен перенаправлять неизвестные маршруты на `index.html`. Перед production API необходим HTTPS; CORS-origin frontend задаётся на стороне backend.
