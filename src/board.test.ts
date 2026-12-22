import { expect, test } from 'vitest'
import { addCard, defaultBoard, moveCard, newCard, parseBoard, shiftColumn } from './board'

function sample() {
  let board = defaultBoard()
  const [todo, doing] = board.columns
  const cards = ['a', 'b', 'c'].map(newCard)
  for (const card of cards) board = addCard(board, todo.id, card)
  return { board, todo, doing, cards }
}
const titles = (board: ReturnType<typeof defaultBoard>) =>
  board.columns.map((c) => c.cards.map((card) => card.title).join(''))

test('moves a card down and up within its column', () => {
  const { board, todo, cards } = sample()
  expect(titles(moveCard(board, cards[0].id, todo.id, 2))).toEqual(['bca', '', ''])
  expect(titles(moveCard(board, cards[2].id, todo.id, 0))).toEqual(['cab', '', ''])
})

test('moves a card to another column', () => {
  const { board, doing, cards } = sample()
  expect(titles(moveCard(board, cards[1].id, doing.id))).toEqual(['ac', 'b', ''])
})

test('never loses a card when the target column is gone', () => {
  const { board, cards } = sample()
  expect(moveCard(board, cards[0].id, 'missing')).toBe(board)
})

test('moves columns and stops at the ends', () => {
  const { board, todo } = sample()
  expect(shiftColumn(board, todo.id, 1).columns.map((c) => c.name)).toEqual(['Doing', 'To do', 'Done'])
  expect(shiftColumn(board, todo.id, -1)).toBe(board)
})

test('a backup reads back unchanged', () => {
  const { board } = sample()
  expect(parseBoard(JSON.stringify(board))).toEqual(board)
})

test('rejects files that are not a board', () => {
  const { board } = sample()
  const duplicated = { ...board, columns: [board.columns[0], board.columns[0]] }
  for (const bad of ['', '{}', '[]', '{"version":1,"columns":[{}]}', JSON.stringify(duplicated)])
    expect(() => parseBoard(bad)).toThrow()
})
