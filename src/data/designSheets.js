export const sheetGroups = [
  { id: 'operatives', label: 'The Five Wings', note: 'G-1 to G-5 · palette locked' },
  { id: 'allies', label: 'Interim G-3, Allies & Mentors', note: 'II-1 to II-9' },
  { id: 'galactor', label: 'Galactor & the Fallen Houses', note: 'III-1 to III-6' },
]

const base = '/design-sheets'

export const designSheets = [
  { id: 'INDEX', name: 'Sheet Index', title: 'Cover & roster', group: 'cover', slug: 'index', page: 1, lock: 'INDEX' },
  { id: 'G-1', name: 'Ken Hayabusa Fealcen', title: 'White Falcon', slug: 'ken', group: 'operatives', page: 2, neon: '#FF1A2E', lock: 'LOCKED' },
  { id: 'G-2', name: 'Jun Wasaka Shiratori', title: 'Blue Condor', slug: 'jun', group: 'operatives', page: 3, neon: '#00BFFF', lock: 'LOCKED' },
  { id: 'G-3', name: 'Joe Guaraguao Takano', title: 'Red Hawk', slug: 'joe', group: 'operatives', page: 4, neon: '#B829FF', lock: 'LOCKED' },
  { id: 'G-4', name: 'Ryu Washio Bundjil', title: 'Green Eagle', slug: 'ryu', group: 'operatives', page: 5, neon: '#39FF14', lock: 'LOCKED' },
  { id: 'G-5', name: 'Yan Shen Ping (Jinpei)', title: 'Yellow Owl', slug: 'jinpei', group: 'operatives', page: 6, neon: '#FFFF14', lock: 'LOCKED' },
  { id: 'II-1', name: 'George Asakura', title: 'Borrowed Hawk', slug: 'george', group: 'allies', page: 7, neon: '#B829FF', lock: 'LOCKED' },
  { id: 'II-2', name: 'Dr. Kozaburo Nambu', title: 'Lab coat / administrator', slug: 'nambu-kozaburo', group: 'allies', page: 8, neon: '#E5B83B', lock: 'OPEN' },
  { id: 'II-3', name: 'Dr. Senzaburo Nambu', title: 'Hospital register', slug: 'nambu-senzaburo', group: 'allies', page: 9, neon: '#E5B83B', lock: 'OPEN' },
  { id: 'II-4', name: 'Red Impulse', title: 'Veteran Blackbird suit', slug: 'red-impulse', group: 'allies', page: 10, neon: '#C81E2B', lock: 'OPEN' },
  { id: 'II-5', name: 'Yabane', title: 'Blackbird suit', slug: 'yabane', group: 'allies', page: 11, neon: '#2E7CF6', lock: 'LOCKED' },
  { id: 'II-6', name: 'Alan', title: 'Clerical / civilian', slug: 'alan', group: 'allies', page: 12, neon: '#5E2B7A', lock: 'LOCKED' },
  { id: 'II-7', name: 'Dr. Sylvie Pandora', title: 'Clinical / Hainan warmth', slug: 'sylvie', group: 'allies', page: 13, neon: '#B88B68', lock: 'OPEN' },
  { id: 'II-8', name: 'Domenico Pandora', title: "Deer's keeper", slug: 'domenico', group: 'allies', page: 14, neon: '#B88B68', lock: 'OPEN' },
  { id: 'II-9', name: 'Dr. Raphael Gomez', title: 'Field-medical register', slug: 'gomez', group: 'allies', page: 15, neon: '#B88B68', lock: 'OPEN' },
  { id: 'III-1', name: 'Leader X / Zed', title: 'Fortress logic', slug: 'leader-x', group: 'galactor', page: 16, neon: '#FF1A2E', lock: 'ABSTRACT' },
  { id: 'III-2', name: 'Berg Katse', title: 'Regalia', slug: 'berg-katse', group: 'galactor', page: 17, neon: '#D4AF37', lock: 'OPEN' },
  { id: 'III-3', name: 'Gel Sadra / Samantha', title: 'Puppet costume', slug: 'gel-sadra', group: 'galactor', page: 18, neon: '#B829FF', lock: 'OPEN' },
  { id: 'III-4', name: 'Count Erun Egobossler', title: "Stolen Count's dress", slug: 'erun', group: 'galactor', page: 19, neon: '#7A141A', lock: 'OPEN' },
  { id: 'III-5', name: 'Stella Katse', title: 'Two-tone gown', slug: 'stella', group: 'galactor', page: 20, neon: '#FFF0ED', lock: 'PARTIAL' },
  { id: 'III-6', name: 'Slyvia Egobossler', title: 'Two wardrobes', slug: 'slyvia', group: 'galactor', page: 21, neon: '#00BFFF', lock: 'OPEN' },
]

export function sheetSrc(sheet) {
  return `${base}/${sheet.slug}.svg`
}

export function sheetHref(sheet) {
  return `${base}/${sheet.slug}.svg`
}

export const sheetsPdf = `${base}/Gatchaman-Character-Design-Sheets-E5.0.pdf`
export const sheetsGallery = `${base}/gallery.html`
