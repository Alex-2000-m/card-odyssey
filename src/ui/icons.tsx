import {
  Castle,
  TentTree,
  Beer,
  Shield,
  Swords,
  Spade,
  Heart,
  Club,
  Diamond,
} from 'lucide-react'
import type { NodeType, Suit } from '../game/data'

export const nodeIcons = {
  town: Castle,
  elite: Swords,
  tavern: Beer,
  camp: TentTree,
  boss: Shield,
} satisfies Record<NodeType, typeof Castle>
export const suitIcons = {
  spade: Spade,
  heart: Heart,
  club: Club,
  diamond: Diamond,
} satisfies Record<Suit, typeof Spade>
export const art = (name: string) =>
  import.meta.env.BASE_URL +
  'art/' +
  name +
  '.webp' +
  (name.startsWith('ally-') ? '?frame=2' : '')
export function CompassRose({
  size = 40,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
    >
      <g stroke="currentColor" strokeWidth="1.25">
        <circle cx="32" cy="32" r="21" />
        <circle cx="32" cy="32" r="17" />
        <path d="m12 12 20 13 20-13-13 20 13 20-20-13-20 13 13-20Z" />
        <path d="m32 2 5.2 23.8L62 32l-24.8 5.2L32 62l-5.5-24.8L2 32l24.5-6.2Z" />
      </g>
      <path
        fill="currentColor"
        d="M32 2v30l-5.5-6.2ZM62 32H32l5.2-6.2ZM32 62V32l5.2 5.2ZM2 32h30l-5.5 5.2Z"
      />
      <circle cx="32" cy="32" r="3" fill="currentColor" />
    </svg>
  )
}
