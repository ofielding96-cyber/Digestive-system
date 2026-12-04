# Deployment

The app is a static site: `index.html`, `css/`, `dist/app.js`. Every path is relative, so it works from any sub-folder (for example `https://<user>.github.io/<repo>/`). It needs no server-side code, accounts or API keys.

## GitHub Pages

1. Push the repository to GitHub, including the `dist/` folder (it is committed on purpose).
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set Source to **Deploy from a branch**, choose branch `main` and folder `/ (root)`, then save.
4. After about a minute, the site is live at `https://<user>.github.io/<repo>/`.

If you change the source, rebuild before pushing:

```bash
npm install
npm run build
```

Then commit `dist/app.js`.

## Other hosting

- **Any static host or school web server:** copy `index.html`, `css/` and `dist/` (`dist/app.js.map` is optional).
- **Offline on one computer:** copy the folder, then run `npm run serve` and open http://localhost:8080. Opening `index.html` directly also works in most browsers.
- **VLE / iframe:** embed the published URL. Add `allow="fullscreen"` if you want the fullscreen button to work.

## Useful URL options

- `?quality=low` forces low graphics on slow machines. The choice is remembered.
- `?quality=high` forces high graphics.

## Updating content

Edit the files in `src/content/` (hotspots, questions, tracker values, expeditions), then run:

```bash
npm run build
npm test
```
