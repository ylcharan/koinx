import type { CapitalGains, Holding } from '../types/koinx'
import { MOCK_CAPITAL_GAINS } from '../mocks/capitalGains'
import { MOCK_HOLDINGS } from '../mocks/holdings'

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

export async function fetchHoldings(): Promise<Holding[]> {
  await delay(500)
  return structuredClone(MOCK_HOLDINGS)
}

export async function fetchCapitalGains(): Promise<CapitalGains> {
  await delay(400)
  return structuredClone(MOCK_CAPITAL_GAINS)
}

