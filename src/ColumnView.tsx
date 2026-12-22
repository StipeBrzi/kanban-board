import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState } from 'react'
import type { Card, Column } from './board'

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function dueText(due: string, finished: boolean) {
  const date = new Date(`${due}T00:00`)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  const day = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: sameYear ? undefined : 'numeric',
  })
  if (finished) return `Due ${day}`
  if (due === today()) return 'Due today'
  return due < today() ? `Overdue since ${day}` : `Due ${day}`
}

export function CardFace({ card, finished }: { card: Card; finished: boolean }) {
  const urgent = !finished && card.due !== '' && card.due <= today()
  return (
    <>
      <span className="card-title">{card.title}</span>
      {card.notes && <span className="card-notes">{card.notes}</span>}
      {card.due && <span className={urgent ? 'due urgent' : 'due'}>{dueText(card.due, finished)}</span>}
    </>
  )
}

function CardView({ card, finished, onOpen }: { card: Card; finished: boolean; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={isDragging ? 'card placeholder' : 'card'}
      data-color={card.color}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !isDragging) {
          e.preventDefault()
          onOpen()
        } else listeners?.onKeyDown?.(e)
      }}
    >
      <CardFace card={card} finished={finished} />
    </div>
  )
}

function AddCard({ columnName, onAdd }: { columnName: string; onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const add = () => {
    if (title.trim()) onAdd(title.trim())
    setTitle('')
  }
  if (!open)
    return (
      <button className="quiet add-card" aria-label={`Add card to ${columnName}`} onClick={() => setOpen(true)}>
        Add card
      </button>
    )
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        add()
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return
        // Clicking away keeps what was typed instead of discarding it.
        add()
        setOpen(false)
      }}
    >
      <textarea
        autoFocus
        rows={2}
        aria-label="Card title"
        placeholder="What needs doing?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Enter') {
            e.preventDefault()
            add()
          }
          if (e.key === 'Escape') {
            setTitle('')
            setOpen(false)
          }
        }}
      />
      <button>Add card</button>
    </form>
  )
}

export function ColumnView(props: {
  column: Column
  /** A dragged card would land here. */
  isTarget: boolean
  /** Cards in the last column count as finished, so they are never overdue. */
  finished: boolean
  onEdit: () => void
  onOpenCard: (id: string) => void
  onAddCard: (title: string) => void
}) {
  const { column } = props
  const { setNodeRef } = useDroppable({ id: column.id, data: { isColumn: true } })
  return (
    <section ref={setNodeRef} className={props.isTarget ? 'column target' : 'column'} aria-label={column.name}>
      <h2>
        <button className="quiet" title="Rename, move or delete" onClick={props.onEdit}>
          <span className="column-name">{column.name}</span>
          <span className="count">{column.cards.length}</span>
        </button>
      </h2>
      <div className="cards">
        <SortableContext id={column.id} items={column.cards} strategy={verticalListSortingStrategy}>
          {column.cards.map((card) => (
            <CardView key={card.id} card={card} finished={props.finished} onOpen={() => props.onOpenCard(card.id)} />
          ))}
        </SortableContext>
        <AddCard columnName={column.name} onAdd={props.onAddCard} />
      </div>
    </section>
  )
}
