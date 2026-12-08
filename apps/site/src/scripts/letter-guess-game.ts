import { alphabet, headlines, maximumMisses } from '../content/stop-the-press';
import { hangmanThemes } from '../content/hangman';
import { trackGameRound } from './game-metrics.ts';

const game = document.querySelector<HTMLElement>('[data-press-game]');

if (game) {
  const classic = game.dataset.pressGame === 'hangman';
  const themePicker = game.querySelector<HTMLSelectElement>('[data-hangman-theme]');
  const clue = game.querySelector<HTMLElement>('[data-headline]')!;
  const slots = game.querySelector<HTMLElement>('[data-slots]')!;
  const missesLabel = game.querySelector<HTMLElement>('[data-misses]')!;
  const feedback = game.querySelector<HTMLElement>('[data-feedback]')!;
  const next = game.querySelector<HTMLButtonElement>('[data-next]')!;
  const keys = Array.from(game.querySelectorAll<HTMLButtonElement>('[data-letter]'));
  const segments = game.querySelectorAll('[data-meter-segment]');
  const figureParts = game.querySelectorAll<HTMLElement>('[data-figure-part]');
  const sadFace = game.querySelector<HTMLElement>('[data-sad-face]');
  const guesses = new Set<string>();
  let headlineIndex = 0;
  let theme = hangmanThemes[0] as (typeof hangmanThemes)[number];
  let misses = 0;
  let finished = false;
  const metrics = trackGameRound(() => ({
    game: classic ? 'hangman' : 'stop-the-press',
    puzzle: `round-${headlineIndex + 1}`,
    theme: classic ? theme.name.toLowerCase().replaceAll(' ', '-') : undefined,
  }));

  function currentPuzzle() {
    return classic ? [theme.name, theme.words[headlineIndex]] : headlines[headlineIndex];
  }

  function showWord(answer: string) {
    const words = answer.split(' ').map((word) =>
      Array.from(word, (letter) => finished || !alphabet.includes(letter) || guesses.has(letter) ? letter : '_'),
    );
    slots.replaceChildren(...words.map((letters) => {
      const group = document.createElement('span');
      group.className = 'word-slots';
      group.setAttribute('aria-hidden', 'true');
      letters.forEach((letter) => {
        const cell = document.createElement('span');
        cell.textContent = letter;
        group.append(cell);
      });
      return group;
    }));
    const spokenWords = words.map((letters) => letters.map((letter) => letter === '_' ? 'blank' : letter).join(', '));
    slots.setAttribute('aria-label', spokenWords.join('. Next word: '));
  }

  function showMeter() {
    missesLabel.textContent = `${misses} of ${maximumMisses} misses`;
    segments.forEach((segment, index) => segment.classList.toggle('filled', index < misses));
    figureParts.forEach((part, index) => { part.hidden = index >= misses; });
    if (sadFace) sadFace.hidden = misses < maximumMisses;
  }

  function reset() {
    metrics.reset();
    guesses.clear();
    misses = 0;
    finished = false;
    next.hidden = true;
    const [headline, answer] = currentPuzzle();
    if (!classic) clue.textContent = headline;
    keys.forEach((key) => {
      key.removeAttribute('aria-disabled');
      key.removeAttribute('aria-label');
      delete key.dataset.result;
    });
    showWord(answer);
    showMeter();
    const letterCount = Array.from(answer).filter((character) => alphabet.includes(character)).length;
    feedback.textContent = `${headline}. ${letterCount} letters. Choose a letter to begin.`;
  }

  function guess(letter: string) {
    if (finished || guesses.has(letter)) return;
    metrics.start();

    const [, answer] = currentPuzzle();
    const hit = answer.includes(letter);
    guesses.add(letter);
    if (!hit) misses++;

    const key = keys[alphabet.indexOf(letter)];
    key.dataset.result = hit ? 'hit' : 'miss';
    key.setAttribute('aria-disabled', 'true');
    key.setAttribute('aria-label', `${letter}, ${hit ? 'correct' : 'miss'}`);

    const won = Array.from(answer).every((character) => !alphabet.includes(character) || guesses.has(character));
    finished = won || misses === maximumMisses;
    if (finished) metrics.finish(won ? 'solve' : 'loss');
    next.hidden = !finished;
    if (finished) keys.forEach((button) => button.setAttribute('aria-disabled', 'true'));
    showWord(answer);
    showMeter();

    if (won) feedback.textContent = `${classic ? 'You guessed it!' : 'Headline complete!'} The word was ${answer}.`;
    else if (finished) feedback.textContent = `${classic ? 'No guesses left.' : 'The presses have stopped.'} The word was ${answer}.`;
    else if (hit) feedback.textContent = `${letter} is in the word.`;
    else feedback.textContent = `${letter} is a miss. ${maximumMisses - misses} guesses left.`;
  }

  keys.forEach((key, index) => key.addEventListener('click', () => guess(alphabet[index])));
  game.querySelector('[data-restart]')?.addEventListener('click', () => {
    metrics.action('restart');
    reset();
  });
  themePicker?.addEventListener('change', () => {
    theme = hangmanThemes[themePicker.selectedIndex];
    headlineIndex = 0;
    reset();
  });
  next.addEventListener('click', () => {
    metrics.action('next');
    headlineIndex = (headlineIndex + 1) % (classic ? theme.words.length : headlines.length);
    reset();
    clue.focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (/^[a-z]$/i.test(event.key)) guess(event.key.toUpperCase());
  });
}
