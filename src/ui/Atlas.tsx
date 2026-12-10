import {
  ArrowRight,
  ChevronRight,
  Crown,
  Flag,
  LockKeyhole,
  MapPin,
  Route,
  ScrollText,
  ShieldHalf,
  Check,
  Landmark,
} from 'lucide-react'
import { useState } from 'react'
import { choices, type Action, type Game } from '../game/engine'
import { NODES, REGIONS, nodeNames, nodeInfo, NODE_TYPES } from '../game/data'
import { art, CompassRose, nodeIcons } from './icons'

export function Atlas({
  g,
  dispatch,
  inspect,
}: {
  g: Game
  dispatch: (a: Action) => void
  inspect: (n: number) => void
}) {
  const region = REGIONS[g.region]
  const open = choices(g)
  const [pin, setPin] = useState(open[0])
  const selected = NODES[pin]
  const Icon = nodeIcons[selected.type]
  const reachable = open.includes(pin)
  return (
    <>
      <div className="atlas-layout">
        <section className="atlas-panel ornate" aria-label="地区路线地图">
          <div
            className="map-field"
            style={{ backgroundImage: 'url(' + art('realm-' + g.region) + ')' }}
          >
            <div className="map-caption">
              <span className="eyebrow">
                <i /> REGION {region.roman} / V
              </span>
              <h2>{region.name}</h2>
              <em>{region.en}</em>
            </div>
            <div className="map-north">
              <span>N</span>
              <CompassRose size={48} />
            </div>
            <svg
              className="tracks"
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {NODES.flatMap((n, i) =>
                n.to.map((j) => {
                  const t = NODES[j],
                    bend = (t.x - n.x) * 0.48
                  const d =
                    'M ' +
                    n.x +
                    ' ' +
                    n.y +
                    ' C ' +
                    (n.x + bend) +
                    ' ' +
                    n.y +
                    ' ' +
                    (t.x - bend) +
                    ' ' +
                    t.y +
                    ' ' +
                    t.x +
                    ' ' +
                    t.y
                  return (
                    <g
                      key={i + '-' + j}
                      className={
                        g.path.includes(i) && g.path.includes(j)
                          ? 'traversed'
                          : ''
                      }
                    >
                      <path className="route-shadow" d={d} />
                      <path className="route-line" d={d} />
                    </g>
                  )
                }),
              )}
            </svg>
            {NODES.map((n, i) => {
              const Glyph = nodeIcons[n.type],
                available = open.includes(i),
                past = g.path.includes(i)
              return (
                <button
                  key={i}
                  style={{ left: n.x + '%', top: n.y + '%' }}
                  aria-label={
                    region.sites[i] +
                    ' · ' +
                    nodeNames[n.type] +
                    (available ? ' · 可前往' : past ? ' · 已探索' : ' · 未抵达')
                  }
                  aria-pressed={i === pin}
                  onClick={() => setPin(i)}
                  className={[
                    'pin',
                    'pin-' + n.type,
                    available ? 'available' : '',
                    past ? 'visited' : '',
                    pin === i ? 'selected' : '',
                  ].join(' ')}
                >
                  <span className="pin-body">
                    <Glyph />
                  </span>
                  {past && <Check className="pin-check" size={13} />}
                  {(pin === i || n.type === 'boss') && (
                    <span className="pin-label">{region.sites[i]}</span>
                  )}
                </button>
              )
            })}
            <span className="map-plate">
              <Route size={13} /> {g.path.length} / 3 据点
            </span>
          </div>
          <div className="legend">
            {NODE_TYPES.map((k) => {
              const Glyph = nodeIcons[k]
              return (
                <span className={'key-' + k} key={k}>
                  <Glyph size={15} />
                  {nodeNames[k]}
                </span>
              )
            })}
          </div>
        </section>
        <aside className="atlas-aside">
          <div className="boss-panel ornate">
            <img src={art('boss-' + g.region)} alt={region.boss} />
            <div className="boss-shade" />
            <span className="boss-tag">
              <Crown size={14} /> 地区领主
            </span>
            <div className="boss-name">
              <div className="eyebrow">REALM GUARDIAN</div>
              <h3>{region.boss}</h3>
            </div>
          </div>
          <div className="encounter ornate" aria-live="polite">
            <div className="section-label">
              <Flag size={15} />
              {reachable
                ? '可前往的据点'
                : g.path.includes(pin)
                  ? '已探索的据点'
                  : '沿途据点'}
            </div>
            <div className="site-name">
              <Icon size={23} />
              <h3>{region.sites[pin]}</h3>
              <small>{nodeNames[selected.type]}</small>
            </div>
            <p>
              {selected.type === 'boss' ? region.rule : nodeInfo[selected.type]}
              {['town', 'elite', 'boss'].includes(selected.type) && (
                <strong className="goal-text">
                  目标{' '}
                  {
                    region.targets[
                      selected.type === 'boss'
                        ? 2
                        : selected.type === 'elite'
                          ? 1
                          : 0
                    ]
                  }{' '}
                  分
                </strong>
              )}
            </p>
            <button
              className="primary"
              disabled={!reachable}
              onClick={() => dispatch({ type: 'enter', node: pin })}
            >
              {reachable
                ? '前往' + region.sites[pin]
                : g.path.includes(pin)
                  ? '已经探索'
                  : '尚未抵达'}
              <ArrowRight size={17} />
            </button>
          </div>
        </aside>
      </div>
      <section className="realm-section">
        <div className="section-heading">
          <div>
            <Landmark size={19} />
            <h2>五境行程</h2>
            <span className="english">THE FIVE REALMS</span>
          </div>
          <span>地区 {g.region + 1} / 5</span>
        </div>
        <div className="realm-strip">
          {REGIONS.map((r, i) => (
            <button
              key={r.name}
              onClick={() => inspect(i)}
              className={'realm-tile ' + (i === g.region ? 'current' : '')}
              style={{ backgroundImage: 'url(' + art('thumb-' + i) + ')' }}
              aria-label={'查看' + r.name + '地区情报'}
            >
              <span className="tile-shade" />
              <span className="tile-state">
                {i === g.region ? (
                  <MapPin size={13} />
                ) : i < g.region ? (
                  <Check size={13} />
                ) : (
                  <LockKeyhole size={12} />
                )}
              </span>
              <div>
                <small>REGION {r.roman}</small>
                <strong>{r.name}</strong>
              </div>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

export function RealmDetails({ i }: { i: number }) {
  const region = REGIONS[i]
  return (
    <div className="realm-details">
      <img src={art('realm-' + i)} alt={region.name + '地形'} />
      <p>{region.lore}</p>
      <div className="detail-line">
        <Crown />
        <div>
          <strong>{region.boss}</strong>
          <p>{region.title}</p>
        </div>
      </div>
      <div className="detail-line">
        <ShieldHalf />
        <div>
          <strong>{region.law}</strong>
          <p>{region.rule}</p>
        </div>
      </div>
      <div className="detail-line">
        <ScrollText />
        <div>
          <strong>据点目标</strong>
          <p>
            城镇 {region.targets[0]} <ChevronRight size={11} /> 精英{' '}
            {region.targets[1]} <ChevronRight size={11} /> 领主{' '}
            {region.targets[2]} 分
          </p>
        </div>
      </div>
    </div>
  )
}
