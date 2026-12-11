import { useState } from 'react'
import { characters, teams, neonEyeCodex } from '../data/characters.js'
import { PageHeader, Section, Card, Badge, Swatch, Icon } from '../components/ui.jsx'
import SheetBrowser from '../components/SheetBrowser.jsx'
import { sheetsGallery } from '../data/designSheets.js'

function CharacterPortrait({ character }) {
  const initial = character.name.replace(/^(Dr\.\s*)?/, '').charAt(0)
  return (
    <div
      className="portrait"
      style={{ '--suit': character.daylight, '--eye': character.neonEye, '--demon': character.demon }}
      aria-hidden="true"
    >
      <span className="portrait__halo" />
      <span className="portrait__wing portrait__wing--l" />
      <span className="portrait__wing portrait__wing--r" />
      <span className="portrait__visor" />
      <span className="portrait__initial">{initial}</span>
      <span className="portrait__slot">{character.slot}</span>
    </div>
  )
}

function CharacterSheet({ character }) {
  return (
    <article className="dossier" id={character.slug} aria-labelledby={`char-${character.slug}`}>
      <div className="dossier__head">
        <CharacterPortrait character={character} />
        <div className="dossier__head-copy">
          <p className="eyebrow">
            {character.slot} · {character.title}
          </p>
          <h2 id={`char-${character.slug}`}>{character.name}</h2>
          <p className="dossier__role">{character.role}</p>
          <ul className="dossier__chips">
            <li>
              <Badge tone="outline">Registered: {character.registeredName}</Badge>
            </li>
            <li>
              <Badge tone="outline">Age: {character.age}</Badge>
            </li>
            <li>
              <Badge tone="outline">Neon eye {character.neonEye.toUpperCase()}</Badge>
            </li>
          </ul>
        </div>
      </div>

      <div className="dossier__grid">
        <section className="dossier__block">
          <h3>Aliases & nicknames</h3>
          <ul className="tag-list">
            {character.aliases.map((alias) => (
              <li key={alias}>{alias}</li>
            ))}
          </ul>
        </section>

        <section className="dossier__block">
          <h3>Vital statistics</h3>
          <dl className="mini-facts">
            <div>
              <dt>Birthplace</dt>
              <dd>{character.birthplace}</dd>
            </div>
            <div>
              <dt>Nationality</dt>
              <dd>{character.nationality}</dd>
            </div>
            <div>
              <dt>Residence</dt>
              <dd>{character.residence}</dd>
            </div>
            <div>
              <dt>Occupation</dt>
              <dd>{character.occupation}</dd>
            </div>
            <div>
              <dt>Affiliation</dt>
              <dd>{character.affiliation}</dd>
            </div>
            <div>
              <dt>Aspiration</dt>
              <dd>{character.aspiration}</dd>
            </div>
          </dl>
        </section>

        <section className="dossier__block dossier__block--wide">
          <h3>Nationality & background</h3>
          <p>{character.heritage}</p>
        </section>

        <section className="dossier__block">
          <h3>Personality & characteristics</h3>
          <p>{character.personality}</p>
        </section>

        <section className="dossier__block">
          <h3>Appearance & clothing</h3>
          <p>{character.appearance}</p>
        </section>

        <section className="dossier__block">
          <h3>Abilities, skills & special powers</h3>
          <ul className="bullet-list">
            {character.abilities.map((ability) => (
              <li key={ability}>{ability}</li>
            ))}
          </ul>
          {character.licenses.length > 0 && (
            <>
              <h4 className="minihead">Credentials & licences</h4>
              <p className="credential-line">{character.licenses.join(' · ')}</p>
            </>
          )}
        </section>

        <section className="dossier__block">
          <h3>Relationships</h3>
          <ul className="relationship-list">
            {character.relationships.map(([name, dynamic]) => (
              <li key={name}>
                <strong>{name}</strong>
                <span>{dynamic}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="dossier__block dossier__block--wide">
          <h3>Arcs by title</h3>
          <ol className="arc-strips">
            {character.arc.map(([title, beat]) => (
              <li key={title}>
                <span className="arc-strips__title">{title}</span>
                <span>{beat}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="dossier__block dossier__block--wide">
          <h3>Palette — daylight and Demon Form</h3>
          <div className="palette-cols">
            <div>
              <h4 className="minihead">Bird Style</h4>
              <ul className="swatch-list">
                {character.palette.daylight.map(([element, name, hex]) => (
                  <li key={`${element}-${hex}`}>
                    <span>
                      <strong>{element}</strong>
                      <small>{name}</small>
                    </span>
                    <Swatch hex={hex} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="minihead">Demon Form</h4>
              {character.palette.demon.length > 0 ? (
                <ul className="swatch-list">
                  {character.palette.demon.map(([element, name, hex]) => (
                    <li key={`${element}-${hex}`}>
                      <span>
                        <strong>{element}</strong>
                        <small>{name}</small>
                      </span>
                      <Swatch hex={hex} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No separate Demon Form in canon for this character.</p>
              )}
            </div>
          </div>
        </section>

        <section className="dossier__block dossier__block--wide voice-block">
          <h3>Voice cast & direction</h3>
          <dl className="mini-facts mini-facts--voice">
            <div>
              <dt>Japanese voice actor</dt>
              <dd>{character.voice.japanese}</dd>
            </div>
            <div>
              <dt>International voice actors</dt>
              <dd>{character.voice.international}</dd>
            </div>
          </dl>
          <p className="muted">
            <strong>Voice direction.</strong> {character.voice.direction}
          </p>
        </section>
      </div>
    </article>
  )
}

export default function CharactersPage() {
  const [team, setTeam] = useState('gatchaman')
  const [openSlug, setOpenSlug] = useState('ken')

  const visible = characters.filter((character) => character.team === team)

  function jumpTo(slug) {
    setOpenSlug(slug)
    window.requestAnimationFrame(() => {
      document.getElementById(slug)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function changeTeam(nextTeam) {
    setTeam(nextTeam)
    const first = characters.find((character) => character.team === nextTeam)
    if (first) setOpenSlug(first.slug)
  }

  return (
    <>
      <PageHeader
        eyebrow="Characters"
        title="Faces behind the masks"
        lead="Twenty production dossiers: identity, psychology, palettes, relationships, arcs, and voice direction. Pick a team, then open a dossier."
        accent="#FF1A2E"
      />

      <div className="charteam-bar">
        <div className="container">
          <div className="charteam-tabs" role="tablist" aria-label="Character groups">
            {teams.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={team === item.id}
                aria-controls="character-panel"
                className={`charteam-tabs__tab ${team === item.id ? 'is-active' : ''}`.trim()}
                onClick={() => changeTeam(item.id)}
              >
                <span>{item.label}</span>
                <small>{item.note}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <Section id="roster" tone="tint" className="charteam-panel">
        <div id="character-panel" role="tabpanel" aria-labelledby={`tab-${team}`}>
          <ul className="roster-card-grid">
            {visible.map((character) => (
              <li key={character.slug}>
                <button
                  type="button"
                  className="roster-card"
                  style={{ '--suit': character.daylight, '--eye': character.neonEye }}
                  onClick={() => jumpTo(character.slug)}
                >
                  <span className="roster-card__slot">{character.slot}</span>
                  <span className="roster-card__name">{character.name}</span>
                  <span className="roster-card__title">{character.title}</span>
                  <span className="roster-card__age">{character.age}</span>
                </button>
              </li>
            ))}
          </ul>

          <nav className="dossier-index" aria-label="Jump to dossier">
            {visible.map((character) => (
              <button
                key={character.slug}
                type="button"
                className={`dossier-index__pill ${openSlug === character.slug ? 'is-active' : ''}`.trim()}
                style={{ '--eye': character.neonEye }}
                onClick={() => jumpTo(character.slug)}
              >
                <span aria-hidden="true" />
                {character.name}
              </button>
            ))}
          </nav>

          {visible.map((character) => (
            <details
              key={character.slug}
              className="dossier-shell"
              id={`${character.slug}-shell`}
              open={openSlug === character.slug}
              onToggle={(event) => {
                if (event.currentTarget.open) setOpenSlug(character.slug)
              }}
            >
              <summary>
                <span className="dossier-shell__slot">{character.slot}</span>
                {character.name}
                <span className="dossier-shell__title">{character.title}</span>
              </summary>
              {openSlug === character.slug && <CharacterSheet character={character} />}
            </details>
          ))}
        </div>
      </Section>

      <Section id="neon-eye-codex" eyebrow="Neon Eye Codex" title="The only light in the night forms" tone="dark">
        <p className="lead">
          Color scripts reserve the neon-eye palette for moments of truth. When the audience sees neon, something
          irreversible is happening.
        </p>
        <ul className="neon-grid">
          {neonEyeCodex.map((entry) => (
            <li key={entry.hue} style={{ '--eye': entry.hex }}>
              <span className="neon-grid__eye" aria-hidden="true" />
              <p className="neon-grid__operative">{entry.operative}</p>
              <p className="neon-grid__hue">
                {entry.hue} <code>{entry.hex.toUpperCase()}</code>
              </p>
              <p className="neon-grid__register">{entry.register}</p>
            </li>
          ))}
        </ul>
        <Card className="codex-note">
          <h3>Palette discipline across media</h3>
          <p>
            Civilian outfits use muted real-world fabrics; Bird Styles use the daylight raptor palettes; Demon
            Forms use the nocturnal shadow palettes with their neon eyes. A derived design may extend a palette
            by tint or shade of a registered hex — never introduce an unregistered hue into canon costume.
          </p>
        </Card>
      </Section>

      <Section
        id="character-design-sheets"
        className="section--wide"
        eyebrow="Character design sheets"
        title="Turnarounds, head detail & palettes"
        lead="Twenty-one production design sheets drawn from the Edition 5.0 Compendium and the Color Palette Codex: orthographic front, back and profile turnarounds, helmet head detail, human and civilian swatches, and Demon Form lodestars. Locked palettes are rendered in exact hex; where the source leaves a palette open, the sheet states the lock instead of inventing colour."
      >
        <SheetBrowser />
        <p className="release-note">
          Sheets are vector (SVG) and stay sharp at any size. Download the full set as a 21-page, A3-landscape
          PDF with bookmarks from the button in the index, open a single plate with “Open full sheet”, or use{' '}
          <a className="text-link" href={sheetsGallery} target="_blank" rel="noopener noreferrer">
            the printable gallery
            <Icon name="external" />
          </a>{' '}
          to print each sheet.
        </p>
      </Section>
    </>
  )
}
