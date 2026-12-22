export const COLORS = ['yellow', 'blue', 'green', 'pink', 'white'] as const
export type Color = (typeof COLORS)[number]

export type Card = {
  id: string
  title: string
  notes: string
  /** YYYY-MM-DD, or '' when there is no due date */
  due: string
  color: Color
}
export type Column = { id: string; name: string; cards: Card[] }
export type Board = { version: 1; columns: Column[] }

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10)

export const newColumn = (name: string): Column => ({ id: newId(), name, cards: [] })

export const newCard = (title: string): Card => ({
  id: newId(),
  title,
  notes: '',
  due: '',
  color: 'yellow',
})

export const defaultBoard = (): Board => ({
  version: 1,
  columns: ['To do', 'Doing', 'Done'].map(newColumn),
})

export const findColumn = (board: Board, cardId: string) =>
  board.columns.find((c) => c.cards.some((card) => card.id === cardId))

const mapColumn = (board: Board, id: string, fn: (c: Column) => Column): Board => ({
  ...board,
  columns: board.columns.map((c) => (c.id === id ? fn(c) : c)),
})

export const addColumn = (board: Board, name: string): Board => ({
  ...board,
  columns: [...board.columns, newColumn(name)],
})

export const renameColumn = (board: Board, id: string, name: string) =>
  mapColumn(board, id, (c) => ({ ...c, name }))

export const deleteColumn = (board: Board, id: string): Board => ({
  ...board,
  columns: board.columns.filter((c) => c.id !== id),
})

export function shiftColumn(board: Board, id: string, by: -1 | 1): Board {
  const from = board.columns.findIndex((c) => c.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= board.columns.length) return board
  const columns = [...board.columns]
  columns.splice(to, 0, ...columns.splice(from, 1))
  return { ...board, columns }
}

export const addCard = (board: Board, columnId: string, card: Card) =>
  mapColumn(board, columnId, (c) => ({ ...c, cards: [...c.cards, card] }))

export const updateCard = (board: Board, card: Card): Board => ({
  ...board,
  columns: board.columns.map((c) => ({
    ...c,
    cards: c.cards.map((old) => (old.id === card.id ? card : old)),
  })),
})

export const deleteCard = (board: Board, id: string): Board => ({
  ...board,
  columns: board.columns.map((c) => ({
    ...c,
    cards: c.cards.filter((card) => card.id !== id),
  })),
})

/** Moves a card so that it ends up at `index` in the target column. */
export function moveCard(
  board: Board,
  cardId: string,
  columnId: string,
  index = Infinity,
): Board {
  const card = findColumn(board, cardId)?.cards.find((c) => c.id === cardId)
  if (!card || !board.columns.some((c) => c.id === columnId)) return board
  return mapColumn(deleteCard(board, cardId), columnId, (c) => {
    const cards = [...c.cards]
    cards.splice(index, 0, card)
    return { ...c, cards }
  })
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null

/** Reads saved or imported JSON. Throws if it is not a complete board. */
export function parseBoard(json: string): Board {
  const data: unknown = JSON.parse(json)
  if (!isObject(data) || data.version !== 1 || !Array.isArray(data.columns))
    throw new Error('Not a kanban board')

  const ids = new Set<string>()
  const uniqueId = (id: unknown) => {
    if (typeof id !== 'string' || !id || ids.has(id)) throw new Error('Bad id')
    ids.add(id)
    return id
  }
  const text = (v: unknown) => {
    if (typeof v !== 'string') throw new Error('Bad text')
    return v
  }

  return {
    version: 1,
    columns: data.columns.map((c: unknown) => {
      if (!isObject(c) || !Array.isArray(c.cards)) throw new Error('Bad column')
      return {
        id: uniqueId(c.id),
        name: text(c.name),
        cards: c.cards.map((card: unknown) => {
          if (!isObject(card)) throw new Error('Bad card')
          const due = text(card.due)
          if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new Error('Bad date')
          return {
            id: uniqueId(card.id),
            title: text(card.title),
            notes: text(card.notes),
            due,
            color: COLORS.find((color) => color === card.color) ?? 'yellow',
          }
        }),
      }
    }),
  }
}
