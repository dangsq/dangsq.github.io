# Dangs — Personal Website

Shengqi Dang’s interactive studio, project gallery and illustrated research catalogue. Built with React, TypeScript, Vite and Three.js.

## Development

```bash
npm ci
npm run dev                    # http://127.0.0.1:3000/
node --test scripts/tests/*.test.mjs
npm run build                  # refresh publications and build dist/
```

For an offline build using the saved papers, run `npx tsc -b` followed by `npx vite build`.

## Editing the site

- The studio opens at `/`. Drag to orbit, press H to hide the overlay and Escape to restore it. The book, laptop and speaker open research, open projects and toggle music.
- `src/room/sceneView.ts` sets the initial view and handles rendering. Fallback frames in `public/studio` show the same scene before the renderer is ready. [Model credits](public/models/ATTRIBUTION.md).
- `src/data/content.ts` holds the profile and project data. Project covers and addresses such as `#works/n-plus-one` live in `ProjectArtwork.tsx` and `Collection.tsx`.
- `src/data/researchGallery.json` matches publication title prefixes to permanent links such as `#papers/gazeme`. Add the authors’ preview, figures and captions here and update [figure credits](public/research/ATTRIBUTION.md). New publications remain readable before figures are added.
- The optional original soundtrack is in `public/music`. To regenerate it locally, run `python3 scripts/render_studio_music.py` with NumPy, SciPy and FFmpeg installed. The site build uses the checked-in MP3.

## Publication sync and deployment

`npm run fetch-papers` updates `src/data/publications.json` from Semantic Scholar and DBLP. Reviewed bilingual summaries in `src/data/paperSummaries.json` are maintained separately. The research directory shows the last update and each source’s status.

GitHub Actions builds the `room` source branch on push, manual dispatch, and Mondays at 03:00 UTC. It reads the previous published cache, runs tests, and publishes the build and updated cache to `main` for GitHub Pages. If both sources fail, the scheduled build leaves the deployed site intact.

## Credits

- Hand-crafted by **Shengqi Dang** ([dangsq123@163.com](mailto:dangsq123@163.com))
- Pair-programmed with **GLM-5.2** ([Zhipu AI](https://www.zhipuai.cn)) via [opencode](https://opencode.ai) — AI contributor ✨
