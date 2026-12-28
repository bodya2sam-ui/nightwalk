# Nightwalk

**[▶ Играть в браузере · Play online](https://bodya2sam-ui.github.io/nightwalk/)**

A small offline JavaScript raycasting toolkit for first-person maze games.
The included Russian-language demo takes place in a shopping gallery after closing.
No build step, remote assets, tracking or dependencies.

## Play
Open index.html in a modern browser. Move with WASD, turn with arrow keys or drag.
On a touchscreen use the buttons and drag to turn. Collect all three keys and walk into the green exit.

На мини-карте белая стрелка показывает направление взгляда, янтарные точки — ключи, зелёная — выход. Для игры без подсказок нажми «Скрыть карту».

## Свой уровень
Открой «Редактор карты», вставь или измени текст и нажми «Играть».
«Скачать TXT» сохраняет карту. Нажми «Открыть TXT», выбери файл и нажми «Играть».
«Исходная карта» возвращает демоуровень в редактор.
Изменения сбрасываются при перезагрузке страницы. Чтобы заменить стартовый
уровень навсегда, измени содержимое textarea в index.html.

Use a rectangular grid (5–64 cells per side) surrounded by walls.
Use # for walls, . for floor, one S for spawn, one X for exit and at least one K for keys.
Keys and the exit must be reachable. A locked exit tile can be crossed.

```text
#########
#S..#..X#
#.#...#.#
#K#...#K#
#########
```

## Reuse
Load engine.js as a classic script before your own renderer.
Nightwalk.parse(mapText) returns mutable state or throws a validation error.
Nightwalk.move(state, forward, strafe, turn, seconds) advances up to 50 ms.
Use inputs from -1 to 1. The result is key, locked, win or undefined.
Nightwalk.ray(state, dx, dy) takes a nonzero direction and returns hit cell x/y,
wall coordinate u, vertical face flag and ray parameter t.
game.js contains the canvas renderer, HUD, editor and input handling.
This is a 2.5D grid renderer with fixed-height walls.

## Tests and contributions
With Node.js 18+ run `node test.js` from the project directory.
The test walks the bundled map, so update its route if you replace the demo.
For bugs, include a minimal map, browser version and steps to reproduce.
For engine changes, add a test. Licensed under Apache-2.0.
