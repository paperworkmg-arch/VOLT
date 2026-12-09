import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import KeyCensus from './KeyCensus'
import { DEFAULT_FILTERS } from '@/lib/filters'
import type { Track } from '@/lib/catalog'

function track(key: string, name: string): Track {
  return {
    track: name,
    bpm: 120,
    key,
    brightness: 'Warm/Dark',
    energy_density: 1,
    alpha: 1,
    structural_velocity: 1,
    market_modularity: 1,
    hpi: 7,
    verdict: 'ANALYZE',
  }
}

function renderCensus(tracks: Track[], filters = DEFAULT_FILTERS) {
  const onCrossFilter = vi.fn()
  const utils = render(<KeyCensus tracks={tracks} filters={filters} onCrossFilter={onCrossFilter} />)
  return { ...utils, onCrossFilter }
}

const countTexts = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.key-count')).map((node) => node.textContent)

describe('KeyCensus', () => {
  it('renders an empty catalog without NaN and reports zero tracks', () => {
    const { container, getByRole } = renderCensus([])

    expect(container.textContent).not.toMatch(/NaN/)
    expect(container.querySelectorAll('.key-bar')).toHaveLength(12)
    expect(countTexts(container)).toEqual(Array(12).fill('0'))

    const label = getByRole('img').getAttribute('aria-label') ?? ''
    expect(label).toContain('across 0 tracks')
    expect(label).toContain('with 0 tracks')
    expect(container.textContent).not.toContain('NaN')
    // percentages fall back to 0.0% rather than NaN when there is no catalog
    expect(container.innerHTML).toContain('KEY C — 0 TRACKS (0.0%)')
  })

  it('counts tracks per key and anchors on the modal key', () => {
    const { container, getByRole } = renderCensus([
      track('C', 'one'),
      track('C', 'two'),
      track('A', 'three'),
      track('D#', 'four'),
    ])

    const texts = countTexts(container)
    expect(texts[0]).toBe('2') // C
    expect(texts[3]).toBe('1') // D#
    expect(texts[9]).toBe('1') // A
    expect(texts.filter((t) => t === '0')).toHaveLength(9)

    const label = getByRole('img').getAttribute('aria-label') ?? ''
    expect(label).toContain('across 4 tracks')
    expect(label).toContain('modal key C with 2 tracks')
    expect(container.textContent).toContain('ANCHOR KEY')
    expect(container.innerHTML).toContain('KEY C — 2 TRACKS (50.0%)')
  })

  it('emits a key cross-filter when a bar is clicked', () => {
    const { container, onCrossFilter } = renderCensus([track('G', 'one')])

    const bar = container.querySelector('g')
    expect(bar).not.toBeNull()
    fireEvent.click(bar as Element)

    expect(onCrossFilter).toHaveBeenCalledWith({ kind: 'key', key: 'C' })
  })

  it('highlights the actively filtered key', () => {
    const { container } = renderCensus([track('E', 'one')], { ...DEFAULT_FILTERS, key: 'E' })

    const bars = Array.from(container.querySelectorAll('.key-bar'))
    expect(bars[4].getAttribute('stroke')).toBe('#F5C15C')
    expect(bars[0].getAttribute('stroke')).toBe('none')
  })
})
