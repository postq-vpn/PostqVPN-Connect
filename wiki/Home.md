# PostqVPN Connect

Панель для роутеров **Keenetic** и **Netcraze**, которая включает VPN для всего дома: вставляете ссылку на подписку,
выбираете устройства — и VPN работает на них без отдельных приложений.

![Главная страница панели](https://github.com/postq-vpn/PostqVPN-Connect/blob/main/docs/preview-v1.3.png?raw=true)

Установка, возможности и всё, что панель меняет на роутере, — в [README](https://github.com/postq-vpn/PostqVPN-Connect#readme).
Ответы на частые вопросы — в разделе [Вопросы и ответы](FAQ).

## Коротко

| | |
| --- | --- |
| Адрес панели | `http://192.168.1.1:1000` (IP вашего роутера, порт `1000`) |
| Установка и обновление | `curl -L https://raw.githubusercontent.com/postq-vpn/PostqVPN-Connect/main/setup.sh \| sh -s -- auto` |
| Пароль | После установки выключен — включите в «Настройки» → «Вход в панель» |
| Журнал панели | `/opt/var/log/xkeen-ui.log` |

## Команды на роутере

| Команда | Что делает |
| --- | --- |
| `xkeen-ui start` / `stop` / `restart` / `status` | Управление панелью |
| `xkeen-ui reset-password` | Сбросить пароль; новый задаётся при следующем входе |
| `xkeen-ui setup` | Запустить установщик |
| `xkeen-ui -v` | Версия панели и модель роутера |

## Где что лежит

| Путь | Что это |
| --- | --- |
| `/opt/sbin/xkeen-ui` | Программа панели |
| `/opt/etc/init.d/S99xkeen-ui` | Скрипт запуска; здесь же меняется порт (`ARGS="-p 1000"`) |
| `/opt/etc/xkeen/xkeen-ui.json` | Настройки панели |
| `/opt/etc/xkeen/xkeen.json` | Настройки XKeen, в том числе токен доступа к роутеру |
| `/opt/var/log/xray` | Журналы Xray |
| `/opt/backups` | Резервные копии конфигов |

## Поддерживаемые роутеры

| Архитектура (`opkg print-architecture`) | Файл в релизе |
| --- | --- |
| `aarch64` | `xkeen-ui-arm64-v8a` |
| `mipsel` | `xkeen-ui-mips32le` |
| `mips` | `xkeen-ui-mips32` |
