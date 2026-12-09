import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import KpiStrip from './KpiStrip'
import type { Track } from '@/lib/catalog'

interface TestSummary {
  total_tracks: number
  avg_hpi: number
  avg_bpm: number
  min_bpm: number
  max_bpm: number
  red_zone_count: number
  acquire_count: number
  bright_count: number
  warm_count: number
}

interface TestCatalog {
  tracks: Track[]
  summary: TestSummary | null
  topProspects: Track[]
  keys: { key: string; count: number }[]
  buckets: { bucket: string; count: number }[]
  isLoading: boolean
  isError: boolean
}

const state = vi.hoisted(() => ({ current: null as unknown as TestCatalog }))

vi.mock('@/lib/catalog-context', () => ({
  useCatalog: () => state.current,
}))

const ZEROS: TestSummary = {
  total_tracks: 0,
  avg_hpi: 0,
  avg_bpm: 0,
  min_bpm: 0,
  max_bpm: 0,
  red_zone_count: 0,
  acquire_count: 0,
  bright_count: 0,
  warm_count: 0,
}

function catalog(overrides: Partial<TestCatalog> = {}): TestCatalog {
  return {
    tracks: [],
    summary: ZEROS,
    topProspects: [],
    keys: [],
    buckets: [],
    isLoading: false,
    isError: false,
    ...overrides,
  }
}

function track(bpm: number): Track {
  return {
    track: `t-${bpm}`,
    bpm,
    key: 'C',
    brightness: 'Warm/Dark',
    energy_density: 1,
    alpha: 1,
    structural_velocity: 1,
    market_modularity: 1,
    hpi: 7,
    verdict: 'ANALYZE',
  }
}

describe('KpiStrip', () => {
  beforeEach(() => {
    state.current = catalog()
  })

  it('shows loading placeholders while the catalog is loading', () => {
    state.current = catalog({ isLoading: true, summary: null })

    const { container } = render(<KpiStrip />)

    expect(screen.getByText('Loading catalog telemetry…')).toBeInTheDocument()
    expect(screen.getAllByText('LOADING')).toHaveLength(4)
    expect(container.textContent).not.toMatch(/NaN/)
  })

  it('renders an empty catalog without NaN values', () => {
    const { container } = render(<KpiStrip />)

    expect(container.textContent).not.toMatch(/NaN/)
    expect(container.textContent).not.toMatch(/undefined|Infinity/)
    expect(container.textContent).toContain('0.00') // avg HPI
    expect(container.textContent).toContain('0.0% OF CATALOG')
    expect(container.textContent).toContain('0 TRACKS · 0.0%')
    expect(container.textContent).toContain('RANGE 0.0 — 0.0 BPM')
  })

  it('falls back to zero when summary fields are missing', () => {
    const partial = {
      ...ZEROS,
      total_tracks: undefined,
      avg_hpi: undefined,
      avg_bpm: undefined,
      min_bpm: undefined,
      max_bpm: undefined,
      red_zone_count: undefined,
      acquire_count: undefined,
    } as unknown as TestSummary

    state.current = catalog({ summary: partial })

    const { container } = render(<KpiStrip />)

    expect(container.textContent).not.toMatch(/NaN|undefined|Infinity/)
    expect(container.textContent).toContain('0.0% OF CATALOG')
    expect(container.textContent).toContain('RANGE 0.0 — 0.0 BPM')
  })

  it('computes KPI values and percentages from a populated catalog', () => {
    state.current = catalog({
      tracks: [track(100), track(110), track(130), track(140)],
      summary: {
        total_tracks: 4,
        avg_hpi: 8.34,
        avg_bpm: 120,
        min_bpm: 100,
        max_bpm: 140,
        red_zone_count: 1,
        acquire_count: 2,
        bright_count: 3,
        warm_count: 1,
      },
      buckets: [{ bucket: 'ACQUIRE', count: 2 }],
    })

    const { container } = render(<KpiStrip />)

    expect(container.textContent).not.toMatch(/NaN/)
    expect(container.textContent).toContain('8.34')
    expect(container.textContent).toContain('120.0')
    expect(container.textContent).toContain('1 TRACKS · 25.0%')
    expect(container.textContent).toContain('50.0% OF CATALOG')
    expect(container.textContent).toContain('RANGE 100.0 — 140.0 BPM')
  })
})
