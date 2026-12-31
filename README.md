# harikriz.netlify.app

Personal portfolio of Harikrishnan N. Static, no build step.

## Files

- `index.html`, `css/site.css`, `site.js`: the portfolio page.
- `nyc-311/`: NYC 311 case study with its own README. Shares `css/site.css`.
- `404.html`, `_headers`: Netlify not-found page and security/cache headers.
- `resume_data.json` -> `generate_resume.py` -> `Harikrishnan_2026.docx` and `.pdf`. Edit the JSON, run `python generate_resume.py`. PDF uses Word if installed, otherwise headless Chrome.
- `robots.txt`, `sitemap.xml`, `google*.html`: search console.
- `preview.py` serves the folder on http://localhost:8000; `push.py` commits and pushes.

## Design

Black, white and one mint field, following the visitor's light or dark setting. Space Grotesk headings, Inter text. The security policy in `_headers` blocks inline styles and scripts, so keep both in files.

## Deploy

Push to `main`. Netlify publishes the repository root with no build command.
