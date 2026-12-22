import {
  type Announcements,
  closestCenter,
  closestCorners,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import * as b from './board'
import { CardFace, ColumnView } from './ColumnView'
import { CardDialog, ColumnDialog } from './Dialogs'
import { useBoard } from './storage'
import { ThemeMenu } from './ThemeMenu'

// Prefer the card under the pointer. In a gap or the empty space of a column,
// use that column's nearest card, or the column itself when it has none.
const collisions: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  if (!hits.length) return closestCorners(args)
  const isColumn = (id: unknown) =>
    args.droppableContainers.find((c) => c.id === id)?.data.current?.isColumn === true
  const cards = hits.filter((hit) => !isColumn(hit.id))
  if (cards.length) return cards
  const inColumn = args.droppableContainers.filter(
    (c) => c.data.current?.sortable?.containerId === hits[0].id,
  )
  return inColumn.length ? closestCenter({ ...args, droppableContainers: inColumn }) : hits
}

type Editing = { type: 'card' | 'column'; id: string } | null
type Toast = { text: string; undo?: b.Board } | null

export default function App() {
  const { board: saved, problem, save } = useBoard()
  // While a card is dragged the board on screen is a draft, saved on drop.
  const [draft, setDraft] = useState<b.Board | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const [toast, setToast] = useState<Toast>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const board = draft ?? saved

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 10_000)
    return () => clearTimeout(timer)
  }, [toast])

  const change = (next: b.Board) => {
    save(next)
    setToast(null) // An older undo would also revert this change.
  }
  const changeWithUndo = (next: b.Board, text: string) => {
    save(next)
    setToast({ text, undo: saved })
  }

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], end: ['Space', 'Enter'], cancel: ['Escape'] },
    }),
  )

  const columnOf = (id: string) => board.columns.find((c) => c.id === id) ?? b.findColumn(board, id)
  const cardById = (id: string | null) => board.columns.flatMap((c) => c.cards).find((c) => c.id === id)

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const from = b.findColumn(board, String(active.id))
    const to = columnOf(String(over.id))
    if (!from || !to || from.id === to.id) return
    let index = to.cards.findIndex((c) => c.id === over.id)
    if (index < 0) index = to.cards.length
    else {
      const rect = active.rect.current.translated
      if (rect && rect.top + rect.height / 2 > over.rect.top + over.rect.height / 2) index++
    }
    setDraft(b.moveCard(board, String(active.id), to.id, index))
  }

  const endDrag = () => {
    setDraft(null)
    setActiveId(null)
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    let next = board
    const to = over && columnOf(String(over.id))
    const index = to ? to.cards.findIndex((c) => c.id === over.id) : -1
    if (to && index >= 0) next = b.moveCard(board, String(active.id), to.id, index)
    if (over) change(next)
    endDrag()
  }

  const describe = (id: unknown) => cardById(String(id))?.title ?? 'card'
  const place = (id: unknown) => columnOf(String(id))?.name ?? 'the board'
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${describe(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${describe(active.id)} is over ${place(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${describe(active.id)} in ${place(over.id)}.` : `${describe(active.id)} was not moved.`,
    onDragCancel: ({ active }) => `${describe(active.id)} was not moved.`,
  }

  const saveBackup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `kanban-backup-${new Date().toLocaleDateString('sv')}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const restoreBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const next = b.parseBoard(await file.text())
      changeWithUndo(next, 'Backup restored. It replaced the previous board.')
    } catch {
      setToast({ text: `${file.name} is not a board backup. Nothing was changed.` })
    }
    input.value = ''
  }

  const active = cardById(activeId)
  const editCard = editing?.type === 'card' ? cardById(editing.id) : undefined
  const editColumnIndex = editing?.type === 'column' ? board.columns.findIndex((c) => c.id === editing.id) : -1
  const editColumn = board.columns[editColumnIndex]
  const close = () => setEditing(null)

  return (
    <>
      <header>
        <h1>Kanban board</h1>
        <ThemeMenu />
        <button className="quiet" onClick={saveBackup}>
          Save backup
        </button>
        <button className="quiet" onClick={() => fileInput.current?.click()}>
          Restore backup
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={restoreBackup} />
      </header>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={collisions}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: 'Press Enter to open the card. Press Space to pick it up, arrow keys to move it, Space to drop it, Escape to cancel.',
          },
        }}
        onDragStart={({ active }) => {
          setActiveId(String(active.id))
          setDraft(saved)
        }}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={endDrag}
      >
        <main>
          {board.columns.map((column, i) => (
            <ColumnView
              key={column.id}
              column={column}
              isTarget={activeId !== null && b.findColumn(board, activeId)?.id === column.id}
              finished={i > 0 && i === board.columns.length - 1}
              onEdit={() => setEditing({ type: 'column', id: column.id })}
              onOpenCard={(id) => setEditing({ type: 'card', id })}
              onAddCard={(title) => change(b.addCard(saved, column.id, b.newCard(title)))}
            />
          ))}
          <button
            className="quiet add-column"
            onClick={() => {
              const next = b.addColumn(saved, 'New column')
              change(next)
              setEditing({ type: 'column', id: next.columns[next.columns.length - 1].id })
            }}
          >
            Add column
          </button>
        </main>
        <DragOverlay>
          {active && (
            // dnd-kit measures the outer div. Tilting that one would skew its
            // edges and make the arrow keys pick the wrong column.
            <div>
              <div className="card lifted" data-color={active.color}>
                <CardFace card={active} finished={columnOf(active.id) === board.columns.at(-1)} />
              </div>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {editCard && (
        <CardDialog
          key={editCard.id}
          board={board}
          card={editCard}
          columnId={b.findColumn(board, editCard.id)!.id}
          onSave={(card, columnId) => {
            const next = b.updateCard(saved, card)
            change(b.findColumn(next, card.id)?.id === columnId ? next : b.moveCard(next, card.id, columnId))
            close()
          }}
          onDelete={() => {
            changeWithUndo(b.deleteCard(saved, editCard.id), 'Card deleted.')
            close()
          }}
          onClose={close}
        />
      )}
      {editColumn && (
        <ColumnDialog
          key={editColumn.id}
          column={editColumn}
          isFirst={editColumnIndex === 0}
          isLast={editColumnIndex === board.columns.length - 1}
          onRename={(name) => {
            change(b.renameColumn(saved, editColumn.id, name))
            close()
          }}
          onShift={(by) => change(b.shiftColumn(saved, editColumn.id, by))}
          onDelete={() => {
            changeWithUndo(b.deleteColumn(saved, editColumn.id), `Column "${editColumn.name}" deleted.`)
            close()
          }}
          onClose={close}
        />
      )}

      <div role="status">
        {toast && (
          <div className="toast">
            {toast.text}
            {toast.undo && <button onClick={() => change(toast.undo!)}>Undo</button>}
          </div>
        )}
      </div>
    </>
  )
}
