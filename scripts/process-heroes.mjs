import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const HERO_IDS = ['hero-01', 'hero-02', 'hero-03', 'hero-04', 'hero-05', 'hero-06']
const STICKERS_DIR = path.resolve('public/stickers')
const IMAGES_DIR = path.resolve('public/images')

async function findInputFile(id) {
  const candidates = [
    path.join(STICKERS_DIR, `${id}.png`),
    path.join(IMAGES_DIR, `${id}.png`),
  ]
  for (const p of candidates) {
    try {
      await fs.access(p)
      return p
    } catch {
      // try next
    }
  }
  return null
}

/** Detect whether pixel is flat/anti-aliased magenta (#FF00FF) background. */
function isMagentaBg(r, g, b, a) {
  if (a < 32) return true
  const minRB = Math.min(r, b)
  const diffRB = Math.abs(r - b)
  // Pure or pale magenta (including translucent pink-magenta watermark & white-to-magenta AA fringe)
  if (minRB - g > 38 && diffRB < 68 && r > 140 && b > 140) return true
  return false
}

/** Keep only significant connected foreground components (removes isolated corner watermark). */
function filterConnectedComponents(mask, width, height) {
  const total = width * height
  const labels = new Int32Array(total)
  const queue = new Int32Array(total)
  const areas = [0] // 1-based label areas
  let nextLabel = 1

  for (let i = 0; i < total; i++) {
    if (mask[i] === 0 || labels[i] !== 0) continue
    const label = nextLabel++
    let head = 0
    let tail = 0
    queue[tail++] = i
    labels[i] = label

    while (head < tail) {
      const idx = queue[head++]
      const x = idx % width
      const y = (idx - x) / width

      if (x > 0) {
        const n = idx - 1
        if (mask[n] && !labels[n]) {
          labels[n] = label
          queue[tail++] = n
        }
      }
      if (x + 1 < width) {
        const n = idx + 1
        if (mask[n] && !labels[n]) {
          labels[n] = label
          queue[tail++] = n
        }
      }
      if (y > 0) {
        const n = idx - width
        if (mask[n] && !labels[n]) {
          labels[n] = label
          queue[tail++] = n
        }
      }
      if (y + 1 < height) {
        const n = idx + width
        if (mask[n] && !labels[n]) {
          labels[n] = label
          queue[tail++] = n
        }
      }
    }
    areas.push(tail)
  }

  let maxArea = 0
  for (let l = 1; l < areas.length; l++) {
    if (areas[l] > maxArea) maxArea = areas[l]
  }
  const minKeep = Math.max(200, Math.floor(maxArea * 0.03))
  let removed = 0
  for (let i = 0; i < total; i++) {
    if (mask[i] && areas[labels[i]] < minKeep) {
      mask[i] = 0
      removed++
    }
  }
  return { components: areas.length - 1, maxArea, removedPixels: removed }
}

/** Erode binary foreground mask by 1 pixel (8-connectivity). */
function erodeOnce(mask, width, height) {
  const out = new Uint8Array(mask)
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      const i = row + x
      if (!mask[i]) continue
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        out[i] = 0
        continue
      }
      if (
        !mask[i - 1] ||
        !mask[i + 1] ||
        !mask[i - width] ||
        !mask[i + width] ||
        !mask[i - width - 1] ||
        !mask[i - width + 1] ||
        !mask[i + width - 1] ||
        !mask[i + width + 1]
      ) {
        out[i] = 0
      }
    }
  }
  return out
}

async function processHero(id) {
  const inputPath = await findInputFile(id)
  if (!inputPath) {
    console.warn(`[MISSING] ${id}.png not found in public/stickers or public/images`)
    return
  }

  const maxSide = id === 'hero-01' ? 1400 : 1024
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height } = info
  const pixels = Buffer.from(data)

  // Check corners to detect magenta background vs already-transparent PNG
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ]
  const magentaCorners = corners.filter((off) => {
    const r = pixels[off]
    const g = pixels[off + 1]
    const b = pixels[off + 2]
    const a = pixels[off + 3]
    return a > 200 && r > 180 && b > 180 && g < 90
  }).length

  if (magentaCorners >= 2) {
    // 1. Chroma-key magenta background
    let mask = new Uint8Array(width * height)
    for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
      mask[i] = isMagentaBg(pixels[p], pixels[p + 1], pixels[p + 2], pixels[p + 3]) ? 0 : 1
    }

    // 2. Drop tiny disconnected islands (e.g. corner sparkle watermark)
    const cc = filterConnectedComponents(mask, width, height)

    // 3. Erode 2px inward to cleanly eliminate any magenta/pink fringe
    mask = erodeOnce(mask, width, height)
    mask = erodeOnce(mask, width, height)

    // 4. Apply mask + soft 1px anti-aliased outer edge + magenta despill
    for (let y = 0; y < height; y++) {
      const row = y * width
      for (let x = 0; x < width; x++) {
        const i = row + x
        const p = i * 4
        if (!mask[i]) {
          pixels[p] = 0
          pixels[p + 1] = 0
          pixels[p + 2] = 0
          pixels[p + 3] = 0
          continue
        }

        // Count transparent 4-neighbors for gentle edge AA
        let emptyNeighbors = 0
        if (x > 0 && !mask[i - 1]) emptyNeighbors++
        if (x + 1 < width && !mask[i + 1]) emptyNeighbors++
        if (y > 0 && !mask[i - width]) emptyNeighbors++
        if (y + 1 < height && !mask[i + width]) emptyNeighbors++

        // Despill subtle magenta tint near border (convert pinkish-white edge to clean white)
        const r = pixels[p]
        const g = pixels[p + 1]
        const b = pixels[p + 2]
        if (emptyNeighbors > 0) {
          const minRB = Math.min(r, b)
          if (minRB - g > 12 && Math.abs(r - b) < 40) {
            const avg = Math.round((r + b) / 2)
            pixels[p] = avg
            pixels[p + 1] = avg
            pixels[p + 2] = avg
          }
          pixels[p + 3] = emptyNeighbors >= 2 ? 175 : 225
        }
      }
    }
    console.log(
      `  [KEY] ${id}: ${width}x${height}, magenta corners=${magentaCorners}, components=${cc.components}, dropped=${cc.removedPixels}px`
    )
  } else {
    console.log(`  [ALPHA] ${id}: ${width}x${height} already transparent`)
  }

  // Find tight bounding box of non-transparent pixels
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      if (pixels[(row + x) * 4 + 3] > 10) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    throw new Error(`${id}: empty image after chroma-key!`)
  }

  const cropW = maxX - minX + 1
  const cropH = maxY - minY + 1
  const outPath = path.join(STICKERS_DIR, `${id}.webp`)

  // Crop tight -> resize so longest side <= (maxSide - 16) -> add 8px transparent padding -> save WebP
  const innerMax = maxSide - 16
  await sharp(pixels, { raw: { width, height, channels: 4 } })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .resize({
      width: innerMax,
      height: innerMax,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .extend({
      top: 8,
      bottom: 8,
      left: 8,
      right: 8,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(outPath)

  const meta = await sharp(outPath).metadata()
  const stat = await fs.stat(outPath)
  console.log(
    `  [OUT] ${id}.webp -> ${meta.width}x${meta.height} (${(stat.size / 1024).toFixed(1)} KB)`
  )
}

async function main() {
  await fs.mkdir(STICKERS_DIR, { recursive: true })
  console.log('Processing 6 hero stickers...')
  for (const id of HERO_IDS) {
    await processHero(id)
  }
  console.log('Done!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
