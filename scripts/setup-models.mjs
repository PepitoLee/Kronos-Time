import { mkdir, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const modelsDir = join(__dirname, '..', 'public', 'models');

const BASE_URL =
  'https://raw.githubusercontent.com/vladmandic/face-api/master/model';

const MODEL_FILES = [
  'tiny_face_detector_model-weights_manifest.json',
  'tiny_face_detector_model.bin',
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model.bin',
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model.bin',
];

async function downloadFile(filename) {
  const url = `${BASE_URL}/${filename}`;
  const filepath = join(modelsDir, filename);

  if (existsSync(filepath)) {
    console.log(`  ✓ ${filename} (ya existe)`);
    return;
  }

  process.stdout.write(`  ⬇ ${filename}...`);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} descargando ${filename}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(filepath, buffer);
  console.log(` ✓ (${(buffer.length / 1024).toFixed(0)} KB)`);
}

async function main() {
  console.log('\n🧠 Kronos Time — Descarga de modelos (@vladmandic/face-api)\n');

  if (!existsSync(modelsDir)) {
    await mkdir(modelsDir, { recursive: true });
  }

  for (const file of MODEL_FILES) {
    await downloadFile(file);
  }

  console.log('\n✅ Modelos listos en public/models/\n');
}

main().catch((err) => {
  console.error(`\n❌ Error: ${err.message}`);
  process.exit(1);
});
