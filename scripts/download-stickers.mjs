import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const API_URL = 'https://googlefonts.github.io/noto-emoji-animation/data/api.json'
const OUT_DIR = path.resolve('public/stickers')

// Exact 55 requested codepoints
const WANTED = [
  '1f384', // 🎄
  '1f385', // 🎅
  '1f936', // 🤶
  '26c4',  // ⛄
  '2603',  // ☃️
  '1f381', // 🎁
  '2b50',  // ⭐
  '1f31f', // 🌟
  '2744',  // ❄️
  '1f514', // 🔔
  '1f98c', // 🦌
  '1f9e6', // 🧦
  '1f9e3', // 🧣
  '1f9e4', // 🧤
  '1f36a', // 🍪
  '1f36d', // 🍭
  '2615',  // ☕
  '1f56f', // 🕯️
  '2728',  // ✨
  '1f380', // 🎀
  '1f370', // 🍰
  '1f9c1', // 🧁
  '1f4ab', // 💫
  '1f427', // 🐧
  '1f43b-200d-2744-fe0f', // 🐻‍❄️
  '1f98a', // 🦊
  '1f43f', // 🐿️
  '1f989', // 🦉
  '1f43c', // 🐼
  '1f6f7', // 🛷
  '1f9f8', // 🧸
  '1f3b6', // 🎶
  '1f389', // 🎉
  '1f388', // 🎈
  '1f3ee', // 🏮
  '2709',  // ✉️
  '1f9f6', // 🧶
  '1f36b', // 🍫
  '1f95b', // 🥛
  '1f36c', // 🍬
  '1f369', // 🍩
  '1f9cb', // 🧋
  '1f375', // 🍵
  '1f353', // 🍓
  '1f37f', // 🍿
  '1f328', // 🌨️
  '1f332', // 🌲
  '1f319', // 🌙
  '1f320', // 🌠
  '1f525', // 🔥
  '1f973', // 🥳
  '1f976', // 🥶
  '1f60b', // 😋
  '1f92d', // 🤭
  '1f60a', // 😊
]

function normalizeKey(cp) {
  return cp
    .toLowerCase()
    .replace(/-/g, '_')
    .replace(/_fe0f(?=_|$)/g, '')
}

async function main() {
  console.log('Fetching Noto Emoji Animation catalog...')
  const res = await fetch(API_URL)
  if (!res.ok) throw new Error(`Failed to fetch API: ${res.status}`)
  const data = await res.json()

  // Map normalized codepoints to exact API codepoint
  const available = new Map()
  const icons = Array.isArray(data.icons) ? data.icons : []
  for (const item of icons) {
    const cp = String(item.codepoint || '')
    available.set(cp.toLowerCase(), cp)
    available.set(normalizeKey(cp), cp)
  }

  await fs.mkdir(OUT_DIR, { recursive: true })

  // Remove old legacy .svg static files from earlier prototype
  const existing = await fs.readdir(OUT_DIR)
  for (const file of existing) {
    if (file.endsWith('.svg')) {
      await fs.unlink(path.join(OUT_DIR, file))
    }
  }

  const downloaded = []
  const skipped = []

  for (const cp of WANTED) {
    const exact = available.get(cp.toLowerCase()) || available.get(normalizeKey(cp))
    if (!exact) {
      skipped.push(cp)
      continue
    }

    const fileBase = cp.replace(/-/g, '_')
    const webpPath = path.join(OUT_DIR, `${fileBase}.webp`)
    const staticPath = path.join(OUT_DIR, `${fileBase}.static.webp`)

    const webpUrl = `https://fonts.gstatic.com/s/e/notoemoji/latest/${exact}/512.webp`
    const r = await fetch(webpUrl)
    if (!r.ok) {
      console.warn(`  [FAIL] ${cp} (${exact}): HTTP ${r.status}`)
      skipped.push(cp)
      continue
    }

    const buf = Buffer.from(await r.arrayBuffer())
    await fs.writeFile(webpPath, buf)

    // Extract first static frame as *.static.webp
    await sharp(buf, { page: 0 })
      .webp({ quality: 88, alphaQuality: 100 })
      .toFile(staticPath)

    const statStatic = await fs.stat(staticPath)
    const kbAnim = (buf.length / 1024).toFixed(1)
    const kbStatic = (statStatic.size / 1024).toFixed(1)
    console.log(`  [OK] ${fileBase}.webp (${kbAnim} KB) + ${fileBase}.static.webp (${kbStatic} KB)`)
    downloaded.push({ cp, fileBase, exact, kbAnim: Number(kbAnim), kbStatic: Number(kbStatic) })
  }

  console.log(`\nSummary: ${downloaded.length} downloaded, ${skipped.length} skipped.`)
  console.log('  Downloaded:', downloaded.map((d) => d.fileBase).join(', '))
  console.log('  Skipped (no animated version):', skipped.join(', ') || 'none')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
