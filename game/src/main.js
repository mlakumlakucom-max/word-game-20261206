// Wordloom boot and the one loop: input is read as it happens, the clock ticks in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// three screens: title (how to play), play, and game over.
//
// ?seed=N fixes the dealt loom. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, EVENT_OVER, startGame, submitPath, tick } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

game.best = readBest();

const renderer = createRenderer(
  () => {
    startGame(game);
    renderer.buildTiles(game);
    announce('Playing. 90 seconds — drag across letters to spell words.');
  },
  () => {
    startGame(game);
    renderer.buildTiles(game);
    announce('Playing again. 90 seconds.');
  },
);
renderer.buildTiles(game);

const input = createInput(renderer.grid, () => game, (path) => {
  submitPath(game, path);
  input.clearTrace();
  renderer.buildTiles(game);
  announce(game.message);
});

function announce(message) {
  renderer.status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, game);
  if (scene.best > game.best) game.best = scene.best;
  renderer.buildTiles(game);
  let painted = 0;
  function paint() {
    renderer.draw(game, []);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    while (accumulator >= STEP && game.phase === 'play') {
      const event = tick(game, STEP);
      accumulator -= STEP;
      if (event & EVENT_OVER) {
        if (game.score > game.best) {
          game.best = game.score;
          saveBest(game.best);
        }
        announce(`Time! You scored ${game.score} with ${game.words.length} words.`);
        break;
      }
    }
    if (game.phase !== 'play') accumulator = 0;
    renderer.draw(game, input.trace());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.phase === 'play') {
      game.timeLeft = Math.max(0, game.timeLeft);
    }
  });

  announce('Wordloom. Press Start weaving to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
