import { geometry, ink } from './canon.mjs'

const SERIF = "'Didot','Bodoni MT','Playfair Display',Georgia,'Times New Roman',serif"
const SANS = "'Helvetica Neue',Arial,sans-serif"
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',monospace"

export const W = 1400
export const H = 990
const M = 44

/* ------------------------------------------------------------------ */
/* primitives                                                          */
/* ------------------------------------------------------------------ */

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const n = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0)

function mix(hex, toward = '#000000', amount = 0.2) {
  const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [r1, g1, b1] = parse(hex)
  const [r2, g2, b2] = parse(toward)
  const c = (a, b) => Math.round(a + (b - a) * amount).toString(16).padStart(2, '0')
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
const readable = (hex) => (hex && luminance(hex) > 0.55 ? ink.text : '#F5F6F8')

const text = (x, y, str, o = {}) => {
  const { size = 12, weight = 400, fill = ink.text, family = SANS, anchor = 'start', tracking = 0, opacity = 1, style = 'normal' } = o
  return `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${
    tracking ? ` letter-spacing="${tracking}"` : ''
  }${opacity !== 1 ? ` opacity="${opacity}"` : ''}${style !== 'normal' ? ` font-style="${style}"` : ''}>${esc(str)}</text>`
}

const rect = (x, y, w, h, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ${extra}/>`
const line = (x1, y1, x2, y2, stroke = ink.rule, width = 1, extra = '') =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`

function wrap(str, width, size) {
  const perChar = size * 0.53
  const max = Math.max(6, Math.floor(width / perChar))
  const lines = []
  let cur = ''
  for (const word of String(str).split(/\s+/)) {
    const next = cur ? `${cur} ${word}` : word
    if (next.length > max && cur) {
      lines.push(cur)
      cur = word
    } else cur = next
  }
  if (cur) lines.push(cur)
  return lines
}

function para(x, y, str, o = {}) {
  const { size = 11, width = 400, lineHeight = 1.45, fill = ink.muted, weight = 400, family = SANS, maxLines = 99 } = o
  return wrap(str, width, size)
    .slice(0, maxLines)
    .map((l, i) => text(x, y + i * size * lineHeight, l, { size, fill, weight, family }))
    .join('')
}

const chip = (x, y, hex, size = 12) => rect(x, y - size + 3, size, size, `fill="${hex || 'none'}"${hex ? '' : ` stroke="${ink.ruleDark}" stroke-dasharray="2 2"`}`)

/* ------------------------------------------------------------------ */
/* character geometry                                                  */
/* ------------------------------------------------------------------ */

const BODY =
  'M150 98 C132 100 124 66 125 36 L141 30 C144 42 151 46 160 46 C169 46 176 42 179 30 L195 36 C196 66 188 100 170 98 Z'

function arm({ dx, dy, mirror, fill, hand, seam, talon }) {
  const cx = mirror ? -dx : dx
  const fx = cx + (mirror ? -2 : 2)
  const g = []
  g.push(`<path d="M8 -12 H21 L19 31 H10 Z" transform="translate(${n(cx)} ${n(dy)})"/>`)
  g.push(`<path d="M9 -4 H20 L17 25 H12 Z" transform="translate(${n(fx)} ${n(dy + 47)})"/>`)
  g.push(`<path d="M9 0 H19 V11 Q9 15 9 0 Z" transform="translate(${n(fx)} ${n(dy + 92)})" fill="${hand}"/>`)
  const wristY = dy + 98
  if (talon) {
    g.push(`<path d="M${n(fx)} ${n(wristY)} l7 12 l3 -9 l5 11 l1 -10" fill="none" stroke="${hand}" stroke-width="2"/>`)
  }
  if (seam) {
    g.push(line(fx + 1, dy + 52, fx + 3, dy + 82, seam, 1.6, 'stroke-dasharray="3 2"'))
  }
  return { markup: g.join(''), fill, wrist: [fx, wristY] }
}

function leg({ dx, mirror, top, fill, boot, bootKind, talon, claw }) {
  const cx = mirror ? -dx : dx
  const g = []
  g.push(`<path d="M9 -8 H30 L28 42 H11 Z" transform="translate(${n(cx)} ${n(top)})"/>`)
  g.push(`<path d="M11 -4 H29 L27 40 H13 Z" transform="translate(${n(cx)} ${n(top + 46)})"/>`)
  if (boot) {
    if (bootKind === 'cycle') {
      g.push(`<path d="M-12 0 H12 V21 L-2 23 Q-14 21 -12 12 Z" transform="translate(${n(cx)} ${n(top + 84)})"/>`)
    } else {
      g.push(`<path d="M-11 0 H11 V19 Q3 29 -11 24 Z" transform="translate(${n(cx)} ${n(top + 84)})"/>`)
    }
  }
  if (talon) {
    const y = top + 120
    g.push(`<path d="M${n(cx - 10)} ${n(y)} H${n(cx + 8)} L${n(cx + 4)} ${n(y + 16)} L${n(cx - 22)} ${n(y + 18)} Q${n(cx - 16)} ${n(y + 10)} ${n(cx - 10)} ${n(y)} Z" fill="${claw}"/>`)
  }
  return g.join('')
}

function bootWings(cyc) {
  return `<g fill="${cyc.bodysuit}" stroke="${cyc.trim}" stroke-width="1.2">
    <path d="M116 404 Q88 392 68 384 Q84 408 110 414 Z"/>
    <path d="M204 404 Q232 392 252 384 Q236 408 210 414 Z"/>
  </g>`
}

function head({ cyc, neck, look, demon, patterns = [] }) {
  if (demon) {
    return (
      `<g transform="translate(160 ${n(neck)})">` +
      `<path d="${geometry.head.demon}" fill="${cyc.head}"/>` +
      `<path d="M-6 -30 C16 -44 42 -34 46 -10 C36 -22 18 -28 -6 -22 Z" fill="${cyc.headDark}" opacity="0.9"/>` +
      (patterns.includes('tufts') ? `<path d="M2 -50 L14 -72 L18 -48 Z M30 -48 L40 -70 L42 -44 Z" fill="${cyc.headDark}"/>` : '') +
      `<path d="M28 -22 C44 -18 60 -12 66 -4 C52 -6 38 -6 26 -10 Z" fill="${cyc.beak}"/>` +
      `<path d="M30 -8 C46 -6 58 -2 64 4 C50 4 38 4 26 2 Z" fill="${mix(cyc.beak, '#000000', 0.25)}"/>` +
      `<path d="M11 -21 C24 -25 35 -19 34 -9 C33 0 20 3 11 -4 Z" fill="${cyc.eye}"/>` +
      `<circle cx="23" cy="-12" r="1.9" fill="#000"/>` +
      `<circle cx="20" cy="-16" r="3.4" fill="${cyc.eye}" opacity="0.4"/>` +
      (patterns.includes('helmet') ? `<path d="M-2 -34 L4 -46 L10 -32 Z" fill="${cyc.headDark}"/>` : '') +
      `</g>`
    )
  }
  const eyeMark = cyc.eyeMark ? `<path d="M8 -23 L31 -25 L27 -12 Z" fill="${cyc.eyeMark}"/>` : ''
  return (
    `<g transform="translate(160 ${n(neck)})">` +
    `<path d="${geometry.head.helmet}" fill="${cyc.helmet}"/>` +
    `<path d="M4 -48 C30 -50 46 -30 45 -10 C38 -26 24 -36 6 -34 Z" fill="${cyc.helmetDark}" opacity="0.92"/>` +
    `<path d="M-2 -30 C-10 -34 -14 -26 -8 -22 C-2 -20 2 -24 -2 -30 Z" fill="${cyc.helmetDark}"/>` +
    `<path d="M30 -18 C46 -16 60 -10 64 -2 C50 -2 36 -4 24 -8 Z" fill="${cyc.beak}"/>` +
    `<path d="M30 -8 C46 -6 58 -2 62 4 C48 4 36 4 24 2 Z" fill="${mix(cyc.beak, '#000000', 0.22)}"/>` +
    `<path d="M30 -10 L46 -6 L56 -3" stroke="${mix(cyc.beak, '#FFFFFF', 0.5)}" stroke-width="1.4" fill="none"/>` +
    eyeMark +
    `<path d="M10 -22 C22 -26 32 -20 31 -10 C30 -2 19 0 11 -6 Z" fill="${cyc.beak}" opacity="0.92"/>` +
    `<ellipse cx="21" cy="-12" rx="4.6" ry="3" fill="url(#gLens)"/>` +
    `<circle cx="21.5" cy="-12" r="1.4" fill="#FFFFFF" opacity="0.9"/>` +
    `</g>`
  )
}

const wings = (cyc) => `
  <path d="M206 52 C238 34 262 14 288 18 C280 34 260 46 206 70 Z" fill="${cyc.wing}" opacity="${cyc.inherited ? 0.55 : 0.92}"/>
  <path d="M108 56 C78 38 56 18 32 22 C40 38 60 50 108 70 Z" fill="${mix(cyc.wing, '#000000', 0.1)}" opacity="${cyc.inherited ? 0.55 : 0.92}"/>
  <path d="M206 56 C232 44 250 32 270 32 C262 46 240 58 206 66 Z" fill="${cyc.wingInterior}" opacity="0.8"/>`

function figure(cyc, { demon = false, seed = 1, action = false, gesture = false } = {}) {
  cyc = {
    ...cyc,
    wing: cyc.wing || cyc.cape || cyc.body,
    wingInterior: cyc.wingInterior || cyc.capeInterior || cyc.trim,
    claw: cyc.claw || cyc.trim,
    glove: cyc.glove || cyc.trim,
    boots: cyc.boots || cyc.trim,
    trim: cyc.trim || cyc.beak,
  }
  const S = [wings(cyc)]

  if (!demon && !cyc.noCape && cyc.cape) {
    S.push(`<path d="M150 92 L262 112 Q270 250 248 474 L150 430 L52 474 Q30 250 38 112 Z" fill="${cyc.cape}" stroke="${mix(cyc.cape, '#000000', 0.25)}" stroke-width="1.2"/>`)
    S.push(`<path d="M150 92 L262 112 Q270 250 248 474 L150 430 L52 474 Q30 250 38 112 Z" fill="url(#gShade)" opacity="0.55"/>`)
    if (cyc.capeInterior) {
      S.push(`<path d="M150 150 L232 164 Q238 280 224 420 L150 398 L76 420 Q62 280 68 164 Z" fill="${cyc.capeInterior}" opacity="0.85"/>`)
      S.push(`<path d="M150 150 L232 164 Q238 280 224 420 L150 398 L76 420 Q62 280 68 164 Z" fill="none" stroke="${mix(cyc.capeInterior, '#000000', 0.35)}" stroke-width="1.2"/>`)
    }
  }

  const pointsToRight = !action || seed % 2 === 0
  const blade = action
    ? `<g transform="translate(${pointsToRight ? 160 : -40} 300) ${pointsToRight ? '' : 'scale(-1 1)'}">
         <rect x="8" y="-2" width="84" height="4" fill="${cyc.blade || cyc.trim}"/>
         <path d="M92 -3 L108 0 L92 3 Z" fill="${cyc.blade || cyc.trim}"/>
         <rect x="-2" y="-7" width="12" height="14" rx="2" fill="${cyc.belt || cyc.trim}"/>
       </g>`
    : ''

  // feet (before legs so the shin overlaps)
  const footFill = demon ? cyc.claw : cyc.boots
  S.push(`<path d="M118 406 Q96 416 92 426 L142 426 Q144 414 132 404 Z" fill="${mix(footFill, '#000000', 0.18)}"/>`)
  S.push(`<path d="M202 406 Q224 416 228 426 L178 426 Q176 414 188 404 Z" fill="${footFill}"/>`)
  if (!demon && cyc.wingedBoots) S.push(bootWings(cyc))

  S.push(leg({ dx: 31, mirror: true, top: 258, fill: demon ? cyc.body : cyc.leg || cyc.bodysuit, boot: !demon ? cyc.boots : null, bootKind: cyc.bootKind, talon: demon, claw: cyc.claw }))
  S.push(leg({ dx: 31, mirror: false, top: 258, fill: demon ? cyc.body : cyc.leg || cyc.bodysuit, boot: !demon ? cyc.boots : null, bootKind: cyc.bootKind, talon: demon, claw: cyc.claw }))
  if (cyc.legPattern && !demon) {
    S.push(`<path d="M190 262 L186 300 M192 330 L190 372" stroke="${cyc.legPattern}" stroke-width="4" stroke-linecap="round"/>`)
  }
  if (!demon) {
    S.push(line(92, 412, 144, 412, cyc.bootTrim || cyc.trim, 2))
    S.push(line(176, 412, 228, 412, cyc.bootTrim || cyc.trim, 2))
  }

  // torso
  S.push(`<path d="${BODY}" fill="${cyc.body}"/>`)
  if (cyc.chestPanel) {
    S.push(`<path d="M131 96 L136 62 L184 62 L189 96 Z" fill="${cyc.chestPanel}" opacity="0.9"/>`)
  }
  S.push(`<path d="M132 97 L136 64 L184 64 L188 97" fill="none" stroke="${cyc.trim}" stroke-width="2.4"/>`)
  S.push(`<path d="M160 64 L160 97" stroke="${cyc.trim}" stroke-width="1.4" opacity="0.8"/>`)
  S.push(`<path d="M136 77 Q160 89 184 77" fill="none" stroke="${cyc.second}" stroke-width="1.4"/>`)
  if (cyc.shoulder) {
    S.push(`<path d="M124 46 Q134 40 142 33" fill="none" stroke="${cyc.shoulder}" stroke-width="6" stroke-linecap="round"/>`)
    S.push(`<path d="M196 46 Q186 40 178 33" fill="none" stroke="${cyc.shoulder}" stroke-width="6" stroke-linecap="round"/>`)
  }
  if (cyc.collar) S.push(`<path d="M141 31 L160 44 L179 31 L174 27 L160 36 L146 27 Z" fill="${cyc.collar}"/>`)
  if (cyc.scarf) S.push(`<path d="M141 33 Q160 45 179 33 L175 45 Q160 54 145 45 Z" fill="${cyc.scarf}"/>`)
  if (cyc.belt) S.push(`<path d="M134 96 H186 V103 H134 Z" fill="${cyc.belt}"/>`)
  if (cyc.emblem) S.push(`<circle cx="160" cy="80" r="7" fill="none" stroke="${cyc.emblem}" stroke-width="2.4"/>`)

  // arms
  const armFill = demon ? cyc.body : cyc.bodysuit || cyc.body
  const farHand = demon ? cyc.claw : cyc.glove
  S.push(`<g fill="${mix(armFill, '#000000', 0.22)}">${arm({ dx: 37, dy: 40, mirror: false, fill: armFill, hand: mix(farHand, '#000000', 0.2), seam: demon ? cyc.beak : null, talon: demon }).markup}</g>`)
  S.push(`<g fill="${armFill}">${arm({ dx: 37, dy: 36, mirror: true, fill: armFill, hand: farHand, seam: demon ? cyc.beak : null, talon: demon }).markup}</g>`)
  if (!demon && cyc.glove) {
    S.push(`<path d="M111 128 H133 L131 148 H113 Z" fill="${cyc.glove}"/>`)
    S.push(line(112, 138, 132, 138, cyc.trim, 1.6))
  }

  S.push(head({ cyc, neck: 86, look: cyc.look, demon, patterns: cyc.patterns }))

  if (!demon && cyc.visorLamp) S.push(`<circle cx="181" cy="74" r="2.2" fill="${cyc.visorLamp}"/>`)
  if (action) S.push(blade)
  if (gesture) {
    S.push(`<ellipse cx="122" cy="134" rx="9" ry="7" fill="${cyc.handProp || cyc.glove}"/>`)
    S.push(`<rect x="116" y="124" width="12" height="6" fill="${cyc.trim}"/>`)
  }
  return S.join('')
}

function figScale(s, cyc, opts) {
  return `<g transform="translate(160 0) scale(${n(s)}) translate(-160 -88)">${figure(cyc, opts)}</g>`
}

/* ------------------------------------------------------------------ */
/* palettes                                                            */
/* ------------------------------------------------------------------ */

function styleRowsFor(c) {
  const st = c.style
  const rows = c.palette.style
  const cyc = {
    body: demonOrStyle(c, false).body,
    second: st.second,
    trim: st.trim,
    shoulder: st.shoulder,
    cape: st.cape,
    capeInterior: st.capeInterior,
    belt: st.belt,
    boots: st.boots,
    glove: st.glove,
    helmet: st.helmet,
    helmetDark: st.helmetDark,
    beak: st.beak,
    collar: st.collar,
    eyeMark: st.eyeMark,
    wingedBoots: st.wingedBoots,
    bootKind: 'armor',
    legPattern: st.legPattern,
    patterns: [],
  }
  return { rows, cyc }
}

function demonOrStyle(c, demon) {
  if (!demon) {
    return {
      body: c.style.bodysuit,
      second: c.style.second,
      trim: c.style.trim,
      shoulder: c.style.shoulder,
      cape: c.style.cape,
      capeInterior: c.style.capeInterior,
      belt: c.style.belt,
      boots: c.style.boots,
      glove: c.style.glove,
      helmet: c.style.helmet,
      helmetDark: c.style.helmetDark,
      beak: c.style.beak,
      collar: c.style.collar,
      eyeMark: c.style.eyeMark,
      wingedBoots: c.style.wingedBoots,
      bootKind: c.style.wingedBoots ? 'armor' : 'boot',
      legPattern: c.style.legPattern,
      emblem: c.style.emblem,
      chestPanel: c.style.chestPanel,
      patterns: [],
      wing: c.style.cape,
      wingInterior: c.style.capeInterior,
      noCape: false,
    }
  }
  const d = c.demon
  return {
    body: d.body,
    second: mix(d.body, '#000000', 0.25),
    trim: d.claw,
    shoulder: null,
    cape: d.wing,
    capeInterior: d.wingInterior,
    belt: d.limbs,
    boots: d.claw,
    glove: d.claw,
    helmet: d.head,
    helmetDark: d.headDark,
    beak: d.beak,
    collar: null,
    eyeMark: null,
    bootKind: 'armor',
    wing: d.wing,
    wingInterior: d.wingInterior,
    claw: d.claw,
    eye: d.eye,
    patterns: d.patterns,
    noCape: true,
  }
}

/* ------------------------------------------------------------------ */
/* frames & panels                                                     */
/* ------------------------------------------------------------------ */

function frame(x, y, w, h, barFill = ink.text) {
  return (
    rect(x, y, w, h, `fill="none" stroke="${ink.text}" stroke-width="1.4"`) +
    rect(x, y, w, 24, `fill="${barFill}"`) +
    `<path d="M${n(x)} ${n(y + 12)} V${n(y)} H${n(x + 12)} M${n(x + w - 12)} ${n(y)} H${n(x + w)} V${n(y + 12)} M${n(x + w)} ${n(y + h - 12)} V${n(y + h)} H${n(x + w - 12)} M${n(x + 12)} ${n(y + h)} H${n(x)} V${n(y + h - 12)}" fill="none" stroke="${ink.text}" stroke-width="1.6"/>`
  )
}

function barLabel(x, y, w, left, right, { fill = ink.text, color = '#F7F5F0', sub = ink.ruleDark } = {}) {
  return (
    rect(x, y, w, 24, `fill="${fill}"`) +
    text(x + 10, y + 16.5, left, { size: 9.4, weight: 700, fill: color, tracking: 2, family: MONO }) +
    (right ? text(x + w - 10, y + 16.5, right, { size: 8.6, weight: 700, fill: sub, anchor: 'end', tracking: 1.4, family: MONO }) : '')
  )
}

function guideGrid(x, y, w, h, verticals = 0) {
  const g = []
  for (let i = 1; i < 7; i += 1) {
    const gy = y + 32 + ((h - 40) / 7) * i
    g.push(line(x + 8, gy, x + w - 8, gy, ink.rule, 0.5, 'stroke-dasharray="3 7" opacity="0.75"'))
  }
  for (let i = 1; i <= verticals; i += 1) {
    const gx = x + (w / verticals) * i
    g.push(line(gx, y + 24, gx, y + h - 8, ink.rule, 0.5, 'stroke-dasharray="6 6" opacity="0.8"'))
  }
  return g.join('')
}

function swatchTable(x, y, w, rows, title, { dark = false, max = 99 } = {}) {
  const rowH = 22
  const headerFill = dark ? '#1B1C20' : ink.text
  const bodyFill = dark ? '#111318' : '#FFFFFF'
  const altFill = dark ? '#16181D' : ink.paper2
  const fg = dark ? '#D8DEE4' : ink.text
  const dim = dark ? '#8A9099' : ink.faint
  const border = dark ? '#3A3F47' : ink.rule
  const visible = (rows || []).filter((r) => r && r.length >= 2).slice(0, max)
  const g = [rect(x, y, w, 24, `fill="${headerFill}"`), text(x + 8, y + 16, title, { size: 9, weight: 700, fill: dark ? '#F5F6F8' : ink.paper2, tracking: 1.5, family: MONO })]
  visible.forEach(([label, name, hex], i) => {
    const ry = y + 24 + i * rowH
    g.push(rect(x, ry, w, rowH, `fill="${i % 2 ? altFill : bodyFill}"`))
    g.push(chip(x + 8, ry + 16, hex))
    g.push(text(x + 28, ry + 15, label, { size: 9.2, fill: fg }))
    g.push(text(x + w - 8, ry + 15, hex ? hex.toUpperCase() : name, { size: 8.5, fill: hex ? dim : ink.ruleDark, anchor: 'end', family: MONO }))
  })
  g.push(rect(x, y, w, 24 + visible.length * rowH, `fill="none" stroke="${border}"`))
  return g.join('')
}

function headPlate(x, y, w, h, cyc, { demon, look, title, sub, rows, accent }) {
  const bg = demon ? '#0B0D11' : '#F1EEE7'
  const g = [rect(x, y, w, h, `fill="${bg}"`)]
  if (demon) g.push(`<ellipse cx="${n(x + 150)}" cy="${n(y + h / 2)}" rx="140" ry="130" fill="url(#gGlow)"/>`)

  const cx = x + 150
  const cy = y + h / 2 + 10
  const s = demon ? 3.1 : 2.9
  const grid = demon ? '#4A4F57' : ink.ruleDark
  for (let i = -6; i <= 6; i += 1) {
    g.push(line(cx + i * s * 10, y + 36, cx + i * s * 10, y + h - 12, grid, 0.5, 'opacity="0.45"'))
  }
  g.push(line(x + 24, cy + s * 9, x + 296, cy + s * 9, demon ? '#8A9099' : ink.text, 0.8))
  g.push(text(x + 26, cy + s * 9 - 6, 'EYE LINE', { size: 8, weight: 700, fill: demon ? '#B6BCC4' : ink.faint, tracking: 1.6, family: MONO }))
  g.push(line(x + 24, cy, x + 296, cy, grid, 0.6, 'stroke-dasharray="2 5"'))
  g.push(text(x + 26, cy - 6, 'CENTER', { size: 8, fill: demon ? '#6A7079' : ink.faint, tracking: 1.6, family: MONO }))

  g.push(`<path d="M${n(x + 30)} ${n(y + h - 58)} C ${n(x + 110)} ${n(y + h - 44)} ${n(x + 200)} ${n(y + h - 26)} ${n(x + 300)} ${n(y + h - 10)} L ${n(x + 300)} ${n(y + h + 10)} Z" fill="${demon ? '#16181D' : mix(cyc.helmet, '#000000', 0.1)}"/>`)
  g.push(`<g transform="translate(${n(cx)} ${n(cy)}) scale(${demon ? 3.35 : 3.15})">${head({ cyc, neck: 0, demon, patterns: cyc.patterns })}</g>`)

  g.push(text(x + 318, y + 42, title, { size: 9.4, weight: 700, fill: demon ? accent : ink.text, tracking: 2, family: MONO }))
  g.push(text(x + 318, y + 60, sub, { size: 8.4, fill: demon ? '#8A9099' : ink.faint, family: MONO }))
  rows.slice(0, 10).forEach(([label, , hex], i) => {
    const ry = y + 84 + i * 20
    g.push(chip(x + 318, ry + 8, hex, 12))
    g.push(text(x + 336, ry, label, { size: 8.8, fill: demon ? '#D8DEE4' : ink.text }))
    g.push(text(x + w - 12, ry, (hex || '').toUpperCase(), { size: 8.2, fill: demon ? '#8A9099' : ink.faint, anchor: 'end', family: MONO }))
  })
  g.push(line(x + 306, y + 30, x + 306, y + h - 12, demon ? '#3A3F47' : ink.rule, 1))
  return g.join('')
}

function humanThumbs(x, y, look) {
  const g = []
  const draw = (ox, label, hairStyle) => {
    const cx = x + ox
    g.push(
      `<path d="M${cx} ${n(y + 58)} Q${cx} ${n(y + 50)} ${cx + 12} ${n(y + 48)} Q${cx + 32} ${n(y + 52)} ${cx + 30} ${n(y + 34)} Q${cx + 30} ${n(y + 12)} ${cx + 14} ${n(y + 12)} Q${cx} ${n(y + 12)} ${cx} ${n(y + 34)} L${cx - 14} ${n(y + 34)} Q${cx - 30} ${n(y + 14)} ${cx - 30} ${n(y + 34)} Q${cx - 32} ${n(y + 52)} ${cx - 12} ${n(y + 48)} Q${cx} ${n(y + 50)} ${cx} ${n(y + 58)} Z" fill="${look.skin}" stroke="${ink.ruleDark}" stroke-width="0.8"/>`
    )
    g.push(`<path d="M${cx - 17} ${n(y + 22)} Q${cx - 14} ${n(y + 4)} ${cx} ${n(y + 6)} Q${cx + 16} ${n(y + 6)} ${cx + 17} ${n(y + 24)}" fill="${look.hair}"/>`)
    g.push(`<circle cx="${cx - 5}" cy="${n(y + 33)}" r="2.8" fill="${look.iris}"/><circle cx="${cx + 6}" cy="${n(y + 33)}" r="2.8" fill="${look.iris}"/>`)
    g.push(`<path d="M${cx - 32} ${n(y + 72)} Q${cx} ${n(y + 60)} ${cx + 32} ${n(y + 72)} L${cx + 36} ${n(y + 96)} L${cx - 36} ${n(y + 96)} Z" fill="${look.civil.top}" stroke="${ink.ruleDark}" stroke-width="0.8"/>`)
    g.push(rect(cx - 8, y + 2, 16, 12, `fill="${look.civil.top}"`))
    g.push(text(cx, y + 112, label, { size: 8.2, weight: 700, fill: ink.faint, anchor: 'middle', tracking: 1.4, family: MONO }))
  }
  draw(0, 'HEAD', look.hairStyle)
  draw(120, 'CIVILIAN')
  return g.join('')
}

/* ------------------------------------------------------------------ */
/* header / footer                                                     */
/* ------------------------------------------------------------------ */

function header(c, lockLabel) {
  const accent = c.neon || '#E5B83B'
  const g = [rect(0, 0, W, 118, `fill="${ink.text}"`), rect(0, 118, W, 4, `fill="${accent}"`)]
  g.push(text(M, 38, 'VOLUME II · CHARACTER SHEETS · EDITION 5.0', { size: 9.6, weight: 700, fill: accent, tracking: 3.2, family: MONO }))
  g.push(text(M, 82, c.name, { size: 35, weight: 700, fill: '#F7F5F0', family: SERIF }))
  g.push(text(M, 102, c.registered, { size: 11.5, fill: '#A9A6A0', family: MONO }))
  g.push(text(W - M, 38, c.styleName, { size: 13, fill: accent, anchor: 'end', family: MONO }))
  g.push(text(W - M, 60, c.bird, { size: 20, weight: 600, fill: '#F7F5F0', anchor: 'end', family: SERIF }))
  g.push(text(W - M, 79, c.role, { size: 10.4, fill: '#A9A6A0', anchor: 'end' }))
  g.push(text(W - M, 96, `AGE — ${c.age}`, { size: 9.4, fill: '#A9A6A0', anchor: 'end', family: MONO, tracking: 1.2 }))
  g.push(chip(W - M - 122, 104, c.neon))
  g.push(text(W - M - 106, 106, c.neonName, { size: 9.2, fill: '#D8DEE4', family: MONO }))
  g.push(rect(M, 110, 210, 3, `fill="${accent}"`))
  g.push(text(M + 222, 113, c.id, { size: 8.8, weight: 700, fill: '#A9A6A0', tracking: 2, family: MONO }))
  g.push(text(M + 262, 113, `PALETTE ${lockLabel}`, { size: 8.8, weight: 700, fill: lockLabel === 'LOCKED' ? '#9EF01A' : lockLabel === 'PARTIAL' ? '#E5B83B' : '#E5B83B', tracking: 1.4, family: MONO }))
  return g.join('')
}

function footer(c, page) {
  return (
    line(M, 944, W - M, 944, ink.ruleDark, 1) +
    text(M, 966, `${c.id} · ${c.name.replace(/\s*\/.*$/, '')}`, { size: 9, weight: 700, family: MONO }) +
    text(W / 2, 966, 'Science Ninja Team Gatchaman — Character Sheets Compendium · Edition 5.0', { size: 9, fill: ink.faint, anchor: 'middle' }) +
    text(W - M, 966, `PAGE ${String(page).padStart(2, '0')}`, { size: 9, fill: ink.faint, anchor: 'end', family: MONO })
  )
}

const DEFS = (accent) => `
<defs>
  <linearGradient id="gShade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity="0.38"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="gLens" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#FFF" stop-opacity="0.15"/><stop offset="0.5" stop-color="#FFF" stop-opacity="1"/><stop offset="1" stop-color="#FFF" stop-opacity="0.15"/>
  </linearGradient>
  <linearGradient id="gInherit" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#B8B0A2"/><stop offset="1" stop-color="#CFC8BB"/>
  </linearGradient>
  <radialGradient id="gWash" cx="0.5" cy="0.45" r="0.55">
    <stop offset="0" stop-color="${accent}" stop-opacity="0.26"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="gGlow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="${accent}" stop-opacity="0.3"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
  </radialGradient>
  <pattern id="gGrid" width="10" height="10" patternUnits="userSpaceOnUse">
    <path d="M10 0 V10 H0" fill="none" stroke="${ink.rule}" stroke-width="0.45" opacity="0.4"/>
  </pattern>
</defs>`

/* ------------------------------------------------------------------ */
/* 1. operative sheet (locked palettes, I-1 to I-5)                    */
/* ------------------------------------------------------------------ */

export function renderOperative(c, { page }) {
  const S = [DEFS(c.neon)]
  const styleCyc = demonOrStyle(c, false)
  const demonCyc = demonOrStyle(c, true)

  S.push(rect(0, 0, W, H, `fill="${ink.paper}"`), rect(0, 0, W, H, `fill="url(#gGrid)"`), header(c, 'LOCKED'))

  // ---- coordinate rail -------------------------------------------
  const rx = M
  const rw = 268
  S.push(text(rx, 148, 'IDENTITY BLOCK', { size: 9, weight: 700, fill: ink.faint, tracking: 1.8, family: MONO }))
  S.push(line(rx, 154, rx + rw, 154, ink.text, 1.2))
  const facts = [
    ['Designation', c.id],
    ['Registered', c.registered],
    ['True name', c.name],
    ['Bird Style', c.bird],
    ['Profile age', c.age],
    ['Neon register', c.neon],
  ]
  facts.forEach(([k, v], i) => {
    const y = 172 + i * 20
    S.push(text(rx, y, k, { size: 8.4, fill: ink.muted }))
    S.push(text(rx + rw, y, v.length > 30 ? `${v.slice(0, 29)}…` : v, { size: 8.4, weight: 600, fill: ink.text, anchor: 'end' }))
  })

  S.push(text(rx, 322, 'TURNAROUND SYSTEM', { size: 9, weight: 700, fill: ink.faint, tracking: 1.8, family: MONO }))
  S.push(line(rx, 328, rx + rw, 328, ink.ruleDark, 1))
  S.push(
    para(
      rx,
      346,
      'BOT unit = 160 px tile. Figures print at 1:1 on the 10 px unit grid; head detail reads at 3.1× so the helmet strata, visor and cape attachment can be measured directly.',
      { size: 8.4, width: rw, fill: ink.muted, lineHeight: 1.45, maxLines: 5 }
    )
  )
  S.push(text(rx, 412, 'CONSTRUCTION GUIDES', { size: 9, weight: 700, fill: ink.faint, tracking: 1.8, family: MONO }))
  S.push(line(rx, 418, rx + rw, 418, ink.ruleDark, 1))
  S.push(
    para(rx, 436, c.silhouette, { size: 8.6, width: rw, fill: ink.muted, lineHeight: 1.45, maxLines: 4 })
  )
  S.push(rect(rx, 500, 10, 10, `fill="${ink.text}"`))
  S.push(rect(rx + 10, 500, 10, 10, `fill="#FFFFFF" stroke="${ink.text}"`))
  S.push(rect(rx + 20, 500, 10, 10, `fill="${ink.text}"`))
  S.push(rect(rx + 30, 500, 10, 10, `fill="#FFFFFF" stroke="${ink.text}"`))
  S.push(text(rx + 48, 509, 'scale bar · 1 square = 0.5 m', { size: 8, fill: ink.faint }))

  S.push(text(rx, 552, 'DEMON FORM TOKENS', { size: 9, weight: 700, fill: ink.faint, tracking: 1.8, family: MONO }))
  S.push(line(rx, 558, rx + rw, 558, ink.ruleDark, 1))
  const tokens = [
    ['Eye', c.demon.eye],
    ['Wing', c.demon.wing],
    ['Wing lining', c.demon.wingInterior],
    ['Claw', c.demon.claw],
    ['Beak', c.demon.beak],
    ['Head', c.demon.head],
  ]
  tokens.forEach(([label, hex], i) => {
    const y = 578 + i * 33
    S.push(rect(rx, y - 10, rw, 26, `fill="${i % 2 ? ink.paper2 : '#FFFFFF'}"`))
    S.push(chip(rx + 7, y + 4, hex))
    S.push(text(rx + 26, y + 1, label, { size: 8.8, fill: ink.text }))
    S.push(text(rx + rw - 7, y + 1, hex.toUpperCase(), { size: 8.4, fill: ink.faint, anchor: 'end', family: MONO }))
  })

  // ---- placement card ---------------------------------------------
  const gx = M + rw + 22
  const gw = 700
  const gTop = 134
  const gH = 524
  S.push(rect(gx, gTop, gw, gH, `fill="#ECE8DF" stroke="${ink.text}" stroke-width="1.4"`))
  S.push(barLabel(gx, gTop, gw, 'PLATE A — TURNAROUND · BIRD STYLE', '1:1 · ORTHOGRAPHIC'))
  S.push(rect(gx, gTop + 24, gw, gH - 24, `fill="url(#gWash)"`))
  S.push(guideGrid(gx, gTop, gw, gH - 66, 3))

  const colW = gw / 3
  const center = (i) => gx + colW * i + colW / 2
  const baseY = gTop + gH - 62

  S.push(`<g transform="translate(${center(0)} ${baseY}) scale(1.02) translate(-160 -88)">${figure(styleCyc, { seed: 1 })}</g>`)
  S.push(`<g transform="translate(${center(1)} ${baseY}) scale(0.94) translate(-160 -88)">${figureSide(styleCyc, 3)}</g>`)
  S.push(`<g transform="translate(${center(2)} ${baseY}) scale(0.94) translate(-160 -88)">${figureProfile(styleCyc)}</g>`)

  S.push(text(center(0), gTop + gH - 38, 'FRONT · BOT', { size: 8.8, weight: 700, fill: ink.muted, anchor: 'middle', tracking: 2.2, family: MONO }))
  S.push(text(center(1), gTop + gH - 38, 'BACK · BOT', { size: 8.8, weight: 700, fill: ink.muted, anchor: 'middle', tracking: 2.2, family: MONO }))
  S.push(text(center(2), gTop + gH - 38, 'PROFILE · BOT', { size: 8.8, weight: 700, fill: ink.muted, anchor: 'middle', tracking: 2.2, family: MONO }))

  // ---- head detail card -------------------------------------------
  const dx = gx + gw + 18
  const dw = W - M - dx
  S.push(rect(dx, gTop, dw, 524, `fill="#F1EEE7" stroke="${ink.text}" stroke-width="1.4"`))
  S.push(barLabel(dx, gTop, dw, 'PLATE B — HEAD DETAIL · 3.1×', 'HELMET / VISOR'))
  S.push(headPlate(dx + 8, gTop + 32, dw - 16, 300, styleCyc, { demon: false, look: c.look, title: 'BIRD STYLE TOKENS', sub: `${c.styleName} · ${c.bird}`, rows: c.palette.style, accent: c.neon }))

  // human / civilian passports
  S.push(barLabel(dx, gTop + 340, dw, 'HUMAN / CIVILIAN PASSPORT', 'SKEW 2.6×'))
  S.push(rect(dx, gTop + 364, dw, 158, `fill="#FFFFFF" stroke="${ink.rule}"`))
  S.push(humanThumbs(dx + 70, gTop + 380, c.look))
  S.push(swatchTable(dx + 244, gTop + 372, dw - 252, c.palette.civilian, 'CIVILIAN SWATCH', { max: 4 }))

  // ---- demon strip -----------------------------------------------
  const dy = gTop + gH + 14
  const dh = 906 - dy
  S.push(rect(gx, dy, gw, dh, `fill="#0B0D11" stroke="#000" stroke-width="1.4"`))
  S.push(barLabel(gx, dy, gw, 'PLATE A2 — DEMON FORM · THREE-STATE', 'NEON EYES = ONLY LIGHT', { fill: '#0B0D11', color: c.neon, sub: '#8A9099' }))
  const demonBase = dy + dh - 14
  const demonFigs = [
    ['DUEL STANCE', 0.86, 0],
    ['WING-OUT', 0.8, 1],
    ['STRIKE READY', 0.76, 2],
  ]
  demonFigs.forEach(([label, s, i], idx) => {
    const cx = gx + 120 + idx * 232
    S.push(`<g transform="translate(${cx} ${demonBase}) scale(${s}) translate(-160 -88)">${figure(demonCyc, { demon: true, seed: i + 2, action: idx === 2, gesture: idx === 2 })}</g>`)
    S.push(text(cx, demonBase + 4, label, { size: 7.8, weight: 700, fill: '#8A9099', anchor: 'middle', tracking: 1.6, family: MONO }))
  })
  S.push(line(gx + 700, dy + 30, gx + 700, dy + dh - 10, '#3A3F47', 1, 'opacity="0"'))

  // quote panel
  const qx = gx + 520
  S.push(text(qx, dy + 66, 'DESIGN INTENT', { size: 8.6, weight: 700, fill: c.neon, tracking: 1.8, family: MONO }))
  S.push(para(qx, dy + 84, c.quote, { size: 9.6, width: gw - 534, fill: '#A9A6A0', lineHeight: 1.5, maxLines: 5 }))
  S.push(text(qx, dy + 160, 'DEMON FORM TOKENS', { size: 8.6, weight: 700, fill: '#6A7079', tracking: 1.8, family: MONO }))
  ;[
    ['Body', c.demon.body],
    ['Limbs / talons', c.demon.limbs],
    ['Wings', c.demon.wing],
    ['Eye glow', c.demon.eye],
  ].forEach(([label, hex], i) => {
    const yy = dy + 178 + i * 18
    S.push(chip(qx, yy, hex, 11))
    S.push(text(qx + 18, yy - 2, label, { size: 8.4, fill: '#888E96' }))
    S.push(text(gx + gw - 12, yy - 2, hex.toUpperCase(), { size: 8, fill: '#6A7079', anchor: 'end', family: MONO }))
  })

  // ---- demon palette + keys panel ---------------------------------
  S.push(rect(dx, dy, dw, dh, `fill="#FFFFFF" stroke="${ink.text}" stroke-width="1.4"`))
  S.push(swatchTable(dx + 8, dy + 8, (dw - 24) / 2, c.palette.demon, 'DEMON FORM SWATCH', { dark: true, max: 10 }))
  const kx = dx + 8 + (dw - 24) / 2 + 8
  S.push(text(kx, dy + 22, 'DESIGN KEYS', { size: 9, weight: 700, fill: ink.faint, tracking: 1.8, family: MONO }))
  S.push(line(kx, dy + 28, dx + dw - 8, dy + 28, ink.text, 1.2))
  let ky = dy + 46
  c.designKeys.forEach((key, i) => {
    S.push(text(kx, ky, String(i + 1).padStart(2, '0'), { size: 8.4, weight: 700, fill: ink.ruleDark, family: MONO }))
    S.push(para(kx + 18, ky, key, { size: 8.4, width: dx + dw - kx - 26, fill: ink.muted, lineHeight: 1.4, maxLines: 3 }))
    ky += key.length > 95 ? 44 : 36
  })

  S.push(footer(c, page))
  return S.join('')
}

/* simplified helpers for alternative views (structure, not turn-around) */

function figureSide(cyc, seed) {
  const S = [wings(cyc)]
  if (!cyc.noCape) {
    S.push(`<path d="M160 90 L250 108 Q262 250 240 474 L160 430 Q70 300 72 120 Z" fill="${cyc.cape}" stroke="${mix(cyc.cape, '#000000', 0.25)}"/>`)
    S.push(`<path d="M160 90 L250 108 Q262 250 240 474 L160 430 Q70 300 72 120 Z" fill="url(#gShade)" opacity="0.5"/>`)
  }
  S.push(`<path d="M120 406 Q100 416 96 426 L146 426 Q148 414 134 404 Z" fill="${mix(cyc.boots, '#000000', 0.2)}"/>`)
  S.push(leg({ dx: 31, mirror: false, top: 258, fill: cyc.body, boot: cyc.boots, bootKind: cyc.bootKind, talon: false }))
  S.push(leg({ dx: 31, mirror: true, top: 258, fill: cyc.body, boot: cyc.boots, bootKind: cyc.bootKind, talon: false }))
  S.push(`<path d="${BODY}" fill="${cyc.body}" transform="translate(-6 0)"/>`)
  S.push(`<path d="M126 96 L132 64 L158 62 L174 96" fill="none" stroke="${cyc.trim}" stroke-width="2.2" transform="translate(-6 0)"/>`)
  if (cyc.belt) S.push(`<path d="M128 96 H180 V103 H128 Z" fill="${cyc.belt}"/>`)
  S.push(`<g fill="${cyc.bodysuit}">${arm({ dx: 37, dy: 36, mirror: false, fill: cyc.body, hand: cyc.glove, seam: null, talon: false }).markup}</g>`)
  S.push(`<g fill="${mix(cyc.body, '#000000', 0.2)}">${arm({ dx: 37, dy: 40, mirror: true, fill: cyc.body, hand: mix(cyc.glove, '#000000', 0.2), seam: null, talon: false }).markup}</g>`)
  S.push(head({ cyc, neck: 86, demon: false }))
  return S.join('')
}

function figureProfile(cyc) {
  const S = [wings(cyc)]
  S.push(`<path d="M118 406 Q96 416 92 426 L142 426 Q144 414 132 404 Z" fill="${cyc.boots}"/>`)
  S.push(`<path d="M194 406 Q216 416 220 426 L170 426 Q168 414 180 404 Z" fill="${mix(cyc.boots, '#000000', 0.15)}"/>`)
  S.push(leg({ dx: 22, mirror: true, top: 258, fill: cyc.body, boot: cyc.boots, bootKind: cyc.bootKind, talon: false }))
  S.push(leg({ dx: 42, mirror: false, top: 258, fill: mix(cyc.body, '#000000', 0.1), boot: cyc.boots, bootKind: cyc.bootKind, talon: false }))
  S.push(`<path d="M146 98 C138 72 134 46 142 30 L154 34 L160 30 L176 34 L186 32 C190 56 184 84 176 98 Z" fill="${cyc.body}"/>`)
  S.push(`<path d="M150 62 L164 62" stroke="${cyc.trim}" stroke-width="2.4"/>`)
  S.push(`<path d="M150 96 H174 V103 H150 Z" fill="${cyc.belt}"/>`)
  S.push(`<g fill="${cyc.bodysuit}">${arm({ dx: 18, dy: 36, mirror: false, fill: cyc.body, hand: cyc.glove, seam: null, talon: false }).markup}</g>`)
  S.push(`<g transform="translate(160 86) scale(0.8)"><path d="${geometry.head.helmet}" fill="${cyc.helmet}"/><path d="M30 -18 C46 -16 60 -10 64 -2 C50 -2 36 -4 24 -8 Z" fill="${cyc.beak}"/><path d="M-2 -30 C-10 -34 -14 -26 -8 -22 C-2 -20 2 -24 -2 -30 Z" fill="${cyc.helmetDark}"/><path d="M10 -22 C22 -26 32 -20 31 -10 C30 -2 19 0 11 -6 Z" fill="${cyc.beak}" opacity="0.9"/><ellipse cx="21" cy="-12" rx="4.4" ry="3" fill="url(#gLens)"/></g>`)
  return S.join('')
}

/* ------------------------------------------------------------------ */
/* 2. open / descriptive sheet (allies & Galactor without locked pal.) */
/* ------------------------------------------------------------------ */

export function renderOpen(c, { page }) {
  const accent = c.neon || '#E5B83B'
  const S = [DEFS(accent)]
  S.push(rect(0, 0, W, H, `fill="${ink.paper}"`), rect(0, 0, W, H, `fill="url(#gGrid)"`), header(c, c.lockLabel || 'OPEN'))

  const look = c.look
  const placeholder = {
    body: '#C4BCAE',
    second: '#B2AA9B',
    trim: accent,
    shoulder: null,
    cape: '#D9D2C4',
    capeInterior: mix(accent, '#FFFFFF', 0.55),
    belt: '#8F8779',
    boots: '#6A6359',
    glove: '#6A6359',
    helmet: '#7A7468',
    helmetDark: '#5A544A',
    beak: accent,
    collar: null,
    bootKind: 'boot',
    legPattern: null,
    emblem: accent,
    wing: '#D9D2C4',
    wingInterior: mix(accent, '#000000', 0.2),
  }

  // ---- left concept plate -----------------------------------------
  const gx = M
  const gw = 856
  S.push(rect(gx, 134, gw, 600, `fill="#ECE8DF" stroke="${ink.text}" stroke-width="1.4"`))
  S.push(barLabel(gx, 134, gw, 'PLATE A — CONCEPT ILLUSTRATION', 'UNLOCKED PALETTE', { fill: ink.text }))
  S.push(rect(gx, 158, gw, 576, `fill="url(#gWash)"`))

  // dashed scaffold silhouette + the actual concept figure
  S.push(`<g opacity="0.5">` +
    `<path d="M${gx + 380} 300 m-52 -58 a52 58 0 1 1 104 0 a52 58 0 1 1 -104 0" fill="none" stroke="${ink.ruleDark}" stroke-dasharray="4 5"/>` +
    `<path d="M${gx + 380} 358 Q${gx + 350} 428 ${gx + 356} 604 M${gx + 380} 358 Q${gx + 410} 428 ${gx + 404} 604" fill="none" stroke="${ink.ruleDark}" stroke-dasharray="4 5"/>` +
    `</g>`)

  S.push(`<g transform="translate(${gx + 300} 628) scale(1.18) translate(-160 -88)">${figure(placeholder, { seed: 2 })}</g>`)

  // garment separation callouts
  const callout = (cx, cy, tx, ty, label, row) => {
    const g = []
    g.push(line(cx, cy, tx, ty, ink.text, 0.9))
    g.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="2.6" fill="${ink.text}"/>`)
    const hex = row && row[2]
    g.push(rect(tx, ty - 26, 206, 46, `fill="#FFFFFF" stroke="${ink.rule}"`))
    g.push(chip(tx + 8, ty - 4, hex))
    g.push(text(tx + 26, ty - 9, label, { size: 8.8, weight: 700, fill: ink.text, family: MONO, tracking: 0.4 }))
    g.push(text(tx + 198, ty - 9, hex ? hex.toUpperCase() : 'DESCRIPTIVE', { size: 8, fill: ink.faint, anchor: 'end', family: MONO }))
    return g.join('')
  }
  const first = (group, i) => (c.palette[group] || [])[i]
  S.push(callout(gx + 300, 520, gx + 470, 470, 'HEAD / FACE', first('style', 1) || first('wardrobe', 0)))
  S.push(callout(gx + 300, 560, gx + 470, 540, 'TORSO / GARMENT', first('wardrobe', 1) || first('style', 3)))
  S.push(callout(gx + 300, 610, gx + 470, 614, 'UTILITY', first('wardrobe', 2) || first('style', 6)))
  S.push(text(gx + 16, 190, 'FRONT · CONCEPT VIEW', { size: 8.6, weight: 700, fill: ink.faint, tracking: 1.8, family: MONO }))
  S.push(text(gx + 16, 232, c.name, { size: 26, weight: 700, family: SERIF }))
  S.push(text(gx + 16, 252, c.bird, { size: 10.4, fill: ink.muted }))
  S.push(text(gx + 16, 696, 'UNLOCKED PALETTE — scoring schematic, not final colour', { size: 8.6, weight: 700, fill: '#8A6D1B', letter_spacing: 1.4 }))
  S.push(para(gx + 16, 712, c.silhouette, { size: 8.8, width: gw - 32, fill: ink.muted, lineHeight: 1.4, maxLines: 2 }))

  // ---- right column ----------------------------------------------
  const rx = gx + gw + 18
  const rw = W - M - rx
  S.push(rect(rx, 134, rw, 600, `fill="#FFFFFF" stroke="${ink.text}" stroke-width="1.4"`))
  S.push(barLabel(rx, 134, rw, 'STATUS & KEYS', 'OPEN'))
  S.push(text(rx + 10, 182, 'PALETTE LOCK', { size: 8.8, weight: 700, fill: ink.faint, tracking: 1.6, family: MONO }))
  S.push(rect(rx + 10, 190, rw - 20, 0, ''))

  // status stamp
  const stampFill = c.lockLabel === 'PARTIAL' ? '#B8891F' : c.openPlate ? '#8F8779' : '#5E6B45'
  S.push(rect(rx + 10, 194, rw - 20, 34, `fill="${stampFill}"`))
  S.push(text(rx + 18, 216, c.lock, { size: 11, weight: 700, fill: '#F7F5F0' }))
  S.push(para(rx + 10, 244, 'Hex values for these states are not locked in the Edition 5.0 source. The sheet states the descriptive lock rather than inventing merch hexes; final art pass assigns values.', { size: 8.2, width: rw - 20, fill: ink.muted, lineHeight: 1.4, maxLines: 4 }))

  let gy = 306
  S.push(text(rx + 10, gy, 'DESIGN KEYS', { size: 8.8, weight: 700, fill: ink.faint, tracking: 1.6, family: MONO }))
  S.push(line(rx + 10, gy + 6, rx + rw - 10, gy + 6, ink.text, 1.1))
  gy += 24
  c.designKeys.forEach((key, i) => {
    S.push(text(rx + 10, gy, `0${i + 1}`, { size: 8.2, weight: 700, fill: ink.ruleDark, family: MONO }))
    S.push(para(rx + 28, gy, key, { size: 8.4, width: rw - 38, fill: ink.muted, lineHeight: 1.4, maxLines: 3 }))
    gy += key.length > 90 ? 46 : 36
  })

  // quote
  S.push(text(rx + 10, gy + 34, '“', { size: 24, weight: 700, fill: ink.ruleDark, family: SERIF }))
  S.push(para(rx + 10, gy + 56, c.quote, { size: 9, width: rw - 20, fill: ink.muted, maxLines: 3 }))

  // ---- palette / costume breakdown cards -------------------------
  const groups = Object.entries(c.palette || {})
  const cardY = 750
  const cardH = 146
  const cardW = (W - M * 2 - 16 * 3) / 4
  groups.slice(0, 4).forEach(([group, rows], i) => {
    const x = M + i * (cardW + 16)
    const titles = { style: 'MASK / SUIT', wardrobe: 'WARDROBE', human: 'HUMAN', past: 'FLASHBACK', cycle: 'CYCLE', architecture: 'FORK / PALETTE', styleResolvesTo: '' }
    S.push(swatchTable(x, cardY, cardW, rows, titles[group] || group.toUpperCase(), { max: 5 }))
  })

  S.push(footer(c, page))
  return S.join('')
}

/* ------------------------------------------------------------------ */
/* 3. machine schematic                                                */
/* ------------------------------------------------------------------ */

export function renderMachine(c, { page }) {
  const S = [DEFS('#FF1A2E')]
  S.push(rect(0, 0, W, H, `fill="${ink.paper}"`), rect(0, 0, W, H, `fill="url(#gGrid)"`), header(c, 'ABSTRACT'))

  const bx = M
  const bw = 856
  S.push(rect(bx, 134, bw, 600, `fill="#0B0D11" stroke="${ink.text}" stroke-width="1.4"`))
  S.push(barLabel(bx, 134, bw, 'PLATE A — FORTRESS LOGIC · 2D SCHEMATIC', 'X → ZED', { fill: '#0B0D11', color: '#FF1A2E', sub: '#8A9099' }))
  S.push(text(bx + 16, 182, 'ONE INTELLIGENCE, TWO REGIMES', { size: 9, weight: 700, fill: '#8A9099', tracking: 2, family: MONO }))

  const apexX = bx + bw / 2
  const apexY = 240
  const tiers = [
    { w: 660, y: 520, label: 'DISPOSABLE-LABOUR BASE', fill: '#16181D' },
    { w: 520, y: 420, label: 'STRIKERS & TROOPS', fill: '#1F2126' },
    { w: 380, y: 336, label: 'MECHA COMMAND', fill: '#2A2D33' },
    { w: 250, y: 268, label: 'SUB-LEADERS', fill: '#3A3F47' },
    { w: 130, y: 214, label: 'COMMAND POINT', fill: '#4A4F57' },
  ]
  tiers.forEach((t) => {
    const x = apexX - t.w / 2
    S.push(`<path d="M${n(x)} ${n(t.y)} L${n(x + t.w)} ${n(t.y)} L${n(x + t.w - 26)} ${n(t.y + 46)} L${n(x + 26)} ${n(t.y + 46)} Z" fill="${t.fill}" stroke="#5A6069" stroke-width="0.8"/>`)
    S.push(text(x + t.w - 12, t.y + 20, t.label, { size: 7.6, weight: 700, fill: '#A9A6A0', anchor: 'end', tracking: 1.2, family: MONO }))
  })
  S.push(`<circle cx="${n(apexX)}" cy="${n(apexY)}" r="78" fill="none" stroke="#FF1A2E" stroke-width="0.9" stroke-dasharray="3 6"/>`)
  S.push(`<circle cx="${n(apexX)}" cy="${n(apexY)}" r="30" fill="none" stroke="#FF1A2E" stroke-width="1.4"/>`)
  S.push(`<circle cx="${n(apexX)}" cy="${n(apexY)}" r="10" fill="#FF1A2E"/>`)
  S.push(text(apexX, apexY + 5, 'Z', { size: 14, weight: 700, fill: '#F5F6F8', anchor: 'middle', family: SERIF }))
  S.push(text(apexX + 96, apexY - 24, 'X — MUTABLE AI', { size: 7.8, fill: '#8A9099', family: MONO }))
  S.push(text(apexX + 96, apexY - 12, 'no stable human face', { size: 7.8, fill: '#5A6069', family: MONO }))

  S.push(line(bx + 20, 582, bx + bw - 20, 582, '#FF1A2E', 1))
  S.push(text(apexX, 604, 'PYRAMID FORTRESS — FROM LABOUR BASE TO A SINGLE COMMAND POINT', { size: 8, fill: '#8A9099', anchor: 'middle', tracking: 1.4, family: MONO }))
  S.push(para(bx + 16, 636, c.quote, { size: 10, width: bw - 32, fill: '#A9A6A0', maxLines: 2, lineHeight: 1.5 }))

  const rx = bx + bw + 18
  const rw = W - M - rx
  S.push(rect(rx, 134, rw, 600, `fill="#FFFFFF" stroke="${ink.text}" stroke-width="1.4"`))
  S.push(barLabel(rx, 134, rw, 'DOCTRINE & KEYS', 'ABSTRACT'))
  S.push(text(rx + 10, 180, 'TWO FALL POINTS', { size: 8.8, weight: 700, fill: ink.faint, tracking: 1.6, family: MONO }))
  ;[
    ['Movie 2', 'X’s core destroyed'],
    ['Movie 2 → 3', 'Red fragment survives → Zed'],
    ['Fighter', 'Final destruction at Solaris'],
  ].forEach(([when, what], i) => {
    const y = 204 + i * 44
    S.push(rect(rx + 10, y - 2, 4, 30, `fill="#FF1A2E"`))
    S.push(text(rx + 22, y + 8, when, { size: 9.6, weight: 700, fill: ink.text, family: SERIF }))
    S.push(text(rx + 22, y + 22, what, { size: 9, fill: ink.muted }))
  })

  let gy = 360
  S.push(text(rx + 10, gy, 'DESIGN KEYS', { size: 8.8, weight: 700, fill: ink.faint, tracking: 1.6, family: MONO }))
  S.push(line(rx + 10, gy + 6, rx + rw - 10, gy + 6, ink.text, 1.1))
  gy += 24
  c.designKeys.forEach((k, i) => {
    S.push(text(rx + 10, gy, `0${i + 1}`, { size: 8.2, weight: 700, fill: ink.ruleDark, family: MONO }))
    S.push(para(rx + 28, gy, k, { size: 8.4, width: rw - 38, fill: ink.muted, lineHeight: 1.4, maxLines: 3 }))
    gy += k.length > 90 ? 46 : 36
  })

  const cardY = 750
  const cardW = (W - M * 2 - 32) / 2
  S.push(swatchTable(M, cardY, cardW, c.palette.fortress, 'FORTRESS LOGIC', { dark: true }))
  S.push(rect(M + cardW + 32, cardY, cardW, 148, `fill="#0B0D11" stroke="#000"`))
  S.push(barLabel(M + cardW + 32, cardY, cardW, 'DESIGN INTENT', '2D SCHEMATIC', { fill: '#0B0D11', color: '#FF1A2E', sub: '#8A9099' }))
  S.push(para(M + cardW + 42, cardY + 48, 'The pyramid is architecture, anatomy and doctrine in one form. Ideological defeat must follow military defeat in the end state; the fragment is the ideology, not the machine.', { size: 9.4, width: cardW - 20, fill: '#A9A6A0', lineHeight: 1.5, maxLines: 4 }))
  ;[
    ['Disposable-labour base', '#9EF01A'],
  ].forEach(() => {})

  S.push(footer(c, page))
  return S.join('')
}

/* ------------------------------------------------------------------ */
/* 4. index / cover                                                    */
/* ------------------------------------------------------------------ */

export function renderIndex({ operatives, allies, galactor, supporting, anchors, codex }) {
  const S = [DEFS('#E5B83B')]
  S.push(rect(0, 0, W, H, `fill="${ink.paper}"`))

  S.push(rect(0, 0, 480, H, `fill="${ink.text}"`), rect(0, 0, 480, 6, `fill="#E5B83B"`))
  S.push(text(M, 62, 'SCIENCE NINJA TEAM', { size: 11, weight: 700, fill: '#E5B83B', tracking: 4.2, family: MONO }))
  S.push(text(M, 132, 'GATCHAMAN', { size: 64, weight: 700, fill: '#F7F5F0', family: SERIF }))
  S.push(text(M, 166, 'Character Sheets Compendium', { size: 19, fill: '#F7F5F0', family: SERIF }))
  S.push(text(M, 194, 'PRODUCTION DESIGN SHEET SET · EDITION 5.0', { size: 9.6, weight: 700, fill: '#A9A6A0', tracking: 2.4, family: MONO }))
  S.push(text(M, 212, 'VOLUME II · ILLUSTRATED SHEETS', { size: 9.6, fill: '#A9A6A0', tracking: 2.4, family: MONO }))

  // five silhouettes
  const demo = {
    body: '#2A2E36',
    second: '#3A3F47',
    trim: '#5A6069',
    shoulder: null,
    cape: '#232830',
    capeInterior: '#5A6069',
    belt: '#5A6069',
    boots: '#3A3F47',
    glove: '#3A3F47',
    helmet: '#3A3F47',
    helmetDark: '#1E2128',
    beak: '#5A6069',
    bootKind: 'armor',
    wing: '#232830',
    wingInterior: '#5A6069',
  }
  operatives.forEach((c, i) => {
    S.push(
      `<g transform="translate(${M + 44 + i * 76} 300) scale(0.36) translate(-160 -88)">${figure({ ...demo, eyeMark: c.neon, beak: c.neon }, { seed: i })}</g>`
    )
    S.push(text(M + 44 + i * 76, 392, c.id, { size: 8.4, weight: 700, fill: '#A9A6A0', anchor: 'middle', tracking: 1.4, family: MONO }))
    S.push(rect(M + 30 + i * 76, 402, 28, 3, `fill="${c.neon}"`))
  })

  S.push(text(M, 452, 'NEON EYE CODEX', { size: 9, weight: 700, fill: '#A9A6A0', tracking: 2.2, family: MONO }))
  codex.forEach(([op, hue, hex], i) => {
    const y = 476 + i * 40
    S.push(rect(M, y - 4, 34, 6, `fill="${hex}"`))
    S.push(text(M + 46, y + 4, op, { size: 10.6, weight: 600, fill: '#F7F5F0' }))
    S.push(text(M + 46, y + 17, `${hue} · ${hex.toUpperCase()}`, { size: 8.4, fill: '#A9A6A0', family: MONO }))
  })

  S.push(text(M, 712, 'CONTINUITY ANCHORS', { size: 9, weight: 700, fill: '#A9A6A0', tracking: 2.2, family: MONO }))
  let ay = 734
  anchors.forEach(([k, v]) => {
    S.push(text(M, ay, k, { size: 9.2, weight: 700, fill: '#E5B83B' }))
    S.push(para(M, ay + 12, v, { size: 8.2, width: 400, fill: '#A9A6A0', lineHeight: 1.4, maxLines: 2 }))
    ay += 38
  })

  S.push(text(M, 936, '© Science Ninja Team Gatchaman — production sheets · Volume II, Edition 5.0', { size: 8, fill: '#6E6B66', family: MONO }))

  // roster
  const rx = 524
  const rw = W - M - rx
  S.push(text(rx, 62, 'SHEET INDEX', { size: 9, weight: 700, fill: ink.faint, tracking: 2, family: MONO }))
  S.push(text(rx, 92, 'Twenty principal dossiers · one supporting registry · four appendices', { size: 15, family: SERIF }))
  S.push(line(rx, 106, rx + rw, 106, ink.text, 1.4))

  let ry = 128
  const section = (title) => {
    S.push(text(rx, ry, title, { size: 8.4, weight: 700, fill: ink.text, tracking: 2, family: MONO }))
    ry += 8
    S.push(line(rx, ry, rx + rw, ry, ink.ruleDark, 0.8))
    ry += 17
  }
  const row = ([id, name, note, accent]) => {
    if (accent) S.push(rect(rx - 9, ry - 10, 4, 14, `fill="${accent}"`))
    else S.push(rect(rx - 9, ry - 10, 4, 14, `fill="${ink.rule}"`))
    S.push(text(rx, ry, id, { size: 8.4, weight: 700, fill: ink.faint, family: MONO }))
    S.push(text(rx + 62, ry + 1, name, { size: 11.4, weight: 650, fill: ink.text }))
    S.push(text(rx + 372, ry + 1, note, { size: 9, fill: ink.muted, anchor: 'end' }))
    S.push(line(rx, ry + 6, rx + rw, ry + 6, ink.rule, 0.5))
    ry += 22
  }

  section('PART I — THE FIVE WINGS')
  operatives.forEach((c) => row([c.id, c.name, `${c.styleName} · ${c.neonName}`, c.neon]))
  ry += 8
  section('PART II — INTERIM G-3, ALLIES & MENTORS')
  allies.forEach((c) => row([c.id, c.name, c.styleName]))
  ry += 8
  section('PART III — GALACTOR & THE FALLEN HOUSES')
  galactor.forEach((c) => row([c.id, c.name, c.styleName]))
  ry += 8
  section('PART IV — SUPPORTING CAST REGISTRY')
  for (let i = 0; i < supporting.length; i += 2) {
    const a = supporting[i]
    const b = supporting[i + 1]
    S.push(text(rx, ry, `• ${a[0]}`, { size: 8.6, fill: ink.muted }))
    if (b) S.push(text(rx + 300, ry, `• ${b[0]}`, { size: 8.6, fill: ink.muted }))
    ry += 14
  }
  ry += 6
  S.push(para(rx, ry, 'Each registry entry is canonical and load-bearing in at least one chapter. Keep them in background boards, crowd scenes and logistics frames — the world the five wings save is made of these people.', { size: 8.4, width: rw, fill: ink.faint, lineHeight: 1.45, maxLines: 3 }))

  S.push(line(M, 946, W - M, 946, ink.ruleDark, 1))
  S.push(text(rx, 968, 'APPENDICES — NEON EYE CODEX · RELATIONSHIP WEB · CONTINUITY ANCHORS · PALETTE-LOCK STATUS', { size: 8, weight: 700, fill: ink.faint, tracking: 1.3, family: MONO }))
  return S.join('')
}

export function svg(content, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:auto;max-width:100%" role="img" aria-labelledby="title"><title id="title">${esc(title)}</title>${content}</svg>`
}
