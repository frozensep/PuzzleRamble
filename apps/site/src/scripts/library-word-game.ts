import type { NewGame } from '../content/game-library.ts';
import { dailyStreak, readProgress, writeProgress } from '../lib/daily-progress.ts';
import { formatDailyDateLabel, newYorkDate } from '../lib/daily-date.ts';
import { adjacent, anagramAnswers, answers, dailyIndex, grids, hangmanAnswers, ladders, oneLetterApart, scoreGuess, signature, validGridPath } from '../lib/word-game-rules.ts';

const maxLadderSteps = 20;
const gridGoal = 8;
const clueSymbols = { exact: '◆', elsewhere: '◐', absent: '×' };
const clueLabels = { exact: 'right spot', elsewhere: 'elsewhere', absent: 'absent' };

async function setup(root: HTMLElement) {
  const game = root.dataset.libraryGame as NewGame;
  const prompt = root.querySelector<HTMLElement>('[data-prompt]')!;
  const details = root.querySelector<HTMLElement>('[data-round-details]')!;
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const streak = root.querySelector<HTMLElement>('[data-streak]')!;
  const history = root.querySelector<HTMLOListElement>('[data-history]')!;
  const form = root.querySelector<HTMLFormElement>('[data-answer-form]');
  const input = root.querySelector<HTMLInputElement>('#game-answer');
  const board = root.querySelector<HTMLElement>('[data-tiles]')!;
  const gridActions = root.querySelector<HTMLElement>('[data-grid-actions]')!;
  const submitPath = root.querySelector<HTMLButtonElement>('[data-submit-path]')!;
  const clearPath = root.querySelector<HTMLButtonElement>('[data-clear-path]')!;
  const undo = root.querySelector<HTMLButtonElement>('[data-undo]');
  const newRound = root.querySelector<HTMLButtonElement>('[data-new-round]')!;
  const retry = root.querySelector<HTMLButtonElement>('[data-retry]')!;
  const keys = [...root.querySelectorAll<HTMLButtonElement>('[data-letter]')];
  const modes = [...root.querySelectorAll<HTMLButtonElement>('[data-mode]')];
  const removeLetter = root.querySelector<HTMLButtonElement>('[data-delete]');
  const day = newYorkDate(new Date());
  const pool = {
    hangman: hangmanAnswers,
    'word-ladder': ladders,
    anagram: anagramAnswers,
    'letter-grid': grids,
    'daily-guess': answers,
  }[game];
  const daily = dailyIndex(day, pool.length);
  const storageKey = `word-puzzle-games:round:v1:${game}`;
  let index = daily;
  let practice = false;
  let actions: string[] = [];
  let path: number[] = [];
  let gesture: { id: number; moved: boolean } | null = null;
  let tiles: HTMLButtonElement[] = [];

  for (const control of [...keys, ...modes, ...root.querySelectorAll<HTMLInputElement | HTMLButtonElement>('[data-answer-form] input, [data-answer-form] button, [data-delete]')]) control.disabled = true;

  let dictionary = new Set<string>();
  if (game !== 'hangman') {
    try {
      const response = await fetch('/enable-3-5.txt');
      if (!response.ok) throw new Error('Dictionary unavailable');
      dictionary = new Set((await response.text()).trim().split(/\r?\n/));
      if (!dictionary.has('APPLE')) throw new Error('Dictionary incomplete');
    } catch {
      status.textContent = 'The word list could not be loaded.';
      retry.hidden = false;
      retry.addEventListener('click', () => location.reload());
      return;
    }
  }

  function puzzle() {
    if (game === 'word-ladder') {
      const ladder = ladders[index];
      return { start: ladder[0], answer: ladder[ladder.length - 1], letters: '' };
    }
    if (game === 'letter-grid') return { start: '', answer: '', letters: grids[index] };
    const answer = (game === 'hangman' ? hangmanAnswers : game === 'anagram' ? anagramAnswers : answers)[index];
    const sorted = signature(answer);
    return { start: sorted === answer ? [...sorted].reverse().join('') : sorted, answer, letters: '' };
  }

  function gridWord(value: string, letters = puzzle().letters) {
    return [...value].map((tile) => letters[Number.parseInt(tile, 16)]).join('');
  }

  function outcome(): 'playing' | 'won' | 'lost' {
    const { answer } = puzzle();
    switch (game) {
      case 'hangman':
        if ([...answer].every((letter) => actions.includes(letter))) return 'won';
        return actions.filter((letter) => !answer.includes(letter)).length >= 6 ? 'lost' : 'playing';
      case 'daily-guess':
        if (actions.includes(answer)) return 'won';
        return actions.length >= 6 ? 'lost' : 'playing';
      case 'word-ladder':
        if (actions.at(-1) === answer) return 'won';
        return actions.length >= maxLadderSteps ? 'lost' : 'playing';
      case 'anagram': return actions.length ? 'won' : 'playing';
      case 'letter-grid': return actions.length >= gridGoal ? 'won' : 'playing';
    }
  }

  // ASVS 2.2.1: Replay stored input through the same allowlists as live input.
  function invalid(value: string): string | undefined {
    const { start, answer, letters } = puzzle();
    if (outcome() !== 'playing') return 'This round is complete.';
    if (game === 'hangman') {
      if (!/^[A-Z]$/.test(value)) return 'Choose one letter.';
      if (actions.includes(value)) return 'You already tried that letter.';
    } else if (game === 'letter-grid') {
      if (!/^[0-9a-f]{3,5}$/.test(value) || !validGridPath([...value].map((tile) => Number.parseInt(tile, 16)))) return 'Choose three to five touching tiles.';
      const word = gridWord(value, letters);
      if (!dictionary.has(word)) return `${word} is not in the word list.`;
      if (actions.some((item) => gridWord(item, letters) === word)) return `You already found ${word}.`;
    } else {
      const length = game === 'word-ladder' ? 4 : 5;
      if (value.length !== length || !dictionary.has(value)) return `Enter a ${length}-letter word from the word list.`;
      if (game === 'word-ladder' && !oneLetterApart(actions.at(-1) ?? start, value)) return 'Change exactly one letter.';
      if (game === 'anagram' && (value === start || signature(value) !== signature(answer))) return 'Use each shown letter once in a different order.';
      if (actions.includes(value) || (game === 'word-ladder' && value === start)) return 'You already used that word.';
    }
  }

  function save() {
    if (!practice) writeProgress(storageKey, { day, actions });
  }

  function restore() {
    actions = [];
    const stored = readProgress(storageKey);
    if (!stored || typeof stored !== 'object' || !('day' in stored) || stored.day !== day ||
        !('actions' in stored) || !Array.isArray(stored.actions)) return;
    for (const value of stored.actions.slice(0, 26)) {
      if (typeof value !== 'string' || value.length > 5 || invalid(value)) break;
      actions.push(value);
    }
  }

  function updatePath() {
    tiles.forEach((button, tile) => button.setAttribute('aria-pressed', String(path.includes(tile))));
    const word = path.map((tile) => puzzle().letters[tile]).join('');
    prompt.textContent = word || 'Select letters';
    submitPath.disabled = path.length < 3 || outcome() !== 'playing';
    clearPath.disabled = !path.length;
  }

  function render(message?: string) {
    const { start, answer, letters } = puzzle();
    const result = outcome();
    const solved = !practice && result === 'won' ? day : undefined;
    const count = dailyStreak(game, day, solved);
    streak.textContent = practice ? 'Practice rounds do not change your daily streak.' :
      `${formatDailyDateLabel(day)} · ${count}-day streak`;
    modes.forEach((button) => {
      button.disabled = false;
      button.setAttribute('aria-pressed', String((button.dataset.mode === 'practice') === practice));
    });
    newRound.hidden = !practice;
    history.replaceChildren();
    history.hidden = true;
    if (game === 'hangman') {
      const misses = actions.filter((letter) => !answer.includes(letter));
      prompt.textContent = [...answer].map((letter) => actions.includes(letter) || result !== 'playing' ? letter : '_').join(' ');
      details.textContent = `${misses.length} of 6 misses${misses.length ? ` · ${misses.join(' ')}` : ''}`;
    } else if (game === 'anagram') {
      prompt.textContent = [...start].join(' ');
      details.textContent = 'Reorder these five letters.';
    } else if (game === 'word-ladder') {
      prompt.textContent = `${actions.at(-1) ?? start} → ${answer}`;
      details.textContent = `${actions.length} of ${maxLadderSteps} steps · Start ${start}`;
    } else if (game === 'daily-guess') {
      prompt.textContent = 'Five-letter mystery';
      details.textContent = `${actions.length} of 6 guesses used`;
    } else {
      details.textContent = `${actions.length} of ${gridGoal} words found`;
      board.hidden = false;
      gridActions.hidden = false;
      if (tiles.map((button) => button.textContent).join('') !== letters) {
        tiles = [...letters].map((letter, tile) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.tile = String(tile);
          button.textContent = letter;
          button.setAttribute('aria-label', `${letter}, row ${Math.floor(tile / 4) + 1}, column ${tile % 4 + 1}`);
          return button;
        });
        board.replaceChildren(...tiles);
      }
      for (const button of tiles) button.disabled = result !== 'playing';
      updatePath();
    }
    if (game !== 'hangman' && game !== 'anagram' && actions.length) {
      history.hidden = false;
      for (const action of actions) {
        const item = document.createElement('li');
        if (game === 'daily-guess') {
          const clues = document.createElement('span');
          clues.className = 'guess-clues';
          scoreGuess(answer, action).forEach((clue, i) => {
            const token = document.createElement('span');
            token.className = `guess-clue clue-${clue}`;
            token.textContent = `${action[i]} ${clueSymbols[clue]}`;
            token.setAttribute('aria-label', `${action[i]}, ${clueLabels[clue]}`);
            clues.append(token);
          });
          item.append(clues);
        } else {
          item.textContent = game === 'letter-grid' ? gridWord(action) : action;
        }
        history.append(item);
      }
    }
    for (const key of keys) key.disabled = result !== 'playing' || (game === 'hangman' && actions.includes(key.dataset.letter!));
    if (removeLetter) removeLetter.disabled = result !== 'playing';
    if (input) input.disabled = result !== 'playing';
    const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = result !== 'playing';
    if (undo) undo.disabled = !actions.length || result === 'won';
    status.textContent = result === 'won' ? (game === 'anagram' ? `Solved: ${actions[0]}.` : 'Puzzle complete!') :
      result === 'lost' ? (game === 'word-ladder' ? 'Out of steps. Undo a step to keep going.' : `The word was ${answer}.`) :
      message ?? (game === 'hangman' ? 'Choose a letter to guess.' : game === 'letter-grid' ? 'Build a word from touching tiles.' : 'Enter a word to play.');
  }

  function accept(value: string) {
    const error = invalid(value);
    if (error) {
      status.textContent = error;
      return false;
    }
    actions.push(value);
    save();
    if (input) input.value = '';
    render(game === 'letter-grid' ? `Found ${gridWord(value)}.` : undefined);
    return true;
  }

  function choosePractice() {
    const options = pool.flatMap((_, candidate) => candidate === daily || candidate === index ? [] : [candidate]);
    index = options[Math.floor(Math.random() * options.length)];
    actions = [];
  }

  for (const mode of modes) mode.addEventListener('click', () => {
    const next = mode.dataset.mode === 'practice';
    if (next === practice) return;
    practice = next;
    path = [];
    if (input) input.value = '';
    if (practice) choosePractice();
    else { index = daily; restore(); }
    render();
  });
  newRound.addEventListener('click', () => {
    choosePractice();
    path = [];
    if (input) input.value = '';
    render();
  });
  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    accept(input!.value.trim().toUpperCase());
  });
  undo?.addEventListener('click', () => {
    actions.pop();
    save();
    render();
  });
  for (const key of keys) key.addEventListener('click', () => {
    const letter = key.dataset.letter!;
    if (game === 'hangman') accept(letter);
    else if (input!.value.length < 5) input!.value += letter;
  });
  removeLetter?.addEventListener('click', () => { input!.value = input!.value.slice(0, -1); });
  if (game === 'hangman') root.addEventListener('keydown', (event) => {
    if (!event.altKey && !event.ctrlKey && !event.metaKey && /^[a-z]$/i.test(event.key) && !event.repeat) accept(event.key.toUpperCase());
  });

  function tileAt(element: Element | null) {
    const button = element?.closest<HTMLButtonElement>('[data-tile]');
    return button && board.contains(button) && !button.disabled ? Number(button.dataset.tile) : undefined;
  }

  function visit(tile: number) {
    if (path.at(-2) === tile) path.pop();
    else if (!path.includes(tile) && path.length < 5 && (!path.length || adjacent(path.at(-1)!, tile))) path.push(tile);
    updatePath();
  }
  board.addEventListener('click', (event) => {
    if (event.detail !== 0) return; // Pointer clicks are handled on pointerup.
    const tile = tileAt(event.target as Element);
    if (tile !== undefined) visit(tile);
  });
  board.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const tile = tileAt(event.target as Element);
    if (tile === undefined) return;
    gesture = { id: event.pointerId, moved: false };
    // Pointer capture keeps a touch drag active outside the starting tile.
    board.setPointerCapture(event.pointerId);
    board.dataset.startTile = String(tile);
  });
  board.addEventListener('pointermove', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const tile = tileAt(document.elementFromPoint(event.clientX, event.clientY));
    const start = Number(board.dataset.startTile);
    if (tile === undefined || (!gesture.moved && tile === start)) return;
    if (!gesture.moved) {
      gesture.moved = true;
      path = [start];
    }
    visit(tile);
  });
  board.addEventListener('pointerup', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const start = Number(board.dataset.startTile);
    if (!gesture.moved && tileAt(document.elementFromPoint(event.clientX, event.clientY)) === start) visit(start);
    gesture = null;
  });
  board.addEventListener('pointercancel', () => { gesture = null; path = []; updatePath(); });
  submitPath.addEventListener('click', () => {
    const value = path.map((tile) => tile.toString(16)).join('');
    if (accept(value)) { path = []; updatePath(); }
  });
  clearPath.addEventListener('click', () => { path = []; updatePath(); });
  restore();
  render();
}

const root = document.querySelector<HTMLElement>('[data-library-game]');
if (root) void setup(root);
