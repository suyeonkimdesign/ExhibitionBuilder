# Curate Your Show

A game where you curate your own gallery show by searching MoMA's collection in real time and hanging works in a pixel-art 3D space.
MoMA × Anthropic "Create Connections" prototype — Giseok Ryan Jang

## Structure
```
index.html        App (3D space, D2 UI)
api/moma.js       MoMA Collection API proxy (token hidden on the server)
api/img.js        MoMA image proxy (so images can be used in the 3D space)
api/claude.js     (optional) Claude suggestions, curatorial notes, object generation
api/_moma.js      Shared helpers
```

## Deploy (Vercel)
1. Upload this folder to a new GitHub repository (on github.com, New repository → Add file → Upload files, then drag everything in).
2. On vercel.com, sign up with GitHub → **Add New → Project** → choose the repository → leave everything at the defaults and click **Deploy**.
3. In the project, go to **Settings → Environment Variables** and add:
   - `MOMA_TOKEN` = MoMA API token (required)
   - `ANTHROPIC_API_KEY` = Anthropic API key (optional — leave it out and AI suggestions turn off; MoMA search and the space still work)
4. Go to **Deployments → ⋯ → Redeploy** so the variables take effect.

## Notes
- Never put the API token or key in the code; only in Vercel environment variables.
- If you add `ANTHROPIC_API_KEY`, anyone with the site's address can use the AI features on that key. Before sharing it publicly, set up Vercel's Deployment Protection, or check your spending limit in the Anthropic console.
- Images and data © The Museum of Modern Art. Follow MoMA's API terms of use.
- The app's work (room, placed works) is saved in each viewer's browser.
