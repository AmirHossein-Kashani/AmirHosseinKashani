import { useEffect, useRef, useState } from 'react'
import SectionHeader from './SectionHeader'
import {
  books,
  noteLangLabel,
  noteLangs,
  type Book,
  type NoteBlock,
  type NoteItem,
  type NoteLang,
} from '../data/books'
import { asset } from '../utils/asset'

function Item({ item }: { item: NoteItem }) {
  if (typeof item === 'string') return <>{item}</>
  return (
    <>
      <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
        {item.label}:
      </strong>{' '}
      {item.text}
    </>
  )
}

function Block({ block, lang }: { block: NoteBlock; lang: NoteLang }) {
  if (block.kind === 'text') return <p>{block.text}</p>

  const items = block.items.map((item, i) => (
    <li key={i} className="ps-1">
      <Item item={item} />
    </li>
  ))

  if (block.kind === 'steps') {
    return (
      <ol
        className="space-y-2 ps-5 marker:font-semibold marker:text-accent"
        style={{ listStyleType: lang === 'fa' ? 'persian' : 'decimal' }}
      >
        {items}
      </ol>
    )
  }
  return <ul className="list-disc space-y-2 ps-5 marker:text-accent">{items}</ul>
}

function BookCard({
  book,
  isOpen,
  onToggle,
}: {
  book: Book
  isOpen: boolean
  onToggle: () => void
}) {
  const langs = noteLangs(book)
  const hasNotes = langs.length > 0

  const body = (
    <>
      <div
        className={`relative aspect-[2/3] overflow-hidden rounded-xl border bg-neutral-100 shadow-lg shadow-black/10 transition duration-300 dark:bg-neutral-900 dark:shadow-black/40 ${
          isOpen
            ? 'border-accent ring-2 ring-accent/40'
            : 'border-neutral-200 dark:border-neutral-800'
        } ${hasNotes ? 'group-hover:-translate-y-1 group-hover:border-accent/70' : ''}`}
      >
        <img
          src={asset(book.cover)}
          alt={`Cover of ${book.title}`}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
      <h3 className="mt-4 text-sm leading-snug font-semibold text-neutral-900 dark:text-neutral-100">
        {book.title}
      </h3>
      <p className="mt-1 text-xs text-neutral-500">{book.author}</p>
      {hasNotes && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent">
            {isOpen ? 'Hide notes' : 'Read notes'}
            <span aria-hidden>{isOpen ? '↑' : '↓'}</span>
          </span>
          {langs.map((lang) => (
            <span
              key={lang}
              className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-neutral-600 uppercase dark:bg-neutral-800/70 dark:text-neutral-400"
            >
              {lang}
            </span>
          ))}
        </p>
      )}
    </>
  )

  if (!hasNotes) return <div>{body}</div>

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      aria-controls="reading-notes"
      className="group block w-full cursor-pointer rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      {body}
    </button>
  )
}

function Reading() {
  const [openId, setOpenId] = useState<string | null>(null)
  const [lang, setLang] = useState<NoteLang>('en')
  const panelRef = useRef<HTMLDivElement>(null)

  const open = books.find((b) => b.id === openId) ?? null
  const langs = open ? noteLangs(open) : []
  // English is the default; fall back to whatever language the notes exist in.
  const shown = langs.includes(lang) ? lang : langs[0]
  const notes = open && shown ? open.notes?.[shown] : undefined
  const isFa = shown === 'fa'

  useEffect(() => {
    if (openId) panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [openId])

  const toggle = (book: Book) => {
    setLang('en')
    setOpenId((prev) => (prev === book.id ? null : book.id))
  }

  return (
    <section
      id="reading"
      className="border-t border-neutral-200/70 bg-neutral-50/60 py-20 md:py-28 dark:border-neutral-800/70 dark:bg-neutral-900/30"
    >
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeader
          eyebrow="Reading"
          title="Books on my shelf."
          subtitle="A running list of books I've read. Some come with my own notes — in English, with a Persian version where I wrote one."
        />

        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {books.map((book) => (
            <li key={book.id}>
              <BookCard
                book={book}
                isOpen={book.id === openId}
                onToggle={() => toggle(book)}
              />
            </li>
          ))}
        </ul>

        {open && notes && shown && (
          <div
            ref={panelRef}
            id="reading-notes"
            key={open.id}
            className="animate-fade-up mt-10 scroll-mt-24 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-6 py-3 dark:border-neutral-800">
              <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
                Reading notes
              </p>
              <div className="flex items-center gap-3">
                {langs.length > 1 && (
                  <div
                    role="group"
                    aria-label="Notes language"
                    className="inline-flex rounded-full border border-neutral-200 p-0.5 dark:border-neutral-700"
                  >
                    {langs.map((l) => (
                      <button
                        key={l}
                        type="button"
                        lang={l}
                        aria-pressed={l === shown}
                        onClick={() => setLang(l)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          l === shown
                            ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                            : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                        }`}
                      >
                        {noteLangLabel[l]}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setOpenId(null)}
                  className="text-xs text-neutral-500 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
                >
                  close
                </button>
              </div>
            </div>

            <div dir={isFa ? 'rtl' : 'ltr'} lang={shown} className="p-6 md:p-8">
              <h3 className="text-xl leading-snug font-semibold text-neutral-900 md:text-2xl dark:text-neutral-100">
                {notes.title}
              </h3>
              <p className="mt-1 text-sm text-neutral-500">{notes.byline}</p>

              <div className="mt-6 gap-5 md:columns-2">
                {notes.sections.map((section, i) => (
                  <section
                    key={section.heading}
                    className="mb-5 break-inside-avoid rounded-xl border border-neutral-200 bg-neutral-50/60 p-5 dark:border-neutral-800 dark:bg-neutral-950/40"
                  >
                    <h4 className="flex items-baseline gap-2.5 text-base font-semibold text-neutral-900 dark:text-neutral-100">
                      <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-accent-soft px-1 text-xs font-semibold text-accent">
                        {(i + 1).toLocaleString(isFa ? 'fa-IR' : 'en-US')}
                      </span>
                      {section.heading}
                    </h4>
                    <div
                      className={`mt-3 space-y-3 text-sm text-neutral-600 dark:text-neutral-400 ${
                        isFa ? 'leading-loose' : 'leading-relaxed'
                      }`}
                    >
                      {section.blocks.map((block, j) => (
                        <Block key={j} block={block} lang={shown} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default Reading
