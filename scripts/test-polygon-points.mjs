import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPolygonPath, parsePolygonPoints } from '../src/components/polygonPoints.ts'

test('parses official XAML point string and explicitly closes the path', () => {
  assert.equal(createPolygonPath('10,100 60,40 200,40 250,100'), 'M 10,100 L 60,40 L 200,40 L 250,100 Z')
})

test('reads WinUI-style PointCollection and finite decimal/scientific coordinates', () => {
  assert.deepEqual(parsePolygonPoints([{ X: -2, Y: 1.5 }, { X: 0, Y: 10 }]), [[-2, 1.5], [0, 10]])
  assert.deepEqual(parsePolygonPoints(' -2, +1.5 0, 1e1 '), [[-2, 1.5], [0, 10]])
})

test('rejects incomplete or malformed points rather than creating vertices at the origin', () => {
  for (const input of ['', '1 2 3', ',1,2', '1,,2', '1,2,', '1,2 3,Infinity', '1,2 3,1e999', '1,2 3,0xff', '1,2 M,3', '1,2 3,1e30', [{ X: 1 }], [{ X: null, Y: 0 }], [1, 2]]) {
    assert.deepEqual(parsePolygonPoints(input), [])
    assert.equal(createPolygonPath(input), '')
  }
})

