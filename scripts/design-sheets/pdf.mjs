// Minimal dependency-free PDF writer that embeds SVG sheets as full-bleed
// vector pages. SVG is native PDF content via the /SVG XObject subtype.

const PAGE_W = 1190.55 // 420 mm (A3 landscape) in points
const PAGE_H = 841.89 // 297 mm (A3 landscape) in points

const enc = (s) => Buffer.from(s, 'latin1')
const num = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0)

function pdfString(value) {
  return `<${Buffer.from(String(value), 'utf16le').swap16().toString('hex').toUpperCase()}>`
}

export function buildPdf({ sheets, title, author, subject }) {
  const objects = [null]
  const add = (body) => {
    objects.push(body)
    return objects.length - 1
  }
  const set = (id, body) => {
    objects[id] = body
  }

  const catalogId = add(null)
  const pagesId = add(null)
  const infoId = add(null)
  const outlinesId = add(null)

  const pageIds = sheets.map(() => add(null))

  // Outline nodes are built from one child list per top-level entry, so the
  // Prev/Next sibling chain can never drift from the /First and /Last refs.
  const outlineTop = sheets.map(() => ({ id: add(null), sheet: null, children: [] }))
  sheets.forEach((sheet, index) => {
    outlineTop[index].sheet = sheet
    outlineTop[index].index = index
    for (const section of sheet.sections || []) {
      outlineTop[index].children.push({ id: add(null), title: section, page: index })
    }
  })

  outlineTop.forEach((node, i) => {
    const parts = [
      `/Title ${pdfString(node.sheet.title)}`,
      `/Parent ${outlinesId} 0 R`,
      `/Dest [${pageIds[node.index]} 0 R /Fit]`,
    ]
    if (i > 0) parts.push(`/Prev ${outlineTop[i - 1].id} 0 R`)
    if (i < outlineTop.length - 1) parts.push(`/Next ${outlineTop[i + 1].id} 0 R`)
    if (node.children.length) {
      parts.push(`/First ${node.children[0].id} 0 R`)
      parts.push(`/Last ${node.children[node.children.length - 1].id} 0 R`)
      parts.push(`/Count ${node.children.length}`)
    }
    objects[node.id] = `<< ${parts.join(' ')} >>`

    node.children.forEach((child, j) => {
      const childParts = [
        `/Title ${pdfString(child.title)}`,
        `/Parent ${node.id} 0 R`,
        `/Dest [${pageIds[child.page]} 0 R /Fit]`,
      ]
      if (j > 0) childParts.push(`/Prev ${node.children[j - 1].id} 0 R`)
      if (j < node.children.length - 1) childParts.push(`/Next ${node.children[j + 1].id} 0 R`)
      objects[child.id] = `<< ${childParts.join(' ')} >>`
    })
  })

  const pageObjects = sheets.map((sheet, index) => {
    const svgBody = `<< /Type /SVG /Subtype /Form /BBox [0 0 1400 990] /Resources << >> /Length ${Buffer.byteLength(sheet.svg, 'latin1')}\n>>stream\n${sheet.svg}\nendstream`
    const svgId = add(svgBody)
    const content = `q\n${num(PAGE_W / 1400)} 0 0 ${num(PAGE_H / 990)} 0 0 cm\n/S Do\nQ`
    const contentId = add(`<< /Length ${Buffer.byteLength(content)}\n>>stream\n${content}\nendstream`)
    set(
      pageIds[index],
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /TrimBox [0 0 ${PAGE_W} ${PAGE_H}] /BleedBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /S ${svgId} 0 R >> >> /Contents ${contentId} 0 R >>`
    )
    return pageIds[index]
  })

  objects[outlinesId] = `<< /Type /Outlines /First ${outlineTop[0].id} 0 R /Last ${outlineTop[outlineTop.length - 1].id} 0 R /Count ${outlineTop.length} >>`
  objects[pagesId] = `<< /Type /Pages /Kids [${pageObjects.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjects.length} >>`
  objects[catalogId] = `<< /Type /Catalog /Pages ${pagesId} 0 R /Outlines ${outlinesId} 0 R /ViewerPreferences << /DisplayDocTitle true >> >>`
  objects[infoId] = `<< /Title ${pdfString(title)} /Author ${pdfString(author)} /Subject ${pdfString(subject)} /Creator ${pdfString('Gatchaman design-sheet generator')} /Producer ${pdfString('Node.js PDF writer')} >>`

  const header = '%PDF-1.7\n%\xE2\xE3\xCF\xD3\n'
  const chunks = [enc(header)]
  let offset = Buffer.byteLength(header, 'latin1')
  const offsets = [0]
  for (let id = 1; id < objects.length; id += 1) {
    const body = `${id} 0 obj\n${objects[id]}\nendobj\n`
    offsets[id] = offset
    const buf = enc(body)
    chunks.push(buf)
    offset += buf.length
  }
  const xrefStart = offset
  let xref = `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  for (let id = 1; id < objects.length; id += 1) {
    xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`
  }
  const trailer = `trailer\n<< /Size ${objects.length} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  chunks.push(enc(xref + trailer))

  return Buffer.concat(chunks)
}
