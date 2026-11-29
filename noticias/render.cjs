// Motor NOTICIAS — uso: node noticias/render.cjs salida_dir [--preview t1,t2,...]
// Lee salida_dir/timeline.json + audio.wav (de preparar.py) y escribe salida_dir/<slug>.mp4 (1080x1920, 30 fps).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
(async () => {
  const out = process.argv[2];
  const preview = process.argv.includes('--preview') ? process.argv[process.argv.indexOf('--preview') + 1].split(',').map(Number) : null;
  const TL = JSON.parse(fs.readFileSync(path.join(out, 'timeline.json'), 'utf8'));
  const GEO = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'pipeline', 'universo', 'geo', 'espana.json'), 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, 'noticia.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(([t, g]) => window.setup(t, g), [TL, GEO]);
  const shot = () => page.locator('#c').screenshot({ type: 'jpeg', quality: 93 });
  if (preview) {
    for (const t of preview) { await page.evaluate(t => window.draw(t), t); fs.writeFileSync(path.join(out, `preview_${t}.jpg`), await shot()); }
    await browser.close(); return;
  }
  const FPS = 30, N = Math.ceil(TL.dur * FPS), mp4 = path.join(out, TL.slug + '.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', path.join(out, 'audio.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '7M', '-bufsize', '14M',
    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < N; f++) {
    await page.evaluate(t => window.draw(t), f / FPS);
    const buf = await shot();
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`frame ${f}/${N}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  // portada: fotograma del gancho
  await page.evaluate(t => window.draw(t), TL.portada_t || 1.2);
  fs.writeFileSync(path.join(out, 'portada.jpg'), await shot());
  await browser.close();
  console.log('OK', mp4);
})();
