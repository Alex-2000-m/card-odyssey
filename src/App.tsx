import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  Check,
  CircleHelp,
  Coins,
  Flag,
  KeyRound,
  Layers,
  Map,
  RotateCcw,
  Settings2,
  Shield,
  Users,
  X,
} from 'lucide-react'
import { newGame, step, type Action, type Game } from './game/engine'
import {
  ECONOMY,
  EFFECTS,
  HANDS,
  PARTNERS,
  REGIONS,
  effects,
} from './game/data'
import { decodeSave, encodeSave, SAVE_KEY } from './game/save'
import { Atlas, RealmDetails } from './ui/Atlas'
import {
  BattleView,
  Camp,
  Ending,
  Packs,
  Spoils,
  Tavern,
} from './ui/Encounters'
import { Partner, PlayingCard } from './ui/Cards'
import { CompassRose } from './ui/icons'
import { Music } from './ui/Music'

type ModalName = null | 'deck' | 'allies' | 'guide' | 'settings' | number
const randomSeed = () =>
  'OD-' +
  Array.from(crypto.getRandomValues(new Uint8Array(4)), (v) =>
    v.toString(16).padStart(2, '0'),
  )
    .join('')
    .toUpperCase()
function loadRun() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (raw) {
      const game = decodeSave(raw)
      if (game) return { game, notice: '已继续上次远征' }
      // Preserve unreadable saves for recovery while allowing a fresh journey.
      localStorage.setItem(SAVE_KEY + ':recovery', raw.slice(0, 65536))
      return {
        game: newGame(randomSeed()),
        notice: '原存档无法读取，已保留副本并开启新旅程。',
      }
    }
  } catch {
    return {
      game: newGame(randomSeed()),
      notice: '浏览器存储不可用，本次进度仅在当前页面保留。',
    }
  }
  return { game: newGame(randomSeed()), notice: '' }
}
function Dialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => {
      d?.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="dialog ornate"
      aria-labelledby="modal-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect()
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose()
        }
      }}
    >
      <div className="dialog-head">
        <h2 id="modal-title">{title}</h2>
        <button className="icon-btn" aria-label="关闭窗口" onClick={onClose}>
          <X />
        </button>
      </div>
      <div className="dialog-content">{children}</div>
    </dialog>
  )
}
function Guide() {
  return (
    <div className="guide">
      <h3>
        <Map /> 远征与战斗
      </h3>
      <p>
        全局从黄金荒漠的初始之地出发。沿路前进可以折返，两座城镇和两个补给据点都能在同一局访问。通过五境行程可回访已解锁地区。点击地图上发光的据点，再点「前往」。战斗抽六张，每手选一至五张，四手内累计达标即可获胜。每战可选
        1–5
        张换牌三次。领主战首手打出前还可以免费重抽整手一次，抽牌堆耗尽后重洗弃牌。
      </p>
      <h3>
        <Layers /> 牌型与结算
      </h3>
      <p>
        按手牌从左到右，仅牌型所需的牌计分。先结算点数、强化与重复触发，再加伙伴筹码和倍率，最后乘上星辰、伙伴和领主的乘法修正并向下取整。J、Q、K
        算 10 筹码，A 算 11。单手倍率上限 9999。
      </p>
      <div className="hand-chart">
        {Object.entries(HANDS).map(([key, [name, c, m]]) => (
          <div key={key}>
            <span>{name}</span>
            <b>
              {c} × {m}
            </b>
          </div>
        ))}
      </div>
      <h3>
        <BookOpen /> 特殊牌
      </h3>
      <div className="effects-list">
        {EFFECTS.slice(1).map((k) => (
          <p key={k}>
            <strong>{effects[k][0]}</strong>　{effects[k][1]}
          </p>
        ))}
      </div>
      <h3>
        <Coins /> 金币与伙伴
      </h3>
      <p>
        胜利时按奖励前余额每 5 金币得 1 金币利息，最多 5 金。每剩一次出牌再得 1
        金币。招募普通、稀有、传说伙伴分别花 5、9、15 金，D 牌花 2
        金。三个同名一星合为二星，按三份强度生效。商人折扣取最高，出售返还实付总额的一半，向下取整。
      </p>
      <h3>
        <Flag /> 地区印记
      </h3>
      <p>
        击败领主后从三个卡包中选一个，整包三张牌入库。每进一境，所有牌型基础增加
        8 筹码和 1 倍率。
      </p>
    </div>
  )
}
function Settings({ g, restart }: { g: Game; restart: (s: string) => void }) {
  const [seed, setSeed] = useState('')
  const [confirm, setConfirm] = useState(false)
  return (
    <form
      className="settings"
      onSubmit={(e) => {
        e.preventDefault()
        if (confirm) restart(seed.trim() || randomSeed())
        else setConfirm(true)
      }}
    >
      <label htmlFor="newseed">新远征种子</label>
      <input
        id="newseed"
        maxLength={64}
        placeholder="留空随机生成"
        value={seed}
        onChange={(e) => {
          setSeed(e.target.value)
          setConfirm(false)
        }}
      />
      <p>
        相同种子配合相同操作，可复现抽牌、酒馆和卡包。当前种子为{' '}
        <code>{g.seed}</code>。
      </p>
      <button
        type="button"
        className="text-btn"
        onClick={() => setSeed(g.seed)}
      >
        使用当前种子
      </button>
      {confirm && <p role="status">开启新远征会替换当前进度。</p>}
      <button className="primary" type="submit">
        <RotateCcw size={16} />
        {confirm ? '确认替换并启程' : '开启新远征'}
      </button>
    </form>
  )
}
const phaseTitles: Record<Game['phase'], [string, string]> = {
  map: ['远征地图', 'EXPEDITION ATLAS'],
  battle: ['牌桌交锋', 'BATTLE TABLE'],
  tavern: ['沿途酒馆', 'THE TAVERN'],
  camp: ['篝火营地', 'CAMPFIRE'],
  spoils: ['战斗凯旋', 'VICTORY'],
  packs: ['领主宝藏', 'BOSS REWARD'],
  won: ['远征终章', 'JOURNEY COMPLETE'],
  lost: ['旅途余烬', 'JOURNEY ENDED'],
}
export default function App() {
  const [initial] = useState(loadRun)
  const [g, setGame] = useState(initial.game)
  const [notice, setNotice] = useState(initial.notice)
  const [saved, setSaved] = useState(true)
  const [modal, setModal] = useState<ModalName>(null)
  const [showAll, setShowAll] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, encodeSave(g))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [g])
  const dispatch = (a: Action) => {
    setNotice('')
    setGame((old) => step(old, a))
  }
  const restart = (seed: string) => {
    setGame(newGame(seed))
    setModal(null)
    setNotice('新的远征已启程')
  }
  const [title, en] = phaseTitles[g.phase]
  const open = (m: ModalName) => {
    setShowAll(false)
    setModal(m)
  }
  return (
    <>
      <header className="mast">
        <div className="mast-inner">
          <div className="brand">
            <CompassRose size={45} />
            <div>
              <strong>牌旅</strong>
              <small>CARD ODYSSEY</small>
            </div>
          </div>
          <nav aria-label="主要导航">
            <button
              className="nav-item active"
              onClick={() => {
                setModal(null)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              <Map /> 远征
            </button>
            <button className="nav-item" onClick={() => open('deck')}>
              <Layers /> 牌库
            </button>
            <button className="nav-item" onClick={() => open('allies')}>
              <Users /> 伙伴
            </button>
          </nav>
          <div className="utilities">
            <button className="guide-link" onClick={() => open('guide')}>
              <CircleHelp size={16} />
              <span>游戏指南</span>
            </button>
            <i />
            <Music region={g.region} />
            <button
              aria-label="远征设置"
              className="icon-btn"
              onClick={() => open('settings')}
            >
              <Settings2 size={18} />
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="page-heading">
          <div>
            <span className="eyebrow">
              <i />
              {en}
            </span>
            <h1>{title}</h1>
          </div>
          <div className="resources">
            <div>
              <Coins />
              <span>
                <small>金币</small>
                <strong>{g.coins}</strong>
              </span>
            </div>
            <button onClick={() => open('deck')}>
              <Layers />
              <span>
                <small>牌库</small>
                <strong>
                  {g.deck.length}
                  <em> 张</em>
                </strong>
              </span>
            </button>
            <button onClick={() => open('allies')}>
              <Users />
              <span>
                <small>伙伴</small>
                <strong>
                  {g.units.length}
                  <em> / {ECONOMY.roster}</em>
                </strong>
              </span>
            </button>
          </div>
        </div>
        {notice && (
          <div className="notice" role="status">
            <Check size={15} />
            {notice}
            <button aria-label="关闭提示" onClick={() => setNotice('')}>
              <X size={14} />
            </button>
          </div>
        )}
        {g.phase === 'map' && (
          <Atlas
            g={g}
            dispatch={dispatch}
            inspect={open}
            key={g.region + '-' + g.path.join('.') + '-' + g.seed}
          />
        )}
        {g.phase === 'battle' && <BattleView g={g} dispatch={dispatch} />}
        {g.phase === 'camp' && <Camp g={g} dispatch={dispatch} />}
        {g.phase === 'tavern' && <Tavern g={g} dispatch={dispatch} />}
        {g.phase === 'spoils' && <Spoils g={g} dispatch={dispatch} />}
        {g.phase === 'packs' && <Packs g={g} dispatch={dispatch} />}
        {(g.phase === 'won' || g.phase === 'lost') && (
          <Ending g={g} restart={() => open('settings')} />
        )}
        <footer>
          <span className={saved ? 'saved' : 'save-error'}>
            <i />
            {saved ? '进度已自动保存' : '无法保存 · 仅当前页面有效'}
          </span>
          <span className="seed">
            <KeyRound size={12} /> 种子 <code>{g.seed}</code>
          </span>
        </footer>
      </main>
      {modal !== null && (
        <Dialog
          title={
            typeof modal === 'number'
              ? REGIONS[modal].name
              : (
                  {
                    deck: '旅途牌库',
                    allies: '伙伴名册',
                    guide: '游戏指南',
                    settings: '远征设置',
                  } as const
                )[modal]
          }
          onClose={() => setModal(null)}
        >
          {typeof modal === 'number' && (
            <>
              <RealmDetails i={modal} />
              {modal !== g.region && modal <= g.frontier && (
                <button
                  className="primary"
                  onClick={() => {
                    dispatch({ type: 'region', region: modal })
                    setModal(null)
                  }}
                >
                  前往{REGIONS[modal].name}
                </button>
              )}
            </>
          )}
          {modal === 'guide' && <Guide />}
          {modal === 'settings' && <Settings g={g} restart={restart} />}
          {modal === 'deck' && (
            <>
              <p>
                共 {g.deck.length} 张 · 特殊牌{' '}
                {g.deck.filter((c) => c.effect !== 'plain').length} 张
              </p>
              <div className="deck-grid">
                {g.deck.map((c) => (
                  <PlayingCard key={c.id} card={c} />
                ))}
              </div>
            </>
          )}
          {modal === 'allies' && (
            <>
              <div className="button-row tabs">
                <button
                  className={showAll ? 'secondary' : 'primary'}
                  onClick={() => setShowAll(false)}
                >
                  随行 {g.units.length}
                </button>
                <button
                  className={showAll ? 'primary' : 'secondary'}
                  onClick={() => setShowAll(true)}
                >
                  全部伙伴
                </button>
              </div>
              {!showAll && !g.units.length ? (
                <div className="empty">
                  <Shield />
                  <h3>尚无随行伙伴</h3>
                  <p>前往酒馆招募。伙伴会在牌桌旁持续生效。</p>
                </div>
              ) : (
                <div className="gallery">
                  {(showAll
                    ? PARTNERS.map((_, kind) => ({
                        kind,
                        stars: 1 as const,
                        paid: 0,
                      }))
                    : g.units
                  ).map((u, i) => (
                    <Partner key={i} unit={u} />
                  ))}
                </div>
              )}
            </>
          )}
        </Dialog>
      )}
    </>
  )
}
