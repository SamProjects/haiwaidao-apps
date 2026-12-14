# Haiwaidao Apps Website

Multilingual (64+ global languages, RTL-ready) static website for **Haiwaidao Apps** by **SamGor**, designed for **GitHub Pages** (`https://github.com/SamProjects/haiwaidao-apps.git`).

## Directory Structure

```text
website/
├── index.html                  # Home page: Hero, category tabs, search, app cards
├── app.html                    # Dynamic app detail page (?id=<slug>&lang=<lang>)
├── privacy.html                # Dynamic privacy policy page (?app=<slug>&lang=<lang>)
├── 404.html                    # Custom 404 page
├── .nojekyll                   # Ensures GitHub Pages serves all files as-is
├── assets/
│   ├── css/style.css           # Responsive theme (Light/Dark + RTL support)
│   ├── js/                     # Zero-dependency ES modules
│   └── images/apps/<slug>/     # Per-app icon.png, feature-graphic.png & screenshots/
├── data/
│   ├── site.json               # Global config & 64-language registry
│   ├── i18n/<lang>.json        # 64 LLM-translated locale files (no external API)
│   └── apps/
│       ├── index.json          # Master list of all app slugs
│       └── <slug>.json         # Per-app structural metadata, permissions & SDKs
└── scripts/
    └── new-app.ps1             # One-command scaffolder for future apps
```

## Deploy to GitHub Pages

1. Push the contents of `website/` to your repository `https://github.com/SamProjects/haiwaidao-apps.git`:
   ```powershell
   cd website
   git init
   git add .
   git commit -m "Initial Haiwaidao Apps multilingual website"
   git branch -M main
   git remote add origin https://github.com/SamProjects/haiwaidao-apps.git
   git push -u origin main
   ```
2. In GitHub repository **Settings → Pages**:
   - **Source**: Deploy from a branch
   - **Branch**: `main` / `/ (root)`
   - Click **Save**.
3. Your site will be live at `https://samprojects.github.io/haiwaidao-apps/`.

## Google Play Console Privacy Policy URLs

Each app automatically gets a permanent, multilingual privacy policy URL:

- **Media Transcoder (FFmpeg)**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=ffmpegconver`
- **NetDoctor**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=netdoctor`
- **PDF Compressor**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=pdfcompressor`
- **Photo Compressor**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=photocompressor`
- **Video Compressor**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=videocompressor`
- **Video to MP3**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=video2mp3`
- **Screen Translator**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=screentranslator`
- **ReadAlong Video**: `https://samprojects.github.io/haiwaidao-apps/privacy.html?app=readalongvideo`

## Adding a Future App

Run the PowerShell scaffolder:
```powershell
.\scripts\new-app.ps1 -Slug "myapp" -PackageId "com.haiwaidao.myapp" -Category "productivity"
```
Then drop `icon.png` (and optional `screenshots/01.png`, etc.) into `assets/images/apps/myapp/`, edit `data/apps/myapp.json`, and push!
