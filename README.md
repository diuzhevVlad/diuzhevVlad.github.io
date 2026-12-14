# Владислав Дюжев · Robotics & ML

Статический сайт на Astro для GitHub Pages. По умолчанию сайт открывается на английском языке и использует системную тему. Русская версия доступна по адресу `/ru.html`. Браузер запоминает тему, выбранную вручную.

## Обновление резюме

- [src/data/resume.ts](src/data/resume.ts) содержит контакты, публикацию, проекты, опыт и образование. В вызовах `t(…)` первый текст русский, второй английский.
- [src/components/Resume.astro](src/components/Resume.astro) задаёт порядок блоков. Описание MC-DeTra находится в [шаблоне страницы проекта](src/pages/%5Bproject%5D.astro).
- [public/site.css](public/site.css) отвечает за экран, [public/print.css](public/print.css) за печать. Для замены фотографии обновите `public/portrait.jpg` и проверьте обрезку в `.portrait img`.
- Публикации добавляются вручную. Ссылка Google Scholar ведёт в профиль автора.

## Анимация

Файлы `public/junction.gif` и `public/junction.png` уже готовы для публикации. При включённом ограничении движения сайт показывает статичный кадр. Чтобы изменить сцену, отредактируйте `scripts/render-map.mjs` и после установки Playwright и FFmpeg выполните `node scripts/render-map.mjs`.

## Локальный запуск

Нужны Node.js 24.15+ и npm. Для первой установки выполните

```sh
npm ci
npx playwright install --only-shell chromium
npm run build
npm test
npm run preview
```

Если в Linux не хватает библиотек Chromium, используйте `npx playwright install --with-deps --only-shell chromium`. Для уже установленного браузера можно задать переменную `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` с полным путём к исполняемому файлу.

`npm run dev` сначала создаёт PDF и затем запускает сервер разработки. Страницы обновляются при редактировании исходников. Чтобы обновить скачиваемые PDF после правок, запустите `npm run build`.

## Сборка и публикация

Сборка создаёт сайт в `dist/`. Его можно открыть локально через `dist/index.html`. Playwright раскрывает описания проектов и печатает обе версии в формате A4 в `Vladislav-Diuzhev-ru.pdf` и `Vladislav-Diuzhev-en.pdf`. По адресу `/assets/pdf/VladislavDiuzhev_resume.pdf` доступна копия актуального русского резюме для обратной совместимости.

В настройках репозитория в разделе **Settings → Pages → Build and deployment → Source** выберите **GitHub Actions**. [Сценарий публикации](.github/workflows/pages.yml) собирает и тестирует сайт при изменениях в main и в pull request. Публикация идёт только из main. Для ручного запуска выберите **Actions → Build and publish resume → Run workflow**.
