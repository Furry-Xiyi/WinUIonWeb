import assert from 'node:assert/strict'
import { chartDomain, chartFormat, chartNumber, chartSamples, chartTicks } from '../src/components/chartLayout.ts'
const linear = { Type: 'Linear' }
assert.deepEqual(chartDomain([NaN, -8, -2], linear, true), [-8, 0])
assert.deepEqual(chartDomain([11, 9], { ...linear, Minimum: 0, Maximum: 25 }, true), [0, 25])
assert.deepEqual(chartDomain([], linear), [0, 1])
assert.deepEqual(chartTicks([0, 100], { ...linear, Spacing: 20 }, 4), [0,20,40,60,80,100])
assert.deepEqual(chartTicks([0, 0.6], { ...linear, Spacing: 0.2 }, 3), [0,0.2,0.4,0.6])
assert.ok(chartDomain([4, 4], linear)[1] > 4)
assert.deepEqual(chartSamples('Profit', { Profit: { ItemsSource: [2,4] } }), [2,4])
assert.deepEqual(chartSamples('Missing', {}), [])
assert.ok(Number.isNaN(chartNumber(' ')))
assert.ok(Number.isNaN(chartNumber(Infinity)))
assert.equal(chartNumber('2026-08-03', true), Date.UTC(2026, 7, 3))
assert.deepEqual(chartTicks([Date.UTC(2026, 6, 27), Date.UTC(2026, 7, 10)], { Type:'DateTime', IntervalType:'Week' }, 3), [Date.UTC(2026, 6, 27),Date.UTC(2026, 7, 3),Date.UTC(2026, 7, 10)])
assert.notEqual(chartFormat(Date.UTC(2026, 7, 3), {Type:'DateTime',LabelFormat:'shortdate'}, 'en-US'), chartFormat(Date.UTC(2026, 7, 3), {Type:'DateTime',LabelFormat:'month day'}, 'en-US'))
console.log('Chart numeric/date layout and named data helpers passed')
