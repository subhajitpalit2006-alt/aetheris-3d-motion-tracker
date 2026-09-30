import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const publicWasmDir = path.join(rootDir, 'public', 'wasm');
const publicModelsDir = path.join(rootDir, 'public', 'models');

// Ensure directories exist
fs.mkdirSync(publicWasmDir, { recursive: true });
fs.mkdirSync(publicModelsDir, { recursive: true });

// 1. Copy wasm assets from node_modules if present
const nodeWasmDir = path.join(rootDir, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
if (fs.existsSync(nodeWasmDir)) {
  const files = fs.readdirSync(nodeWasmDir);
  console.log(`Copying ${files.length} MediaPipe WASM files to public/wasm...`);
  for (const file of files) {
    const src = path.join(nodeWasmDir, file);
    const dest = path.join(publicWasmDir, file);
    fs.copyFileSync(src, dest);
  }
  console.log('MediaPipe WASM files copied successfully.');
} else {
  console.log('node_modules/@mediapipe/tasks-vision/wasm not yet installed. Run npm install first.');
}

// 2. Download hand_landmarker.task if not present
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const modelDest = path.join(publicModelsDir, 'hand_landmarker.task');

if (!fs.existsSync(modelDest) || fs.statSync(modelDest).size < 100000) {
  console.log(`Downloading hand_landmarker.task model (~9MB) from ${modelUrl}...`);
  const fileStream = fs.createWriteStream(modelDest);

  https.get(modelUrl, (response) => {
    if (response.statusCode === 302 || response.statusCode === 301) {
      https.get(response.headers.location, (redirectResponse) => {
        redirectResponse.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close();
          console.log('hand_landmarker.task model downloaded successfully.');
        });
      }).on('error', (err) => {
        fs.unlink(modelDest, () => {});
        console.error('Error downloading redirected model:', err.message);
      });
    } else if (response.statusCode === 200) {
      response.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        console.log('hand_landmarker.task model downloaded successfully.');
      });
    } else {
      console.error(`Failed to download model, status code: ${response.statusCode}`);
    }
  }).on('error', (err) => {
    fs.unlink(modelDest, () => {});
    console.error('Error downloading model:', err.message);
  });
} else {
  console.log('hand_landmarker.task already exists in public/models.');
}
