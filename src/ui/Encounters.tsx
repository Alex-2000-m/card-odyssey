import { useEffect, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  Coins,
  Crown,
  Dices,
  Flame,
  LockKeyhole,
  LockKeyholeOpen,
  PackageOpen,
  RotateCcw,
  ShieldHalf,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import {
  ECONOMY as E,
  HANDS,
  NODES,
  PARTNERS,
  REGIONS,
  effects,
  rankName,
  suitNames,
  nodeNames,
  packNames,
  type Hand,
} from '../game/data'
import {
  allowedPlay,
  canBuy,
  context,
  currentNode,
  packCost,
  price,
  target,
  type Action,
  type Game,
} from '../game/engine'
import { score } from '../game/scoring'
import { Partner, PlayingCard } from './Cards'
import { art } from './icons'

type Props = { g: Game; dispatch: (action: Action) => void }
const fmt = (n: number) =>
  Number.isInteger(n) ? String(n) : String(Number(n.toFixed(3)))
export function BattleView({ g, dispatch }: Props) {
  const b = g.battle!,
    r = REGIONS[g.region],
    boss = context(g).boss
  const [ids, setIds] = useState<number[]>([])
  const [pulse, setPulse] = useState(0)
  const [played, setPlayed] = useState<string[]>([])
  const cards = b.hand.map((id) => g.deck.find((c) => c.id === id)!)
  const selected = cards.filter((c) => ids.includes(c.id))
  const preview =
    selected.length && allowedPlay(g, selected)
      ? score(selected, g.units, context(g))
      : null
  const limit = 5
  const legal = allowedPlay(g, selected)
  const toggle = (id: number) =>
    setIds((old) =>
      old.includes(id)
        ? old.filter((x) => x !== id)
        : old.length < limit
          ? [...old, id]
          : old,
    )
  const act = (type: 'play' | 'swap') => {
    setPlayed(
      type === 'play'
        ? selected.map((c) => suitNames[c.suit] + rankName(c.rank))
        : [],
    )
    dispatch({ type, ids })
    setIds([])
    setPulse((n) => n + 1)
  }
  return (
    <div className="battle-layout">
      <aside className="foe ornate">
        <img
          src={art(boss ? 'boss-' + g.region : 'realm-' + g.region)}
          alt={boss ? r.boss : r.name}
        />
        <div className="foe-info">
          <div className="section-label">
            <Swords size={15} />
            {nodeNames[NODES[currentNode(g)].type]}挑战
          </div>
          <h2>{boss ? r.boss : r.sites[currentNode(g)]}</h2>
          <div className="score-line">
            <b>{b.sum}</b>
            <span>/ {target(g)} 分</span>
          </div>
          <progress value={b.sum} max={target(g)} aria-label="累计得分" />
          <p>
            {boss ? r.law + ' · ' + r.rule : '在四次出牌内累积达到目标分数。'}
          </p>
        </div>
        {g.units.length > 0 && (
          <div className="battle-roster">
            {g.units.map((u, i) => (
              <Partner key={i} unit={u} compact />
            ))}
          </div>
        )}
      </aside>
      <section className="table ornate">
        <div className="table-top">
          <span className="section-label">
            <Sparkles size={16} /> 计分台
          </span>
          <span>
            出牌 <b>{b.plays}</b> / 4　换牌 <b>{b.swaps}</b> / {b.maxSwaps}
          </span>
        </div>
        <div className="scoreboard" key={'score' + pulse}>
          {played.length > 0 && (
            <div className="played-trail" aria-hidden="true">
              {played.map((name, i) => (
                <span key={i}>{name}</span>
              ))}
            </div>
          )}
          <small>
            {preview ? '预计得分' : g.last ? '上手得分' : '等待出牌'}
          </small>
          <h2>
            {preview
              ? HANDS[preview.type][0]
              : g.last
                ? HANDS[g.last.title as Hand][0]
                : '选择手牌'}
          </h2>
          <div className={pulse ? 'math pop' : 'math'}>
            <b>{preview?.chips ?? g.last?.chips ?? 0}</b>
            <i>×</i>
            <b>{fmt(preview?.mult ?? g.last?.mult ?? 1)}</b>
            <i>=</i>
            <strong>
              {(preview?.total ?? g.last?.points ?? 0).toLocaleString()}
            </strong>
          </div>
          {!preview && g.last && g.last.triggers > played.length && (
            <span className="echo-burst">重复计分 ×{g.last.triggers}</span>
          )}
          <p>
            {preview
              ? '计分 ' +
                preview.scoring.length +
                ' 张 · 触发 ' +
                preview.triggers +
                ' 次'
              : g.last
                ? '上手触发 ' + g.last.triggers + ' 次'
                : '选 1–' + limit + ' 张牌，同点数或连续点数可组成牌型。'}
          </p>
        </div>
        {g.last && <Breakdown lines={g.last.lines} />}
        <div className="hand-title">
          <h3>手牌</h3>
          <span>
            已选 {selected.length} / {limit}
          </span>
        </div>
        <div className={'hand ' + (pulse ? 'dealt' : '')} key={'hand' + pulse}>
          {cards.map((c) => (
            <div
              key={c.id}
              className={'held ' + (b.frozen === c.id ? 'frosted' : '')}
            >
              {b.frozen === c.id && <span className="frost-tag">冻结</span>}
              <PlayingCard
                card={c}
                active={ids.includes(c.id)}
                disabled={ids.length >= limit && !ids.includes(c.id)}
                onClick={() => toggle(c.id)}
              />
            </div>
          ))}
        </div>
        <p className="swap-tip">选 1–5 张手牌，可以换掉或打出。</p>
        <div className="battle-actions">
          {boss && b.plays === 4 && (
            <button
              className="secondary"
              disabled={!b.mulligan || !(b.pile.length + b.discard.length)}
              onClick={() => {
                dispatch({ type: 'mulligan' })
                setIds([])
                setPlayed([])
                setPulse((n) => n + 1)
              }}
            >
              <Dices size={16} />
              {b.mulligan ? '免费重抽整手' : '起手重抽已用'}
            </button>
          )}
          <button
            className="secondary"
            disabled={!selected.length || !b.swaps}
            onClick={() => act('swap')}
          >
            <RotateCcw size={16} /> 换牌 · 剩 {b.swaps} 次
          </button>
          <button
            className="primary"
            disabled={!legal}
            onClick={() => act('play')}
          >
            <Swords size={17} />{' '}
            {selected.length && !legal ? '领主限制' : '打出手牌'}
          </button>
        </div>
        <div className="table-notes" aria-live="polite">
          <span>
            抽牌堆 {b.pile.length} · 弃牌堆 {b.discard.length}
          </span>
          <span
            key={pulse}
            className={g.last?.allies.length ? 'ally-trigger' : ''}
          >
            {g.message ||
              (g.last?.allies.length
                ? '伙伴触发 · ' + g.last.allies.join('、')
                : '')}
          </span>
        </div>
      </section>
    </div>
  )
}

function Breakdown({ lines }: { lines: string[] }) {
  return (
    <details className="breakdown">
      <summary>查看逐项结算</summary>
      <ol>
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
    </details>
  )
}

export function Tavern({ g, dispatch }: Props) {
  const [flip, setFlip] = useState(0)
  const reroll = () => {
    dispatch({ type: 'refresh' })
    setFlip((f) => f + 1)
  }
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'd' &&
        !e.repeat &&
        !e.metaKey &&
        !e.ctrlKey &&
        !document.querySelector('dialog[open]') &&
        g.coins >= E.refresh &&
        !g.shop.every((s) => s.locked)
      )
        reroll()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [g])
  return (
    <section className="service ornate">
      <div className="service-head">
        <div>
          <div className="section-label">
            <Users size={15} /> 伙伴招募
          </div>
          <h2>{REGIONS[g.region].sites[currentNode(g)]}</h2>
          <p>三个同名一星伙伴自动合为二星。锁住的伙伴会留在下次货架。</p>
        </div>
        <button
          className="secondary"
          disabled={g.coins < E.refresh || g.shop.every((s) => s.locked)}
          onClick={reroll}
        >
          <Dices size={17} /> D 牌刷新 · {E.refresh} 金
        </button>
      </div>
      <div className="shop-grid">
        {g.shop.map((slot, i) => (
          <div key={i} className="offer">
            {slot.kind !== null ? (
              <>
                <div
                  key={slot.locked ? 'locked' : flip}
                  className={flip && !slot.locked ? 'flip' : ''}
                >
                  <Partner unit={{ kind: slot.kind, stars: 1, paid: 0 }} />
                </div>
                <div className="offer-actions">
                  <button
                    className="primary"
                    disabled={!canBuy(g, i)}
                    onClick={() => dispatch({ type: 'buy', index: i })}
                  >
                    招募 · {price(g, slot.kind)} 金
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={slot.locked ? '解锁货位' : '锁定货位'}
                    aria-pressed={slot.locked}
                    onClick={() => dispatch({ type: 'lock', index: i })}
                  >
                    {slot.locked ? <LockKeyhole /> : <LockKeyholeOpen />}
                  </button>
                </div>
              </>
            ) : (
              <div className="sold">
                <BadgeCheck />
                <p>已招募</p>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="hand-title">
        <h3>随行伙伴</h3>
        <span>
          {g.units.length} / {E.roster}
        </span>
      </div>
      {g.units.length ? (
        <div className="roster">
          {g.units.map((u, i) => (
            <div
              key={u.kind + '-' + i}
              className={
                g.message.includes('升为二星') && u.stars === 2 ? 'fusion' : ''
              }
            >
              <Partner unit={u} compact />
              <button
                className="text-btn"
                onClick={() => dispatch({ type: 'sell', index: i })}
              >
                出售 · {Math.floor(u.paid / 2)} 金
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p>队伍尚有五个空位。</p>
      )}
      <div className="service-foot">
        <span role="status">
          {g.message || '已招募的伙伴会自动参与每场战斗。'}
        </span>
        <button
          className="secondary"
          onClick={() => dispatch({ type: 'leave' })}
        >
          离开酒馆 <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}
export function Camp({ g, dispatch }: Props) {
  const [id, setId] = useState<number | null>(null)
  return (
    <section className="service ornate">
      <div className="section-label">
        <Flame size={16} /> 营地整备
      </div>
      <h2>{REGIONS[g.region].sites[currentNode(g)]}</h2>
      <p>
        每次扎营可整备一张牌。强化会将原能力替换为黄金，面值筹码翻倍。可免费删牌，牌库至少保留六张。
      </p>
      <div className="deck-grid">
        {g.deck.map((c) => (
          <PlayingCard
            card={c}
            key={c.id}
            active={c.id === id}
            disabled={g.campUsed}
            onClick={() => setId(c.id)}
          />
        ))}
      </div>
      <div className="service-foot">
        <div className="button-row">
          <button
            className="primary"
            disabled={
              g.campUsed ||
              !id ||
              g.deck.find((c) => c.id === id)?.effect === 'gold' ||
              g.coins < E.upgrade
            }
            onClick={() => dispatch({ type: 'upgrade', id: id! })}
          >
            强化 · {E.upgrade} 金
          </button>
          <button
            className="secondary"
            disabled={
              g.campUsed ||
              !id ||
              g.coins < E.remove ||
              g.deck.length <= E.minDeck
            }
            onClick={() => dispatch({ type: 'remove', id: id! })}
          >
            免费删牌
          </button>
        </div>
        <button
          className="secondary"
          onClick={() => dispatch({ type: 'leave' })}
        >
          {g.campUsed ? '整备完成' : '离开营地'} <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}
export function Spoils({ g, dispatch }: Props) {
  const r = REGIONS[g.region],
    boss = NODES[currentNode(g)].type === 'boss'
  return (
    <section className={'result ornate ' + (boss ? 'boss-defeat' : '')}>
      <img
        src={art(boss ? 'boss-' + g.region : 'realm-' + g.region)}
        alt="战利品背景"
      />
      <div>
        <div className="section-label">
          <Trophy size={16} /> 战斗胜利
        </div>
        <h2>{boss ? r.boss + '已被击败' : '拿下' + r.sites[currentNode(g)]}</h2>
        <p>
          最后一手 · {g.last ? HANDS[g.last.title as Hand][0] : ''}　
          {g.last?.points.toLocaleString()} 分
        </p>
        {g.last?.allies.length ? (
          <p className="ally-trigger">伙伴触发 · {g.last.allies.join('、')}</p>
        ) : null}
        {g.last && <Breakdown lines={g.last.lines} />}
        <div className="reward-line">
          <span>
            <Coins /> 战斗奖励 <b>+{g.reward}</b>
          </span>
          <span>
            <Coins /> 存款利息 <b>+{g.interest}</b>
          </span>
        </div>
        <button className="primary" onClick={() => dispatch({ type: 'claim' })}>
          {boss ? '领取金币并选择卡包' : '领取金币，返回地图'}{' '}
          <ArrowRight size={17} />
        </button>
      </div>
    </section>
  )
}
export function Packs({ g, dispatch }: Props) {
  return (
    <section className="service ornate">
      <div className="section-label">
        <PackageOpen size={16} /> 领主战利品
      </div>
      <h2>挑选一个卡包</h2>
      <p>
        所选三张牌全部加入本局牌库。
        {g.region < 4
          ? '进入下一区域后，每手基础增加 8 筹码和 1 倍率。'
          : '收下最终战利品，完成远征。'}
      </p>
      <button
        className="secondary pack-refresh"
        disabled={g.coins < packCost(g)}
        onClick={() => dispatch({ type: 'rerollPacks' })}
      >
        <Dices size={16} /> 刷新卡包 · {packCost(g)} 金
      </button>
      <div className="packs" key={g.packRolls}>
        {g.packs.map((p, i) => (
          <div key={p.theme} className="pack">
            <Sparkles />
            <h3>{packNames[p.theme]}</h3>
            <div className="pack-cards">
              {p.cards.map((c) => (
                <PlayingCard card={c} key={c.id} />
              ))}
            </div>
            <p>
              {p.theme === 'pair'
                ? '三张相同点数的素牌'
                : p.theme === 'run'
                  ? '三张连续点数的素牌'
                  : effects[p.cards[0].effect][1]}
            </p>
            <small>
              {p.cards.map((c) => effects[c.effect][0]).join(' · ')}
            </small>
            <button
              className="primary"
              onClick={() => dispatch({ type: 'pack', index: i })}
            >
              收下卡包 <ArrowRight size={16} />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
export function Ending({ g, restart }: { g: Game; restart: () => void }) {
  const won = g.phase === 'won'
  return (
    <section className="result ornate">
      <img src={art('boss-' + g.region)} alt={REGIONS[g.region].boss} />
      <div>
        <div className="section-label">
          {won ? <Crown /> : <ShieldHalf />} 远征结算
        </div>
        <h2>{won ? '五境归航' : '远征止步'}</h2>
        <p>
          {won
            ? '虚空王庭的星桥再次亮起。你带着五境的印记踏上归途。'
            : '出牌机会耗尽，未能抵达目标分数。'}
        </p>
        <div className="reward-line">
          <span>
            <Trophy /> 胜场 {g.victories}
          </span>
          <span>
            <Zap /> 最高单手 {g.peak}
          </span>
        </div>
        <p>
          最终牌库 {g.deck.length} 张 · 随行伙伴{' '}
          {g.units.map((u) => PARTNERS[u.kind].name).join('、') || '无'}
        </p>
        <button className="primary" onClick={restart}>
          再启远征 <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}
