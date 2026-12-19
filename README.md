# UniVerse · Jinx Folio III
Відкрийте Jinx-Folio-III.html у браузері. Ця версія зберігає налаштування окремо від попередніх копій.
Для локальної збірки з готовим пакетом src/interactive.js виконайте node build.cjs.
Після редагування JSX виконайте node build.cjs --jsx зі встановленими залежностями з package.json.
Тести запускаються окремо, наприклад node widgets-test.cjs. Для них потрібен jsdom.

Зображення для локального прототипу. Дозвіл на публікацію окремо не перевірявся.
Портрет • Alpha Coders, автора у джерелі не вказано https://wall.alphacoders.com/big.php?i=1193344
Контур • Yuthapol S. https://www.behance.net/gallery/133312953/Arcane-Jinx-Fanart
Перші два зображення стиснуті для HTML, оригінали є в photos/alpha-original.jpg та photos/yuthapol.jpg.
Classic, Enemy, Fractured • Riot Games https://www.leagueoflegends.com/en-us/champions/jinx/
Ескізи міміки • Riot Games https://universe.leagueoflegends.com/en_US/champion/jinx/
Jinx-Banner.html — окрема версія з банером. photos/cut.png — портрет Alpha Coders з фоном, видаленим через ImageGen. Обидві версії створює node build.cjs.
Jinx-Banner-Dark.html — банер із темною темою за замовчуванням. Обидві версії банера підтримують Світла / Темна у налаштуваннях Jinx. Малюнок банера — src/jinx-wall.svg.
Портрети fan, classic, enemy та fractured оброблено через ImageGen за мотивами відповідних ілюстрацій. Деталі обличчя та плечей реконструйовано. Оригінали JPG збережені у photos.
Мова інтерфейсу перемикається кнопкою EN / UA у шапці та на сторінці входу. Словник у src/en.json, логіка у src/language.js, тест node locale-test.cjs. Вибір зберігається локально для кожної версії.
Спільні стилі розділів — src/sections.css. Для перевірки вкладок запустіть node sections-test.cjs та node sections-test.cjs Jinx-Banner-Dark.html --en.

## Сервер

Прототип доступний на https://prototype.universemvp.tech. На сервері UniVerse репозиторій лежить у `/opt/prototype`, nginx віддає лише три HTML-файли, а `Jinx-Folio-III.html` відкривається як головна сторінка. Маршрут для піддомену задано в `deploy/Caddyfile` репозиторію uni-verse.

Оновлення після нової збірки HTML:

    cd /opt/prototype && git pull && docker compose up -d --force-recreate
