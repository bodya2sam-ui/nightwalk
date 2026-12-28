[![Nightwalk Studio · Generate, play and export](banner.svg)](https://bodya2sam-ui.github.io/nightwalk/studio.html)

# Nightwalk Studio

**[Open Studio · Создать игру](https://bodya2sam-ui.github.io/nightwalk/studio.html)** &nbsp; / &nbsp; [Play the original](https://bodya2sam-ui.github.io/nightwalk/) &nbsp; / &nbsp; [CLI](#command-line) &nbsp; / &nbsp; [API](#engine-api) &nbsp; / &nbsp; [Checks](https://github.com/bodya2sam-ui/nightwalk/actions/workflows/checks.yml)

Build a playable first-person maze in your browser. Draw corridors, place keys and guards, and see the shortest walk through all the keys. Download a **single offline HTML game**, a printable puzzle or collision data for your own project.

No account, package install or API key. Studio supports English and Russian. The first-person game uses Russian controls.

## Start with a map

[![Three example maps showing routes from start through the keys to the exit](examples.svg)](https://bodya2sam-ui.github.io/nightwalk/studio.html)

| Template | Try this | What to look for |
| --- | --- | --- |
| [Foyer](https://bodya2sam-ui.github.io/nightwalk/studio.html?example=foyer) | Turn off **Route** and export an SVG puzzle. Turn it back on and export the solution. | A classroom exercise with one key and no guards. |
| [Night Shift](https://bodya2sam-ui.github.io/nightwalk/studio.html?example=shift) | Move a key and compare the minimum steps. | A first-person level with branching paths and a guard. |
| [Vault](https://bodya2sam-ui.github.io/nightwalk/studio.html?example=vault) | Remove a wall with right-click or the Floor brush. Try both modes. | A shortcut may also open a sightline for a guard. |

The example links open separate drafts. In Studio, select **Playtest** to preview in a new tab. Give the game a title, optionally credit the creator and select **Get HTML game**. Open the downloaded `index.html` offline or upload it as an HTML project on [itch.io](https://itch.io/docs/creators/html5). If the browser blocks the preview tab, use the download.

**По-русски.** Выбери шаблон в [студии](https://bodya2sam-ui.github.io/nightwalk/studio.html), измени карту кистью и нажми «Пройти». Чтобы сделать собственную игру, укажи название и нажми «Скачать игру». Для обмена только планом уровня нажми «Поделиться картой». В ссылке нет имени автора. Сохрани TXT, чтобы потом продолжить редактирование на другом устройстве.

## Pick the right export

| Format | What it contains |
| --- | --- |
| HTML | An offline first-person game with a single map, title, optional creator credit, runtime license and optional music. |
| TXT | Editable character grid. Use it in Studio, the classic editor or the CLI. |
| CSV | Row-major collision grid without a header. A wall is 1, every other tile is 0. |
| JSON | Map rows, start, exit, spawns, key order, reachability, dead ends, route and step count. Tile IDs are zero-based `y * width + x`. |
| TMJ | Open directly in [Tiled](https://www.mapeditor.org/). Each tile is 32 px. The Collisions object layer has wall rectangles. Spawns uses Player, Guard, Key and Exit points at cell centers. No external tileset. |
| SVG | Printable vector map. The Studio route switch controls whether the answer is visible. |

The **Share map** URL includes the grid in its fragment and opens the hosted game. It needs an internet connection to load the game. Anyone with the link can read the grid. Only the standalone HTML embeds everything. Drafts and record times are stored in your browser.

## Command line

With Node.js 20+ in the repository root, run these examples without installing packages.

```sh
# Rebuild the Night Shift template in a new directory
node cli.js --seed 23:47 --keys 3 --guards 1 --out shift

# Reuse the text map and make a music-free variant
node cli.js --input shift/level.txt --title "My maze" --silent --out quiet

# Put the entire editor and game template in a single file for an offline workshop
node offline.js Nightwalk-Studio.html
```

Each CLI build writes `index.html`, `level.txt`, `walls.csv`, `level.tmj`, `analysis.json`, `map.svg` and `solution.svg`. Use a new output folder or explicitly pass `--force` to replace matching files. Run `node cli.js --help` for options. Generation uses odd dimensions from 9 to 49, 1–10 keys, 0–8 guards and 0–100% extra passages. Identical seeds and settings reproduce the same grid.

## Reuse the algorithms

```js
const maze = require('./maze.js');
const map = maze.generate({ seed: 'FOYER', width: 11, height: 9, keys: 1, guards: 0 });
const report = maze.analyze(map);
console.log(report.steps, report.exact); // 28 true
console.log(maze.csv(map));
```

The generator carves passages with a seeded depth-first search and distributes keys using grid distance. The solver computes breadth-first distance fields between the start, keys and exit. A subset search chooses the best order for up to 10 keys. Larger imports get a bounded tree walk with `exact: false`. Distances assume four-direction movement. The solver ignores moving guards and treats a locked exit as walkable, just like the game.

## Original game · После закрытия

The three-floor campaign is available [here](https://bodya2sam-ui.github.io/nightwalk/). Use the music-note control to adjust **After Hours**, a 32-second original instrumental loop created with OpenAI Sound. Use the speaker control to mute everything. Music starts on interaction and ducks during a chase.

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

## Встроенный редактор кампании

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

Download the repository as ZIP, extract it and open `index.html`. For Studio preview and HTML export, use the offline bundle above or serve the source directory over HTTP:

```sh
git clone https://github.com/bodya2sam-ui/nightwalk.git
cd nightwalk
python -m http.server 8080 --bind 127.0.0.1
```

Open [Studio](http://localhost:8080/studio.html) or [the game](http://localhost:8080). The game uses classic scripts so the offline version works without a module loader. Import or export TXT when playing offline.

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
| [maze.js](maze.js) | Generator, optimal routing, SVG, Tiled and collision export |
| [studio.js](studio.js) | Bilingual map studio and playtesting |
| [pack.js](pack.js) | Standalone game packaging |
| [cli.js](cli.js) | Batch-friendly command line entry point |
| [offline.js](offline.js) | Fully embedded standalone Studio builder |
| [engine.js](engine.js) | Map parser, pathfinding, collision, pursuit and simulation |
| [renderer.js](renderer.js) | Procedural textures, raycasting, floor projection and depth-clipped sprites |
| [editor.js](editor.js) | Workshop, undo, import, export and URL sharing |
| [game.js](game.js) | State transitions, controls, audio effects, HUD and records |
| [test.js](test.js) | Deterministic gameplay and compatibility tests |

To report a bug, include your browser, device, mode, reproduction steps and a minimal TXT map if relevant. For a change to the simulation, add a regression test. For a UI change, check both portrait and landscape layouts and include a screenshot in your pull request.

Released under [Apache-2.0](LICENSE).
