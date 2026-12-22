# Kanban board

A personal kanban board that runs in the browser. It works offline, needs no
account, and makes no network requests.

## Use it

Run `npm run build` once, then open `dist/index.html` with a double-click.
There is no server to start. Build again after changing the code.

The board is saved in the storage of the browser you open it with. Another
browser, or this folder at another path, starts with an empty board. Clearing
that browser's site data deletes the board, so use **Save backup** now and then.
**Restore backup** loads such a file and replaces the current board.

## Develop

    npm install
    npm run dev      # hot reload; keeps its own board, separate from dist
    npm test
    npm run lint
    npm run build    # type-checks and writes the single file dist/index.html

- `src/board.ts` holds the data types and every change to a board
- `src/storage.ts` loads and saves the board
- `src/theme.ts` lists the themes and `src/themes.css` holds their colours; add a theme to both
- `src/App.tsx`, `ColumnView.tsx`, `Dialogs.tsx` and `ThemeMenu.tsx` are the interface
- `vite.config.ts` inlines everything and adds the policy that blocks network access

## GitHub Pages

A push to `main` tests, builds and publishes the board through
`.github/workflows/pages.yml`, once the repository is public and Pages is set to
deploy from GitHub Actions. Only the app is published. Cards stay in each
visitor's own browser, so the web address and the local file have separate
boards. Move cards between them with **Save backup** and **Restore backup**.
