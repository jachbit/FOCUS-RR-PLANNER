import { useMemo } from 'react'
import { usePlan } from '../stores/planStore'
import { evaluate } from './engine'

/** The plan and everything derived from it, recomputed only when the plan changes. */
export function usePlanResult() {
  const plan = usePlan(s => s.plan)
  const res = useMemo(() => evaluate(plan), [plan])
  return { plan, set: usePlan.getState().set, ...res }
}
