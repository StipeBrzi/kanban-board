import { useEffect, useState } from 'react'
import { type Board, defaultBoard, parseBoard } from './board'

const KEY = 'kanban-board'

function load(): { board: Board; problem: string } {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(KEY)
    return { board: saved === null ? defaultBoard() : parseBoard(saved), problem: '' }
  } catch {
    if (saved === null)
      return {
        board: defaultBoard(),
        problem: 'This browser is blocking storage, so changes will be lost when you close the page.',
      }
    // Keep the unreadable copy so the next save does not destroy it.
    try {
      localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, saved)
    } catch {
      // Storage is full; the banner below still tells the user.
    }
    return {
      board: defaultBoard(),
      problem: 'The saved board could not be read, so this is an empty one. Restore a backup to get your cards back.',
    }
  }
}

/** The board, kept in this browser's local storage and in step across tabs. */
export function useBoard() {
  const [{ board, problem }, setState] = useState(load)

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || e.newValue === null) return
      try {
        setState({ board: parseBoard(e.newValue), problem: '' })
      } catch {
        // Ignore a bad write from elsewhere and keep what is on screen.
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const save = (next: Board) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
      setState({ board: next, problem: '' })
    } catch {
      setState({
        board: next,
        problem: 'The last change could not be saved in this browser. Save a backup before you close the page.',
      })
    }
  }

  return { board, problem, save }
}
