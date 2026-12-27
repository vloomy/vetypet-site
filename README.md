# vetypet-site

Bienvenidos a VetyPET app

## Verificación de márgenes del landing

```bash
npm install                          # usa el Chromium ya cacheado (~/.cache/ms-playwright o ~/Library/Caches/ms-playwright)
node tools/check-margins.mjs                       # index.html local, anchos 390 y 500
node tools/check-margins.mjs https://vetypet.vloomy.com/ --widths=390,500,768   # producción
```

