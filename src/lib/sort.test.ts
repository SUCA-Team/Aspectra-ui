import { describe, expect, it } from 'vitest'
import { nextSort, sortRows, sortText } from './sort'
import { pageRows } from './use-list'

describe('Sắp xếp theo cột', () => {
  it('giá trị trống luôn ở cuối cả hai chiều; số 0 không phải trống; bằng nhau giữ thứ tự', () => {
    const rows = [{ v: 2 }, { v: null }, { v: 0 }, { v: 5 }, { v: 2, tag: 'sau' }]
    const get = (r: { v: number | null }) => r.v
    expect(sortRows(rows, get, 'asc').map(get)).toEqual([0, 2, 2, 5, null])
    expect(sortRows(rows, get, 'desc').map(get)).toEqual([5, 2, 2, 0, null])
    expect(sortRows(rows, get, 'desc')[2]).toHaveProperty('tag', 'sau')
  })

  it('chữ xếp theo tiếng Việt và số trong tên', () => {
    const names = ['Đỗ An', 'Dương Bình', 'Galaxy A51', 'Galaxy A9', 'Ân']
    expect(sortRows(names, (n) => n, 'asc')).toEqual([
      'Ân',
      'Dương Bình',
      'Đỗ An',
      'Galaxy A9',
      'Galaxy A51',
    ])
  })

  it('bấm tiêu đề: thấp → cao, cao → thấp, về mặc định; đổi cột thì bắt đầu lại', () => {
    expect(nextSort(null, 'price')).toEqual({ key: 'price', order: 'asc' })
    expect(nextSort({ key: 'price', order: 'asc' }, 'price')).toEqual({
      key: 'price',
      order: 'desc',
    })
    expect(nextSort({ key: 'price', order: 'desc' }, 'price')).toBeNull()
    expect(nextSort<string>({ key: 'price', order: 'desc' }, 'stock')).toEqual({
      key: 'stock',
      order: 'asc',
    })
  })

  it('tên chiều sắp xếp theo loại cột', () => {
    expect(sortText({ key: 'p', label: 'Giá bán', kind: 'number' }, 'desc')).toBe('cao → thấp')
    expect(
      sortText({ key: 's', label: 'Trạng thái', kind: 'number', ends: ['đầu', 'cuối'] }, 'asc'),
    ).toBe('đầu → cuối')
  })

  it('chia trang: vượt trang cuối thì lấy trang cuối', () => {
    const rows = [1, 2, 3, 4, 5]
    expect(pageRows(rows, { page: 2, size: 2, sort: null })).toEqual([3, 4])
    expect(pageRows(rows, { page: 9, size: 2, sort: null })).toEqual([5])
    expect(pageRows([], { page: 3, size: 2, sort: null })).toEqual([])
  })
})
