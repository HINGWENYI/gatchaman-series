import { mkdirSync, writeFileSync, rmSync, copyFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { operatives, allies, galactor, supporting, neonCodex, anchors } from './canon.mjs'
import { renderOperative, renderOpen, renderMachine, renderIndex, svg } from './sheet.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', '..', 'public', 'design-sheets')

mkdirSync(out, { recursive: true })
for (const file of ['index.svg', 'sheets.json', ...operatives.map((c) => `${c.slug}.svg`), ...allies.map((c) => `${c.slug}.svg`), ...galactor.map((c) => `${c.slug}.svg`)]) {
  rmSync(join(out, file), { force: true })
}

const pages = []
let pageNo = 2

function write(slug, content, title, meta) {
  writeFileSync(join(out, `${slug}.svg`), svg(content, title), 'utf8')
  pages.push({ slug, ...meta })
}

write(
  'index',
  renderIndex({ operatives, allies, galactor, supporting, anchors, codex: neonCodex }),
  'Gatchaman Character Sheets Compendium — Edition 5.0 — Sheet Index',
  { page: 1, id: 'INDEX', name: 'Gatchaman — Character Sheets Compendium', group: 'Cover', title: 'Sheet Index', bird: 'Edition 5.0 · Volume II', role: 'Production design sheet set', neon: '#E5B83B', neonName: 'Gold register', lock: 'INDEX' }
)

for (const c of operatives) {
  write(c.slug, renderOperative(c, { page: pageNo }), `${c.id} — ${c.name} — ${c.styleName} character sheet`, {
    page: pageNo,
    group: 'operatives',
    id: c.id,
    name: c.name,
    title: c.styleName,
    bird: c.bird,
    role: c.role,
    neon: c.neon,
    neonName: c.neonName,
    lock: c.lock,
  })
  pageNo += 1
}

for (const c of allies) {
  const content = c.inherited ? renderOperative({ ...c, styleName: 'Borrowed Hawk', title: 'Borrowed Hawk' }, { page: pageNo }) : renderOpen(c, { page: pageNo })
  write(c.slug, content, `${c.id} — ${c.name} — character sheet`, {
    page: pageNo,
    group: 'allies',
    id: c.id,
    name: c.name,
    title: c.styleName,
    bird: c.bird,
    role: c.role,
    neon: c.neon,
    neonName: c.neonName,
    lock: c.lock,
  })
  pageNo += 1
}

for (const c of galactor) {
  const content = c.schematic ? renderMachine(c, { page: pageNo }) : renderOpen(c, { page: pageNo })
  write(c.slug, content, `${c.id} — ${c.name} — character sheet`, {
    page: pageNo,
    group: 'galactor',
    id: c.id,
    name: c.name,
    title: c.styleName,
    bird: c.bird,
    role: c.role,
    neon: c.neon,
    neonName: c.neonName,
    lock: c.lock,
  })
  pageNo += 1
}

writeFileSync(
  join(out, 'sheets.json'),
  JSON.stringify(
    {
      edition: '5.0',
      source: ['Character Sheets Compendium, Edition 5.0 (Volume II)', 'Color Palette Codex workbook', 'Master Series Bible, Edition 5.0 Structured'],
      total: pages.length,
      sheets: pages,
    },
    null,
    2
  ),
  'utf8'
)

copyFileSync(join(here, 'gallery.html'), join(out, 'gallery.html'))

console.log(`Wrote ${pages.length} design sheets to public/design-sheets/`)
