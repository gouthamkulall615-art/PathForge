import { Check, Flame, Route } from 'lucide-react'
import FieldIcon from '../FieldIcon'
import { SHARE_FORMATS } from '../../lib/shareStats'

const HEAT_STYLES = {
  cold: {
    bg: '#11141c',
    border: 'rgba(255, 255, 255, 0.10)',
    dotBg: '#252b3b',
    dotBorder: 'rgba(255, 255, 255, 0.22)',
    indexColor: '#6f788d',
    titleColor: '#98a1b5',
    badgeText: '#6f788d',
    glow: 'none',
  },
  heating: {
    bg: '#16171d',
    border: 'rgba(224, 160, 58, 0.55)',
    dotBg: 'rgba(224, 160, 58, 0.16)',
    dotBorder: '#e0a03a',
    indexColor: '#e0a03a',
    titleColor: '#eef0f5',
    badgeText: '#e0a03a',
    glow: '0 0 18px rgba(224, 160, 58, 0.12)',
  },
  forged: {
    bg: 'rgba(10, 102, 194, 0.16)',
    border: '#0A66C2',
    dotBg: '#0A66C2',
    dotBorder: '#0A66C2',
    indexColor: '#7cb8f7',
    titleColor: '#ffffff',
    badgeText: '#7cb8f7',
    glow: '0 0 24px rgba(10, 102, 194, 0.28)',
  },
}

/**
 * Engineering-blueprint share card rendered at exact pixel dimensions (1200x630 or 1080x1080).
 * Always uses the dark Forge palette regardless of active app theme.
 */
export default function ShareCard({
  ref,
  field,
  stats,
  format = 'landscape',
  streak = null,
  siteHost = 'path-forge-amber.vercel.app',
  heatBarRef = null,
}) {
  if (!field || !stats) return null

  const dims = SHARE_FORMATS[format] || SHARE_FORMATS.landscape
  const isSquare = dims.id === 'square'
  const {
    percent = 0,
    topicsDone = 0,
    topicsTotal = 0,
    phasesForged = 0,
    phasesTotal = 0,
    phaseStates = [],
  } = stats

  const isFullyForged = percent === 100
  const trackCode = String(field.id || 'track').toUpperCase()

  return (
    <div
      ref={ref}
      style={{
        width: `${dims.width}px`,
        height: `${dims.height}px`,
        backgroundColor: '#0b0d14',
        color: '#eef0f5',
        fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isSquare ? '56px' : '48px 56px',
        boxSizing: 'border-box',
      }}
    >
      {/* Blueprint CSS grid backdrop */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle technical corner accent bar */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(90deg, #0A66C2 0%, rgba(10, 102, 194, 0.25) 65%, transparent 100%)',
        }}
      />

      {/* Outer hairline engineering frame */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '20px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '16px',
          pointerEvents: 'none',
        }}
      />

      {/* TOP BAR: Telemetry eyebrow + status badge */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
            fontSize: '13px',
            letterSpacing: '0.04em',
            color: '#8a93a6',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '2px',
              backgroundColor: '#0A66C2',
            }}
          />
          <span>THE FORGE // PROGRESS SNAPSHOT</span>
          <span style={{ color: 'rgba(255,255,255,0.22)' }}>/</span>
          <span style={{ color: '#cbd5e1' }}>TRACK_{trackCode}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {typeof streak === 'number' && streak > 0 && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                backgroundColor: 'rgba(224, 160, 58, 0.12)',
                border: '1px solid rgba(224, 160, 58, 0.35)',
                fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                fontSize: '13px',
                fontWeight: 600,
                color: '#e0a03a',
              }}
            >
              <Flame style={{ width: '15px', height: '15px' }} strokeWidth={1.75} />
              <span>{streak}d streak</span>
            </div>
          )}

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '6px 14px',
              borderRadius: '8px',
              backgroundColor: isFullyForged ? 'rgba(10, 102, 194, 0.22)' : '#11141c',
              border: `1px solid ${isFullyForged ? '#0A66C2' : 'rgba(255, 255, 255, 0.12)'}`,
              fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.04em',
              color: isFullyForged ? '#7cb8f7' : '#cbd5e1',
            }}
          >
            <span>{isFullyForged ? 'TRACK FORGED' : 'IN THE FORGE'}</span>
          </div>
        </div>
      </div>

      {/* HERO SECTION: Track title + Big Percentage / Stats */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: isSquare ? 'column' : 'row',
          alignItems: isSquare ? 'stretch' : 'flex-end',
          justifyContent: 'space-between',
          gap: isSquare ? '32px' : '40px',
          marginTop: isSquare ? '12px' : '0',
        }}
      >
        {/* Left: Track Icon & Name */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '16px' }}>
            <div
              style={{
                width: isSquare ? '68px' : '60px',
                height: isSquare ? '68px' : '60px',
                borderRadius: '14px',
                backgroundColor: 'rgba(10, 102, 194, 0.14)',
                border: '1px solid rgba(10, 102, 194, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#4da3ff',
                flexShrink: 0,
              }}
            >
              <FieldIcon fieldId={field.id} className={isSquare ? 'w-8 h-8' : 'w-7 h-7'} strokeWidth={1.6} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                  fontSize: '12px',
                  letterSpacing: '0.04em',
                  color: '#4da3ff',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                }}
              >
                ENGINEERING ROADMAP
              </div>
              <h2
                style={{
                  fontFamily: "'Bricolage Grotesque', ui-sans-serif, system-ui, sans-serif",
                  margin: 0,
                  fontSize: isSquare ? '48px' : '42px',
                  fontWeight: 700,
                  lineHeight: 1.08,
                  letterSpacing: '-0.025em',
                  color: '#ffffff',
                }}
              >
                {field.name}
              </h2>
            </div>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: isSquare ? '20px' : '17px',
              lineHeight: 1.5,
              color: '#8a93a6',
              maxWidth: isSquare ? '100%' : '600px',
            }}
          >
            {field.desc}
          </p>
        </div>

        {/* Right (or metric cards in Square): Completion & Topics */}
        {isSquare ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '16px',
            }}
          >
            <div
              style={{
                backgroundColor: '#11141c',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '22px 24px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                  fontSize: '12px',
                  letterSpacing: '0.04em',
                  color: '#8a93a6',
                  marginBottom: '8px',
                }}
              >
                COMPLETION
              </div>
              <div
                style={{
                  fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                  fontSize: '46px',
                  fontWeight: 700,
                  lineHeight: 1,
                  color: '#ffffff',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {percent}
                <span style={{ color: '#0A66C2', fontSize: '28px', marginLeft: '2px' }}>%</span>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#11141c',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '22px 24px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                  fontSize: '12px',
                  letterSpacing: '0.04em',
                  color: '#8a93a6',
                  marginBottom: '8px',
                }}
              >
                TOPICS DONE
              </div>
              <div
                style={{
                  fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                  fontSize: '46px',
                  fontWeight: 700,
                  lineHeight: 1,
                  color: '#ffffff',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {topicsDone}
                <span style={{ color: '#6f788d', fontSize: '22px', fontWeight: 500 }}>
                  /{topicsTotal}
                </span>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#11141c',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '22px 24px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                  fontSize: '12px',
                  letterSpacing: '0.04em',
                  color: '#8a93a6',
                  marginBottom: '8px',
                }}
              >
                PHASES FORGED
              </div>
              <div
                style={{
                  fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                  fontSize: '46px',
                  fontWeight: 700,
                  lineHeight: 1,
                  color: '#ffffff',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {phasesForged}
                <span style={{ color: '#6f788d', fontSize: '22px', fontWeight: 500 }}>
                  {' '}of {phasesTotal}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: '#11141c',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '14px',
              padding: '20px 28px',
              minWidth: '330px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                fontSize: '72px',
                fontWeight: 700,
                lineHeight: 0.95,
                letterSpacing: '-0.03em',
                color: '#ffffff',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {percent}
              <span style={{ color: '#0A66C2', fontSize: '38px', marginLeft: '3px' }}>%</span>
            </div>
            <div
              style={{
                marginTop: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                fontSize: '13px',
                color: '#8a93a6',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span>
                <strong style={{ color: '#eef0f5', fontWeight: 600 }}>{topicsDone}</strong>/{topicsTotal} topics done
              </span>
              <span style={{ color: 'rgba(255,255,255,0.2)' }}>|</span>
              <span>
                <strong style={{ color: '#eef0f5', fontWeight: 600 }}>{phasesForged}</strong> of {phasesTotal} phases
              </span>
            </div>
          </div>
        )}
      </div>

      {/* HEAT PROGRESS BAR + PHASE NODES */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          backgroundColor: '#11141c',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '14px',
          padding: isSquare ? '28px' : '22px 26px',
          display: 'flex',
          flexDirection: 'column',
          gap: isSquare ? '26px' : '18px',
        }}
      >
        {/* Heat Bar */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '10px',
              fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
              fontSize: '12px',
            }}
          >
            <span style={{ color: '#cbd5e1', letterSpacing: '0.04em', fontWeight: 600 }}>
              FORGE HEAT PROGRESSION
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: '#8a93a6' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '99px', backgroundColor: '#475569' }} />
                Cold
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '99px', backgroundColor: '#e0a03a' }} />
                Heating
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#7cb8f7' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '99px', backgroundColor: '#0A66C2' }} />
                Forged
              </span>
            </div>
          </div>

          <div
            style={{
              width: '100%',
              height: isSquare ? '14px' : '12px',
              borderRadius: '999px',
              backgroundColor: '#1a1e28',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div
              ref={heatBarRef}
              style={{
                width: `${Math.max(percent, 2)}%`,
                height: '100%',
                borderRadius: '999px',
                background:
                  percent === 100
                    ? 'linear-gradient(90deg, #334155 0%, #e0a03a 42%, #0A66C2 100%)'
                    : 'linear-gradient(90deg, #3b4659 0%, #e0a03a 55%, #0A66C2 100%)',
                boxShadow: '0 0 14px rgba(10, 102, 194, 0.45)',
                transformOrigin: '0% 50%',
              }}
            />
          </div>
        </div>

        {/* Phase Nodes Row / Grid */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px',
              fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
              fontSize: '12px',
              color: '#8a93a6',
            }}
          >
            <span>PHASES FORGED ({phasesForged} OF {phasesTotal})</span>
            <span>{topicsDone} OF {topicsTotal} MILESTONES</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isSquare
                ? 'repeat(2, minmax(0, 1fr))'
                : `repeat(${Math.min(Math.max(phaseStates.length, 1), 5)}, minmax(0, 1fr))`,
              gap: isSquare ? '14px' : '12px',
            }}
          >
            {phaseStates.map((phase, idx) => {
              const hs = HEAT_STYLES[phase.heatState] || HEAT_STYLES.cold
              const num = String(idx + 1).padStart(2, '0')
              return (
                <div
                  key={phase.phaseId}
                  style={{
                    backgroundColor: hs.bg,
                    border: `1px solid ${hs.border}`,
                    boxShadow: hs.glow,
                    borderRadius: '10px',
                    padding: isSquare ? '16px 18px' : '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '10px',
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                        fontSize: '11px',
                        fontWeight: 600,
                        color: hs.indexColor,
                      }}
                    >
                      PH_{num}
                    </span>

                    <div
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '6px',
                        backgroundColor: hs.dotBg,
                        border: `1px solid ${hs.dotBorder}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        flexShrink: 0,
                      }}
                    >
                      {phase.heatState === 'forged' ? (
                        <Check style={{ width: '12px', height: '12px' }} strokeWidth={2.5} />
                      ) : phase.heatState === 'heating' ? (
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '99px',
                            backgroundColor: '#e0a03a',
                          }}
                        />
                      ) : (
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '99px',
                            backgroundColor: '#525b70',
                          }}
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: isSquare ? '15px' : '13px',
                        fontWeight: 600,
                        color: hs.titleColor,
                        lineHeight: 1.3,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {phase.name}
                    </div>
                    <div
                      style={{
                        marginTop: '4px',
                        fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                        fontSize: '11px',
                        color: hs.badgeText,
                        textTransform: 'uppercase',
                      }}
                    >
                      {phase.heatState} · {phase.done}/{phase.total}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* FOOTER BAR: PathForge Logo Mark, Name & URL */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '18px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              backgroundColor: '#0A66C2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <Route style={{ width: '18px', height: '18px' }} strokeWidth={1.8} />
          </div>
          <div>
            <div style={{ fontFamily: "'Bricolage Grotesque', ui-sans-serif, system-ui, sans-serif", fontSize: '16px', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.01em' }}>
              PathForge
            </div>
            <div
              style={{
                fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
                fontSize: '11px',
                color: '#8a93a6',
              }}
            >
              Open-source engineering roadmaps
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            fontFamily: "'Instrument Sans', ui-sans-serif, system-ui, sans-serif",
            fontSize: '13px',
            color: '#cbd5e1',
          }}
        >
          <span>{siteHost}</span>
          <span
            style={{
              padding: '4px 8px',
              borderRadius: '6px',
              backgroundColor: '#1a1e28',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: '11px',
              color: '#8a93a6',
            }}
          >
            {dims.dimensionsLabel}
          </span>
        </div>
      </div>
    </div>
  )
}
