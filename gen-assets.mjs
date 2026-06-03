// gen-assets.mjs - rasterize the SVG sources into the PNGs that
// @capacitor/assets expects, then you run `npx capacitor-assets generate`.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

async function render(svgPath, pngPath, size) {
    const svg = await readFile(svgPath);
    await sharp(svg, { density: 384 })
        .resize(size, size)
        .png()
        .toFile(pngPath);
    console.log('wrote', pngPath, size + 'x' + size);
}

await render('assets/icon-only.svg', 'assets/icon-only.png', 1024);
await render('assets/icon-foreground.svg', 'assets/icon-foreground.png', 1024);
await render('assets/icon-background.svg', 'assets/icon-background.png', 1024);
await render('assets/splash.svg', 'assets/splash.png', 2732);
await render('assets/splash.svg', 'assets/splash-dark.png', 2732);
console.log('done');
