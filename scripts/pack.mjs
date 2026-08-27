// 打包 komari-theme-iKun.zip：komari-theme.json + preview.png + dist/
import fs from 'node:fs';
import archiver from 'archiver';

if (!fs.existsSync('dist/index.html')) {
  console.error('dist/index.html 不存在，先运行 npm run build');
  process.exit(1);
}
const html = fs.readFileSync('dist/index.html', 'utf8');
if (!html.includes('<title>Komari Monitor</title>') || !html.includes('A simple server monitor tool.')) {
  console.error('dist/index.html 缺少 Komari 必需占位符，拒绝打包');
  process.exit(1);
}
if (!fs.existsSync('preview.png')) {
  console.error('preview.png 不存在，先运行 node scripts/preview.mjs');
  process.exit(1);
}

const output = fs.createWriteStream('komari-theme-iKun.zip');
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => console.log(`komari-theme-iKun.zip written: ${archive.pointer()} bytes`));
archive.on('error', (err) => {
  throw err;
});

archive.pipe(output);
archive.file('komari-theme.json', { name: 'komari-theme.json' });
archive.file('preview.png', { name: 'preview.png' });
archive.directory('dist/', 'dist');
await archive.finalize();
