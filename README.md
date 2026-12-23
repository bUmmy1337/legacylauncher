# LegacyMirror

[Неофициальное зеркало Legacy Launcher](https://launcher.bummy.ru/) для Minecraft: Java Edition.

![LegacyMirror](assets/preview.jpg)

Статический сайт на русском и английском языках. Шрифты и иллюстрации хранятся в репозитории. Выбор языка и цвета сохраняется в браузере. Чтобы определить платформу и язык, страница использует настройки браузера и не отправляет запросы в сервисы геолокации.

## Обновление лаунчера

При каждом push в `main`, ручном запуске и каждые шесть часов [GitHub Actions](.github/workflows/static.yml) собирает сайт для GitHub Pages. В настройках Pages источником публикации должен быть выбран GitHub Actions.

1. [Скрипт сборки](scripts/release.mjs) запрашивает [официальный манифест](https://bootstrap.llaun.ch/legacy/bootstrap.json). Резервный сервер — [bootstrap.legacylauncher.ru](https://bootstrap.legacylauncher.ru/legacy/bootstrap.json).
2. Номер стабильного лаунчера и описание изменений берутся из `launcher`. Версия загрузчика `bootstrap_java` и бета-канал `launcher_beta` для этого не используются.
3. Сборка скачивает универсальный загрузчик с сервера обновлений разработчика и сверяет SHA-256 с `bootstrap_java.checksum`. Этот JAR загружает файлы лаунчера при запуске. Для него нужна Java.
4. В Pages публикуется каталог `_site` с данными релиза в `release.js` и `release.json`, а также с файлом `downloads/LegacyLauncher.jar`. При ошибке получения данных или проверки JAR новая сборка не публикуется. Предыдущая остаётся доступной.

Установщики Windows, macOS, Debian/Ubuntu и портативный ZIP открываются по постоянным ссылкам [разработчика](https://llaun.ch/ru) на `dl.llaun.ch`. Их доступность зависит от официального сервера. [Архивные копии на GitHub](https://github.com/bUmmy1337/legacylauncher/releases/tag/launcher) остаются резервным вариантом. Они не перезаписываются и могут быть старше текущего релиза.

## Локальный запуск

Потребуются Node.js 22 или новее и любой статический HTTP-сервер. Сторонних зависимостей у сборки нет.

```sh
node --test scripts/release.test.mjs
node scripts/release.mjs --build
python -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Откройте [локальную сборку](http://127.0.0.1:8000/).

Для редактирования вёрстки можно запустить HTTP-сервер из корня проекта без `--directory _site`. В этом режиме используется сохранённый снимок `release.js`, а JAR загружается напрямую с сайта разработчика. Команда `node scripts/release.mjs` обновляет локальный снимок. Сборка для Pages всегда получает свежие данные независимо от снимка в репозитории.

## Авторские права

Права на лаунчер принадлежат [Legacy Launcher](https://github.com/LegacyLauncher). Используйте зеркало на свой страх и риск. Шрифт Onest распространяется по [SIL Open Font License](assets/fonts/OFL.txt).

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.

This mirror is in no way affiliated with Mojang Studios, nor should it be considered a project endorsed by Mojang Studios.

По вопросам работы зеркала пишите на [contact@circlemc.ru](mailto:contact@circlemc.ru).
