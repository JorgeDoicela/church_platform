#!/usr/bin/env node

/**
 * Convierte un archivo de video en una secuencia ordenada de fotogramas WebP
 * optimizados para carga progresiva en web (<canvas> / requestAnimationFrame),
 * generando ademas un archivo manifest.json con los metadatos de reproduccion.
 *
 * No requiere dependencias npm externas: utiliza unicamente ffmpeg y ffprobe.
 *
 * Uso:
 *   node scripts/video-to-webp-sequence.mjs [opciones]
 *
 * Opciones:
 *   --input, -i <ruta>      Video origen (por defecto: frontend/public/videos/landing/hero-bible-studio.mp4)
 *   --out, -o <directorio>  Carpeta de salida para los frames (por defecto: <dir>/<nombre>-frames)
 *   --fps <numero>          Fotogramas por segundo a extraer (por defecto: 18)
 *   --width <px>            Ancho maximo en pixeles manteniendo proporcion (por defecto: 1440)
 *   --quality <0-100>       Calidad de compresion WebP (por defecto: 76)
 *   --prefix <texto>        Prefijo de cada fotograma (por defecto: frame-)
 *   --pad <digitos>         Ceros a la izquierda en la numeracion (por defecto: 4)
 *   --clean                 Elimina fotogramas WebP previos en el directorio de salida
 *   --force                 Regenera aunque manifest.json este actualizado respecto al video
 *   --dry-run               Muestra el plan de ejecucion sin escribir archivos
 *   --help, -h              Muestra esta ayuda
 */

import { spawnSync } from 'node:child_process';
import { mkdir, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_INPUT = path.join(REPO_ROOT, 'frontend', 'public', 'videos', 'landing', 'hero-bible-studio.mp4');
const DEFAULT_FPS = 18;
const DEFAULT_WIDTH = 1440;
const DEFAULT_QUALITY = 76;
const DEFAULT_PREFIX = 'frame-';
const DEFAULT_PAD = 4;

function printHelp() {
  console.log(`Uso: node scripts/video-to-webp-sequence.mjs [opciones]

Opciones:
  --input, -i <ruta>      Video origen (por defecto: frontend/public/videos/landing/hero-bible-studio.mp4)
  --out, -o <directorio>  Carpeta de salida (por defecto: <dir>/<nombre>-frames)
  --fps <numero>          Fotogramas por segundo a extraer, 1-60 (por defecto: ${DEFAULT_FPS})
  --width <px>            Ancho maximo en pixeles, 320-3840 (por defecto: ${DEFAULT_WIDTH})
  --quality <0-100>       Calidad de compresion WebP (por defecto: ${DEFAULT_QUALITY})
  --prefix <texto>        Prefijo de cada archivo (por defecto: ${DEFAULT_PREFIX})
  --pad <digitos>         Digitos de numeracion, 2-6 (por defecto: ${DEFAULT_PAD})
  --clean                 Elimina fotogramas WebP previos antes de exportar
  --force                 Regenera aunque manifest.json este actualizado
  --dry-run               Simula la ejecucion sin modificar el disco
  --help, -h              Muestra esta ayuda`);
}

function parseArgs(argv) {
  const options = {
    input: DEFAULT_INPUT,
    out: null,
    fps: DEFAULT_FPS,
    width: DEFAULT_WIDTH,
    quality: DEFAULT_QUALITY,
    prefix: DEFAULT_PREFIX,
    pad: DEFAULT_PAD,
    clean: false,
    force: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    switch (arg) {
      case '--help':
      case '-h':
        options.help = true;
        break;
      case '--input':
      case '-i': {
        const value = argv[++i];
        if (!value) throw new Error('La opcion --input requiere una ruta.');
        options.input = path.resolve(process.cwd(), value);
        break;
      }
      case '--out':
      case '-o': {
        const value = argv[++i];
        if (!value) throw new Error('La opcion --out requiere una ruta de directorio.');
        options.out = path.resolve(process.cwd(), value);
        break;
      }
      case '--fps': {
        const parsed = Number.parseFloat(argv[++i] ?? '');
        if (!Number.isFinite(parsed) || parsed < 1 || parsed > 60) {
          throw new Error('La opcion --fps debe ser un numero entre 1 y 60.');
        }
        options.fps = parsed;
        break;
      }
      case '--width': {
        const parsed = Number.parseInt(argv[++i] ?? '', 10);
        if (!Number.isInteger(parsed) || parsed < 320 || parsed > 3840) {
          throw new Error('La opcion --width debe ser un entero entre 320 y 3840.');
        }
        options.width = parsed;
        break;
      }
      case '--quality': {
        const parsed = Number.parseInt(argv[++i] ?? '', 10);
        if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
          throw new Error('La opcion --quality debe ser un entero entre 0 y 100.');
        }
        options.quality = parsed;
        break;
      }
      case '--prefix': {
        const value = argv[++i];
        if (!value || !/^[a-zA-Z0-9_-]+$/.test(value)) {
          throw new Error('La opcion --prefix solo admite letras, numeros, guiones y guion bajo.');
        }
        options.prefix = value;
        break;
      }
      case '--pad': {
        const parsed = Number.parseInt(argv[++i] ?? '', 10);
        if (!Number.isInteger(parsed) || parsed < 2 || parsed > 6) {
          throw new Error('La opcion --pad debe ser un entero entre 2 y 6.');
        }
        options.pad = parsed;
        break;
      }
      case '--clean':
        options.clean = true;
        break;
      case '--force':
        options.force = true;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      default:
        throw new Error(`Opcion no reconocida: ${arg}. Usa --help para ver las opciones.`);
    }
  }

  if (!options.out) {
    const parsedInput = path.parse(options.input);
    options.out = path.join(parsedInput.dir, `${parsedInput.name}-frames`);
  }

  return options;
}

function assertBinaryAvailable(binary) {
  const check = spawnSync(binary, ['-version'], { encoding: 'utf8' });
  if (check.error || check.status !== 0) {
    throw new Error(
      `${binary} no esta disponible en el PATH. Instala FFmpeg y verifica "${binary} -version".`
    );
  }
}

function probeVideo(inputPath) {
  const result = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height,r_frame_rate:format=duration',
      '-of',
      'json',
      inputPath,
    ],
    { encoding: 'utf8' }
  );

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error((result.stderr || '').trim() || `ffprobe fallo con codigo ${result.status}`);
  }

  const parsed = JSON.parse(result.stdout);
  const stream = parsed.streams?.[0];
  if (!stream) {
    throw new Error(`No se encontro pista de video valida en: ${inputPath}`);
  }

  const duration = Number.parseFloat(parsed.format?.duration ?? '0');
  return {
    width: Number(stream.width),
    height: Number(stream.height),
    durationSeconds: Number.isFinite(duration) ? Number(duration.toFixed(3)) : 0,
  };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function isManifestUpToDate(sourcePath, manifestPath) {
  try {
    const [sourceStat, manifestStat] = await Promise.all([stat(sourcePath), stat(manifestPath)]);
    return manifestStat.size > 0 && manifestStat.mtimeMs >= sourceStat.mtimeMs;
  } catch {
    return false;
  }
}

async function cleanExistingFrames(outDir, prefix) {
  let entries;
  try {
    entries = await readdir(outDir, { withFileTypes: true });
  } catch {
    return 0;
  }

  let removed = 0;
  for (const entry of entries) {
    if (entry.isFile() && entry.name.startsWith(prefix) && entry.name.endsWith('.webp')) {
      await unlink(path.join(outDir, entry.name));
      removed++;
    }
  }
  return removed;
}

function extractWebpFrames(options, targetWidth) {
  const outputPattern = path.join(options.out, `${options.prefix}%0${options.pad}d.webp`);
  const vf = `fps=${options.fps},scale=${targetWidth}:-2:flags=lanczos`;

  const ffmpegArgs = [
    '-y',
    '-v',
    'error',
    '-i',
    options.input,
    '-an',
    '-vf',
    vf,
    '-c:v',
    'libwebp',
    '-lossless',
    '0',
    '-compression_level',
    '5',
    '-q:v',
    String(options.quality),
    '-preset',
    'picture',
    outputPattern,
  ];

  const result = spawnSync('ffmpeg', ffmpegArgs, { encoding: 'utf8' });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    const stderr = (result.stderr || '').trim();
    throw new Error(stderr || `ffmpeg finalizo con codigo ${result.status}`);
  }
}

async function collectGeneratedFrames(outDir, prefix) {
  const entries = await readdir(outDir, { withFileTypes: true });
  const frameNames = entries
    .filter((entry) => entry.isFile() && entry.name.startsWith(prefix) && entry.name.endsWith('.webp'))
    .map((entry) => entry.name)
    .sort();

  let totalBytes = 0;
  for (const name of frameNames) {
    const info = await stat(path.join(outDir, name));
    totalBytes += info.size;
  }

  return { frameNames, totalBytes };
}

async function main() {
  const startedAt = Date.now();
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  assertBinaryAvailable('ffmpeg');
  assertBinaryAvailable('ffprobe');

  let inputStat;
  try {
    inputStat = await stat(options.input);
  } catch {
    throw new Error(`El video origen no existe: ${options.input}`);
  }
  if (!inputStat.isFile()) {
    throw new Error(`La ruta indicada no es un archivo: ${options.input}`);
  }

  const metadata = probeVideo(options.input);
  const targetWidth = Math.min(options.width, metadata.width);
  const targetHeight = Math.round((metadata.height * targetWidth) / metadata.width / 2) * 2;
  const manifestPath = path.join(options.out, 'manifest.json');
  const relativeInput = path.relative(REPO_ROOT, options.input);
  const relativeOut = path.relative(REPO_ROOT, options.out);

  if (!options.force && !options.clean && (await isManifestUpToDate(options.input, manifestPath))) {
    console.log(`[SKIP] ${relativeOut}/manifest.json ya esta actualizado respecto a ${relativeInput}`);
    return;
  }

  const estimatedFrames = Math.max(1, Math.round(metadata.durationSeconds * options.fps));

  if (options.dryRun) {
    console.log(`[DRY-RUN] Origen:     ${relativeInput} (${metadata.width}x${metadata.height}, ${metadata.durationSeconds}s, ${formatBytes(inputStat.size)})`);
    console.log(`[DRY-RUN] Salida:     ${relativeOut}`);
    console.log(`[DRY-RUN] Parametros: ${targetWidth}x${targetHeight} @ ${options.fps} fps, calidad WebP ${options.quality}, ~${estimatedFrames} fotogramas`);
    return;
  }

  await mkdir(options.out, { recursive: true });

  if (options.clean) {
    const removed = await cleanExistingFrames(options.out, options.prefix);
    if (removed > 0) {
      console.log(`[CLEAN] Eliminados ${removed} fotogramas previos en ${relativeOut}`);
    }
  }

  extractWebpFrames(options, targetWidth);

  const { frameNames, totalBytes } = await collectGeneratedFrames(options.out, options.prefix);
  if (frameNames.length === 0) {
    throw new Error('FFmpeg no genero ningun fotograma WebP.');
  }

  const manifest = {
    version: 1,
    source: path.basename(options.input),
    frameCount: frameNames.length,
    fps: options.fps,
    durationSeconds: metadata.durationSeconds,
    width: targetWidth,
    height: targetHeight,
    prefix: options.prefix,
    pad: options.pad,
    extension: 'webp',
    poster: frameNames[0],
    totalBytes,
  };

  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const avgBytes = Math.round(totalBytes / frameNames.length);
  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);

  console.log(`[OK] ${relativeInput} -> ${relativeOut}`);
  console.log(`  Resolucion: ${targetWidth}x${targetHeight} @ ${options.fps} fps`);
  console.log(`  Fotogramas: ${frameNames.length} (${options.prefix}${String(1).padStart(options.pad, '0')}.webp .. ${frameNames[frameNames.length - 1]})`);
  console.log(`  Peso:       ${formatBytes(totalBytes)} total (${formatBytes(avgBytes)} promedio/frame vs ${formatBytes(inputStat.size)} MP4)`);
  console.log(`  Manifiesto: ${path.relative(REPO_ROOT, manifestPath)}`);
  console.log(`  Tiempo:     ${elapsedSec}s`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exitCode = 1;
});
