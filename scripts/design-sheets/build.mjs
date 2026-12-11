import { mkdirSync, writeFileSync, rmSync, copyFileSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { operatives, allies, galactor, supporting, neonCodex, anchors } from './canon.mjs'
import { renderOperative, renderOpen, renderMachine, renderIndex, svg } from './sheet.mjs'
import { buildPdf } from './pdf.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', '..', 'public', 'design-sheets')

const allEntries = [
  { slug: 'index' },
  ...operatives.map((c) => ({ slug: c.slug })),
  ...allies.map((c) => ({ slug: c.slug })),
  ...galactor.map((c) => ({ slug: c.slug })),
]

mkdirSync(out, { recursive: true })
for (const file of ['sheets.json', 'gallery.html', 'Gatchaman-Character-Design-Sheets-E5.0.pdf', ...allEntries.map((e) => `${e.slug}.svg`)]) {
  rmSync(join(out, file), { force: true })
}

const sectionsFor = {
  index: ['Cover', 'Roster', 'Neon Eye Codex'],
  operatives: ['Turnaround · Bird Style', 'Head Detail · 3.1×', 'Human / Civilian Passport', 'Demon Form'],
  allies: ['Concept Plate', 'Status & Keys', 'Swatch Breakdown'],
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
  {
    page: 1,
    id: 'INDEX',
    name: 'Gatchaman — Character Sheets Compendium',
    group: 'cover',
    title: 'Sheet Index',
    bird: 'Edition 5.0 · Volume II',
    role: 'Production design sheet set',
    neon: '#E5B83B',
    neonName: 'Gold register',
    lock: 'INDEX',
  }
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
  const content = c.inherited ? renderOperative(c, { page: pageNo }) : renderOpen(c, { page: pageNo })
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
      pdf: 'Gatchaman-Character-Design-Sheets-E5.0.pdf',
      total: pages.length,
      sheets: pages,
    },
    null,
    2
  ),
  'utf8'
)

copyFileSync(join(here, 'gallery.html'), join(out, 'gallery.html'))

// PDF: one A3-landscape page per sheet, SVG embedded as a vector form XObject.
const pdfSheets = pages.map((page) => ({
  ...page,
  svg: readFileSync(join(out, `${page.slug}.svg`), 'utf8'),
  sections: (page.group === 'operatives' ? sectionsFor.operatives : page.group === 'allies' || page.group === 'galactor' ? sectionsFor.allies : sectionsFor.index),
}))
const pdf = buildPdf({
  sheets: pdfSheets,
  title: 'Science Ninja Team Gatchaman — Character Design Sheets — Edition 5.0',
  author: 'Science Ninja Team Gatchaman',
  subject: 'Character Sheets Compendium, Edition 5.0 (Volume II) · production design sheets',
})
writeFileSync(join(out, 'Gatchaman-Character-Design-Sheets-E5.0.pdf'), pdf)

console.log(`Wrote ${pages.length} design sheets + ${Math.round(pdf.length / 1024)} KB PDF to public/design-sheets/`)
