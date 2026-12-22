import { type ReactNode, type SubmitEvent, useEffect, useRef, useState } from 'react'
import { type Board, type Card, COLORS, type Column } from './board'

function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      {children}
    </dialog>
  )
}

export function CardDialog(props: {
  board: Board
  card: Card
  columnId: string
  onSave: (card: Card, columnId: string) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [card, setCard] = useState(props.card)
  const [columnId, setColumnId] = useState(props.columnId)
  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    const title = card.title.trim()
    if (title) props.onSave({ ...card, title }, columnId)
  }
  return (
    <Dialog label="Edit card" onClose={props.onClose}>
      <form onSubmit={submit} className="card-form" data-color={card.color}>
        <label>
          Title
          <input autoFocus required value={card.title} onChange={(e) => setCard({ ...card, title: e.target.value })} />
        </label>
        <label>
          Notes
          <textarea rows={6} value={card.notes} onChange={(e) => setCard({ ...card, notes: e.target.value })} />
        </label>
        <div className="pair">
          <label>
            Column
            <select value={columnId} onChange={(e) => setColumnId(e.target.value)}>
              {props.board.columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input type="date" max="9999-12-31" value={card.due} onChange={(e) => setCard({ ...card, due: e.target.value })} />
          </label>
        </div>
        <fieldset>
          <legend>Colour</legend>
          {COLORS.map((color) => (
            <label key={color} className="swatch" data-color={color} title={color}>
              <input
                type="radio"
                name="color"
                aria-label={color}
                checked={card.color === color}
                onChange={() => setCard({ ...card, color })}
              />
            </label>
          ))}
        </fieldset>
        <div className="actions">
          <button className="primary">Save card</button>
          <button type="button" onClick={props.onClose}>
            Cancel
          </button>
          <button type="button" className="delete" onClick={props.onDelete}>
            Delete card
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function ColumnDialog(props: {
  column: Column
  isFirst: boolean
  isLast: boolean
  onRename: (name: string) => void
  onShift: (by: -1 | 1) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [name, setName] = useState(props.column.name)
  const count = props.column.cards.length
  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    if (name.trim()) props.onRename(name.trim())
  }
  return (
    <Dialog label="Edit column" onClose={props.onClose}>
      <form onSubmit={submit}>
        <label>
          Column name
          <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="actions">
          <button type="button" disabled={props.isFirst} onClick={() => props.onShift(-1)}>
            Move left
          </button>
          <button type="button" disabled={props.isLast} onClick={() => props.onShift(1)}>
            Move right
          </button>
        </div>
        <div className="actions">
          <button className="primary">Save name</button>
          <button type="button" onClick={props.onClose}>
            Cancel
          </button>
          <button type="button" className="delete" onClick={props.onDelete}>
            {count ? `Delete column and ${count} ${count === 1 ? 'card' : 'cards'}` : 'Delete column'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
