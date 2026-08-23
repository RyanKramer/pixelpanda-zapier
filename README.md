# PixelPanda for Zapier

Source for the public [PixelPanda](https://pixelpanda.ai) Zapier integration (`App231492`).

**Actions:** Upscale, Remove Background, Make Transparent, Enhance, Unblur, Remove Text, Edit With AI, Replace Background, Apply Art Style, Colorize, Convert Format, Image → Prompt, Create Product, Generate Product Scenes, Generate Product Photo With Model, Virtual Try-On, Generate Avatar, Generate UGC Video.
**Searches:** Find Product, Find Avatar, Find Generation Job, Find Video Job, Find Avatar Job.
**Trigger:** Generation Job Completed.

All calls go to `https://pixelpanda.ai/api/v2` with `Authorization: Bearer pk_live_…`.

```bash
npm install
npx zapier-platform-cli validate
API_KEY=pk_live_... npm test        # live tests, spends a few credits
npx zapier-platform-cli push        # uploads package.json version
npx zapier-platform-cli promote 1.1.0
```

Compatibility: `upscale_image` keeps the 1.0.0 input key `file` so existing Zaps keep running.
