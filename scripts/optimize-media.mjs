import { readdirSync, statSync, renameSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import ffmpegPath from 'ffmpeg-static'

const PUBLIC_DIR = join(process.cwd(), 'public')

async function optimizeLargeJpegs() {
  const files = []
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (/\.(jpg|jpeg)$/i.test(entry.name)) {
        const size = statSync(full).size
        if (size > 260 * 1024) files.push({ path: full, size })
      }
    }
  }
  walk(PUBLIC_DIR)

  console.log(`Found ${files.length} JPEG files > 260 KB to optimize...`)
  let savedBytes = 0
  let optimizedCount = 0

  // Process in small batches so memory stays flat
  const BATCH = 10
  for (let i = 0; i < files.length; i += BATCH) {
    const chunk = files.slice(i, i + BATCH)
    await Promise.all(
      chunk.map(async ({ path: filePath, size }) => {
        const tmp = `${filePath}.opt.tmp.jpg`
        try {
          await sharp(filePath)
            .rotate()
            .resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 82, progressive: true, mozjpeg: true })
            .toFile(tmp)

          const newSize = statSync(tmp).size
          if (newSize < size * 0.9) {
            renameSync(tmp, filePath)
            savedBytes += size - newSize
            optimizedCount++
          } else {
            const { unlinkSync } = await import('node:fs')
            unlinkSync(tmp)
          }
        } catch (err) {
          console.warn(`Skipping ${filePath}: ${err.message}`)
          try {
            if (existsSync(tmp)) {
              const { unlinkSync } = await import('node:fs')
              unlinkSync(tmp)
            }
          } catch (e) {}
        }
      })
    )
  }

  console.log(
    `Optimized ${optimizedCount}/${files.length} JPEGs — saved ${(savedBytes / (1024 * 1024)).toFixed(1)} MB`
  )
}

function optimizeHeroVideo(inputRel, posterRel, maxWidth) {
  const inputPath = join(PUBLIC_DIR, inputRel)
  const posterPath = join(PUBLIC_DIR, posterRel)
  if (!existsSync(inputPath)) return

  // Always extract fast first-frame Web/JPEG poster if missing
  if (!existsSync(posterPath)) {
    execFileSync(
      ffmpegPath,
      ['-y', '-i', inputPath, '-ss', '00:00:00.2', '-vframes', '1', '-q:v', '4', posterPath],
      { stdio: 'ignore' }
    )
    console.log(`Generated ${posterRel}`)
  }

  const beforeSize = statSync(inputPath).size
  if (beforeSize < 3.5 * 1024 * 1024) {
    console.log(`${inputRel} already compact (${(beforeSize / 1048576).toFixed(2)} MB)`)
    return
  }

  const tmp = `${inputPath}.opt.mp4`
  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-i',
      inputPath,
      '-an',
      '-vf',
      `scale='min(${maxWidth},iw)':-2`,
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '27',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      tmp,
    ],
    { stdio: 'ignore' }
  )

  const afterSize = statSync(tmp).size
  if (afterSize < beforeSize * 0.9) {
    renameSync(tmp, inputPath)
    console.log(
      `Compressed ${inputRel}: ${(beforeSize / 1048576).toFixed(2)} MB -> ${(afterSize / 1048576).toFixed(2)} MB`
    )
  }
}

await optimizeLargeJpegs()
optimizeHeroVideo('hero-section.mp4', 'hero-poster-desktop.jpg', 1280)
optimizeHeroVideo('hero-showcase-mobile.mp4', 'hero-poster-mobile.jpg', 720)
