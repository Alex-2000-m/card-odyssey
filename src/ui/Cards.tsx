import { Expand, Star, X } from 'lucide-react'
import { useState } from 'react'
import {
  effects,
  TIER_NAMES,
  PARTNERS,
  rankName,
  suitNames,
  type Card,
  type Unit,
} from '../game/data'
import { art, suitIcons } from './icons'

export function PlayingCard({
  card,
  active = false,
  onClick,
  disabled = false,
}: {
  card: Card
  active?: boolean
  onClick?: () => void
  disabled?: boolean
}) {
  const Suit = suitIcons[card.suit]
  const inner = (
    <>
      <span className="rank">
        {rankName(card.rank)}
        <Suit size={13} />
      </span>
      <span className="card-seal">
        <Suit />
      </span>
      <span className="card-caption">
        {card.effect === 'plain'
          ? suitNames[card.suit]
          : effects[card.effect][0]}
      </span>
      {card.bonus > 0 && <b className="card-bonus">+{card.bonus}</b>}
    </>
  )
  const cls = 'playing-card suit-' + card.suit + (active ? ' picked' : '')
  const label =
    suitNames[card.suit] +
    ' ' +
    rankName(card.rank) +
    ' · ' +
    effects[card.effect][0] +
    ' · ' +
    effects[card.effect][1] +
    (card.bonus ? ' · 强化 +' + card.bonus : '')
  return onClick ? (
    <button
      className={cls}
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {inner}
    </button>
  ) : (
    <div className={cls} aria-label={label} title={label}>
      {inner}
    </div>
  )
}
export function Partner({
  unit,
  compact = false,
}: {
  unit: Unit
  compact?: boolean
}) {
  const p = PARTNERS[unit.kind]
  const [enlarged, setEnlarged] = useState(false)
  const src = art('ally-' + unit.kind)
  return (
    <div
      className={
        'partner tier-' +
        p.tier +
        ' face-' +
        unit.stars +
        (compact ? ' compact' : '')
      }
    >
      <button
        className="portrait-button"
        aria-label={'查看' + p.name + '全身立绘'}
        onClick={() => setEnlarged(true)}
      >
        <img src={src} alt={p.name} loading="lazy" />
        <Expand size={14} />
      </button>
      {enlarged && (
        <dialog
          className="portrait-dialog"
          aria-label={p.name + '全身立绘'}
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          onClose={() => setEnlarged(false)}
        >
          <header>
            <h3>{p.name}</h3>
            <button
              className="icon-btn"
              autoFocus
              aria-label="关闭立绘"
              onClick={(e) => e.currentTarget.closest('dialog')?.close()}
            >
              <X />
            </button>
          </header>
          <img src={src} alt={p.name + '全身动作'} />
          <p>
            {p.job} · {p.rule}
          </p>
        </dialog>
      )}
      <div>
        <small>
          {TIER_NAMES[p.tier]} · {p.job} · {unit.stars === 2 ? '二星' : '一星'}
        </small>
        <h3>{p.name}</h3>
        {!compact && (
          <p>
            {p.rule}
            {unit.stars === 2 && unit.kind !== 0 && ' 三份强度。'}
          </p>
        )}
      </div>
      <span className="stars">
        {Array.from({ length: unit.stars }, (_, i) => (
          <Star size={12} fill="currentColor" key={i} />
        ))}
      </span>
    </div>
  )
}
