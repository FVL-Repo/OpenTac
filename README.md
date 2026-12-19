# OpenTac Ecosystem Portal

Standalone series website for the **OpenTac** visuo-tactile robotics ecosystem (**Fudan University TEAI / FVL · Shanghai Key Lab of Multimodal Embodied AI · NeoteAI**), built to expand cleanly across current and upcoming releases without modifying any standalone paper website:

1. **OpenTacBench** (*OpenViTac*, `arXiv:2610.10384`, unifying OpenViTac + TouchMem-Bench into a 19-task dataset & benchmark suite + `OpenVTLA`)
   - Standalone site (untouched): https://fvl-repo.github.io/OpenViTac/
2. **OpenTacMem** (*TouchMem*, `arXiv:2612.01109`, 7D physical tactile features & continual skill memory for embodied coding agents)
   - Standalone site (untouched): https://flyingc2004.github.io/TouchMem/
3. **OpenTacOmni** *(In Preparation — Real2Sim2Real)*
   - Reserved interactive hero mode, 3-column series architecture card, cross-series pipeline slot, and open-source resource slot.

## Customizing Media & Adding OpenTacOmni

- **Cover Background Video**: Replace `COVER_REEL` at the top of `site.js` with a single `{ label, src, poster }` entry whenever you record a unified `OpenTac` hero reel.
- **Hero Sub-Paper Media**: Replace the two preview items under `MEDIA.omni` in `site.js` with `type: 'video'` `.mp4`/`.jpg` entries.
- **Series & Resource Cards**: Update `#omni-card` and the third `.res-box.is-omni` card in `index.html` with the published paper, GitHub, and standalone project page URLs.
- **BibTeX**: Add `BIB_OMNI` in `site.js` and a matching `.bib-tab` button in `index.html`.

## Deployment (GitHub Pages)

Static site (`.nojekyll` included). Push the `main` branch to your GitHub repository and enable **Settings → Pages → Deploy from a branch → `main` / `/ (root)`**.

## Local Preview

```bash
python3 -m http.server 8788 --directory /Users/jzl/Desktop/课堂/touchmen/OpenTac
```
