import { useState } from 'react'
import { designSheets, sheetGroups, sheetSrc, sheetsPdf } from '../data/designSheets.js'
import { Badge, Icon } from './ui.jsx'

const lockTone = { LOCKED: 'green', PARTIAL: 'gold', OPEN: 'outline', ABSTRACT: 'outline', INDEX: 'outline' }

export default function SheetBrowser() {
  const [sheetSlug, setSheetSlug] = useState('ken')
  const sheet = designSheets.find((item) => item.slug === sheetSlug) || designSheets[1]

  return (
    <div className="sheetbrowser">
      <aside className="sheetbrowser__aside">
        <nav className="sheetbrowser__index" aria-label="Character design sheets">
        {sheetGroups.map((group) => (
          <div key={group.id} className="sheetbrowser__group">
            <p className="sheetbrowser__group-head">
              <span>{group.label}</span>
              <small>{group.note}</small>
            </p>
            <ul>
              {designSheets
                .filter((item) => item.group === group.id)
                .map((item) => (
                  <li key={item.slug}>
                    <button
                      type="button"
                      className={`sheetbrowser__item ${item.slug === sheet.slug ? 'is-active' : ''}`.trim()}
                      onClick={() => setSheetSlug(item.slug)}
                      aria-current={item.slug === sheet.slug ? 'true' : undefined}
                      style={{ '--eye': item.neon || '#E5B83B' }}
                    >
                      <span className="sheetbrowser__dot" aria-hidden="true" />
                      <span className="sheetbrowser__item-main">
                        <span className="sheetbrowser__id">{item.id}</span>
                        <span className="sheetbrowser__name">{item.name}</span>
                      </span>
                      <span className="sheetbrowser__lock">{item.lock}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        </nav>
        <a className="btn btn--primary sheetbrowser__pdf" href={sheetsPdf} download>
          Download the set · PDF
        </a>
        <p className="sheetbrowser__pdf-note">21 pages · A3 landscape · vector</p>
      </aside>

      <figure className="sheetbrowser__stage">
        <div className="sheetbrowser__frame">
          <img
            key={sheet.slug}
            className="sheetbrowser__image"
            src={sheetSrc(sheet)}
            alt={`${sheet.name} — ${sheet.title}, character design sheet`}
            width="1400"
            height="990"
          />
        </div>
        <figcaption className="sheetbrowser__caption">
          <span>
            <strong>Page {String(sheet.page).padStart(2, '0')}</strong> · {sheet.id} — {sheet.name} · {sheet.title}
          </span>
          <span className="sheetbrowser__caption-tools">
            <Badge tone={lockTone[sheet.lock] || 'outline'}>{sheet.lock}</Badge>
            <a className="text-link" href={sheetSrc(sheet)} target="_blank" rel="noopener noreferrer">
              Open full sheet
              <Icon name="external" />
            </a>
          </span>
        </figcaption>
      </figure>
    </div>
  )
}
