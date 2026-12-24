# Cyfur · Crystal Rush

A touch-friendly match-three game with ten stages, a travelling Cyfur and a temple guardian.

Swap adjacent crystals by tapping or swiping. Make a row of four for a line clear, five for a rainbow, or a T or L for a bomb. Clear 36 gems to charge Flux. Stars and progress are saved in the browser.

## Play locally

Run `python3 -m http.server 8080 --directory docs` and open http://localhost:8080/.

## Development

Use `npm ci` and `npm test`. The board rules live in docs/engine.js and the interface in docs/game.js. After editing render.js, run `npm run build` to refresh the Three.js bundle.

## Hosting

The docs directory contains the complete static game. For GitHub Pages, select the main branch and /docs folder if Pages is available for the repository.

Third-party notices are in docs/licenses.txt.
