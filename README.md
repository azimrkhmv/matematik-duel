# Matematik duel

A two-player arithmetic and geometric progression duel for one classroom touch screen. Uzbek interface.

Live: https://math-zeta-dusky.vercel.app

- Two students tap answers on their own half of the screen, each with an own question stream of equal difficulty.
- Three games: rocket, volcano, tug of war. A duel lasts at most 3:00.
- Questions are generated automatically, in 5 variants per topic that share no question.
- After the duel, a mistakes screen shows every wrong answer with the correct one.

## Run

```sh
npm install
npm run dev     # local dev server
npm test        # rule and question tests
npm run build   # static site in dist/
```

Tunable numbers (points, time, goals) are in `src/config.ts`. All interface text is in `src/text/uz.ts`.
