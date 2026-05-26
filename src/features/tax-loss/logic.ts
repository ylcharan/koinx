import type { CapitalGains, Holding } from '../../types/koinx'

export type GainsBreakdown = {
  stcg: { profits: number; losses: number }
  ltcg: { profits: number; losses: number }
}

export function toBreakdown(data: CapitalGains): GainsBreakdown {
  return {
    stcg: { ...data.capitalGains.stcg },
    ltcg: { ...data.capitalGains.ltcg },
  }
}

export function applyHoldingsSelection(base: GainsBreakdown, selected: Holding[]): GainsBreakdown {
  const next: GainsBreakdown = {
    stcg: { profits: base.stcg.profits, losses: base.stcg.losses },
    ltcg: { profits: base.ltcg.profits, losses: base.ltcg.losses },
  }

  for (const h of selected) {
    const st = h.stcg.gain
    const lt = h.ltcg.gain

    if (st > 0) next.stcg.profits += st
    else if (st < 0) next.stcg.losses += Math.abs(st)

    if (lt > 0) next.ltcg.profits += lt
    else if (lt < 0) next.ltcg.losses += Math.abs(lt)
  }

  return next
}

export function net({ profits, losses }: { profits: number; losses: number }) {
  return profits - losses
}

export function realised(b: GainsBreakdown) {
  return net(b.stcg) + net(b.ltcg)
}

