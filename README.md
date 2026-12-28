[![Nightwalk · After Closing — browser game and level editor](banner.svg)](https://bodya2sam-ui.github.io/nightwalk/)

# Nightwalk · После закрытия

**[▶ Играть в браузере](https://bodya2sam-ui.github.io/nightwalk/)** · [Создать карту](#мастерская) · [Engine API](#engine-api) · [Tests](https://github.com/bodya2sam-ui/nightwalk/actions/workflows/checks.yml)

Торговый центр закрыт. За металлическими шторами витрин гаснет свет, а за углом слышны шаги. Собери все золотые ключи и дойди до зелёной двери.

Nightwalk is a first-person browser maze with three playable floors, a built-in map editor and a small, reusable JavaScript raycaster. All art and sound effects are generated locally. No downloads, build tools, accounts or external game assets required to play online.

## Три этажа

| Этаж | Ключи | Стражи | Подсказка |
| --- | ---: | ---: | --- |
| 01 · Галерея | 3 | 1 | Первый ключ виден прямо со старта. |
| 02 · Служебный этаж | 4 | 1 | Используй боковые проходы, чтобы пропасть из поля зрения. |
| 03 · Паркинг | 5 | 2 | Береги выносливость для длинных коридоров. |

Выбирай этаж стрелками в меню. В режиме **С погоней** стражи начинают двигаться после первого ключа или через 15 секунд. Они видят вдоль коридора и слышат бег поблизости. Если тебя догнали, ты возвращаешься на старт с собранными ключами и штрафом в 5 секунд. В режиме **Без погони** можно спокойно изучить план этажа. Рекорды хранятся отдельно для каждого этажа и режима в этом браузере.

| Действие | Компьютер | Телефон | Геймпад Xbox |
| --- | --- | --- | --- |
| Движение | WASD | Левый джойстик | Левый стик |
| Поворот | ← → или тяни мышью | Проведи по экрану | Правый стик |
| Бег | Shift | Удерживай «Бег» | A |
| Карта | M | Значок карты | Y |
| Пауза | Esc | ❚❚ | Menu |

F переключает полноэкранный режим, если браузер его поддерживает. N управляет звуком. На карте белая стрелка обозначает игрока, жёлтый квадрат — ключ, зелёный — выход. Красные точки появляются во время погони.

## Мастерская

1. Выбери этаж и открой **Редактор**. Можно изменить текущую карту или начать с пустой комнаты.
2. Проведи кистью по сетке. Перенеси старт и выход, добавь ключи, расставь стражей. «Отменить» возвращает предыдущий мазок.
3. Нажми **Играть**. Для возврата выбери «В редактор» на экране паузы.
4. Нажми **Ссылка на карту** и передай ссылку другу. Карта кодируется прямо после `#map=` в адресе. Никакая база данных для этого не нужна.
5. Для резервной копии выбери **Скачать TXT**. Валидный черновик каждого этажа сохраняется локально. «Сбросить» возвращает исходный этаж.

Мини-карта для проверки импорта через **Текст карты** → **Применить текст**:

```text
#########
#S..#..X#
#.#...#.#
#K#..H#K#
#########
```

Размер от 5×5 до 64×64. Края закрыты стенами. Старые карты без стражей тоже работают.

| Tile | Meaning | Rule |
| --- | --- | --- |
| `#` / `.` | Wall / floor | Solid outer border |
| `S` / `X` | Start / exit | Exactly one each |
| `K` | Key | At least one |
| `H` | Guard | Zero to eight |

The validator checks connectivity from spawn using four-way movement. It does not try to estimate how difficult a chase will be.

## Run locally

Download the repository as ZIP, extract it and open `index.html`. To test link sharing, serve the directory over HTTP:

```sh
git clone https://github.com/bodya2sam-ui/nightwalk.git
cd nightwalk
python -m http.server 8080 --bind 127.0.0.1
```

Open [localhost:8080](http://localhost:8080). The game uses classic scripts so the offline version works without a module loader. Import or export TXT when playing offline.

## Engine API

`engine.js` is independent of the DOM and usable from a classic script or CommonJS.

```js
const N = require('./engine.js');
const world = N.parse(N.levels[0].map.join('\n'));
const input = { forward: 1, side: 0, turn: 0, run: false };
const event = N.step(world, input, 1 / 60, 0);
const hit = N.ray(world, Math.cos(world.a), Math.sin(world.a));
console.log(world.x, world.y, event, hit.t);
```

- `parse(text)` validates a map and creates mutable game state. Coordinates are measured in tiles, angles in radians.
- `step(state, input, seconds, guardSpeed)` advances movement, energy and guards. Pass zero for exploration. The return value is `key`, `locked`, `caught`, `win` or `undefined`. Subdivide frame deltas above 50 ms.
- `move(state, forward, side, turn, seconds)` performs movement and interaction only. Input axes range from −1 to 1.
- `ray(state, dx, dy)` walks the grid until it hits a wall. Use a finite nonzero direction. The position of the hit is `origin + t * direction`.
- `path(state, from, to)` returns a shortest route as linear tile indices, excluding the origin. Use `row * state.w + column`.

## Development

Run `node --test test.js` with Node.js 20 or later. No package installation is needed.

| File | Responsibility |
| --- | --- |
| [engine.js](engine.js) | Map parser, pathfinding, collision, pursuit and simulation |
| [renderer.js](renderer.js) | Procedural textures, raycasting, floor projection and depth-clipped sprites |
| [editor.js](editor.js) | Workshop, undo, import, export and URL sharing |
| [game.js](game.js) | State transitions, controls, audio effects, HUD and records |
| [test.js](test.js) | Deterministic gameplay and compatibility tests |

To report a bug, include your browser, device, mode, reproduction steps and a minimal TXT map if relevant. For a change to the simulation, add a regression test. For a UI change, check both portrait and landscape layouts and include a screenshot in your pull request.

Released under [Apache-2.0](LICENSE).
