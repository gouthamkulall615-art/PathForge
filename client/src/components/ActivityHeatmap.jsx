import { useMemo, useState } from 'react'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const LEVEL_CLASSES = {
  [-1]: 'bg-transparent border-transparent pointer-events-none',
  0: 'bg-[#edf3fb] border-[#d8e6fa]',
  1: 'bg-[#bfe0ff] border-[#96cafc]',
  2: 'bg-[#6fb0f8] border-[#4b96eb]',
  3: 'bg-[#1d6fe0] border-[#1159bd]',
  4: 'bg-[#0a2a72] border-[#061c50]',
}

const MONTH_FMT = new Intl.DateTimeFormat('en-US', { month: 'short' })
const FULL_DATE_FMT = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export default function ActivityHeatmap({ weekColumns = [] }) {
  const [hoveredCell, setHoveredCell] = useState(null)

  const monthLabels = useMemo(() => {
    const labels = []
    let lastMonth = -1
    weekColumns.forEach((col, colIdx) => {
      const firstReal = col.find((c) => !c.isFuture)
      if (!firstReal) return
      const m = firstReal.date.getMonth()
      if (m !== lastMonth) {
        labels.push({ colIdx, label: MONTH_FMT.format(firstReal.date) })
        lastMonth = m
      }
    })
    return labels
  }, [weekColumns])

  return (
    <div className="space-y-3">
      {/* Live hovered cell readout (keeps layout stable, works cleanly on touch/keyboard too) */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#4a6490] min-h-[1.25rem]">
        <span className="tabular-nums">
          {hoveredCell ? (
            <>
              <span className="font-semibold text-[#0a2a72]">
                {hoveredCell.count} {hoveredCell.count === 1 ? 'topic' : 'topics'} forged
              </span>{' '}
              on {FULL_DATE_FMT.format(hoveredCell.date)}
            </>
          ) : (
            'Hover or focus any day to inspect completed topics.'
          )}
        </span>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4a6490]">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              aria-hidden="true"
              className={`h-3 w-3 rounded-[4px] border ${LEVEL_CLASSES[lvl]}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Scrollable grid wrapper */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-block min-w-max">
          {/* Month headers */}
          <div className="flex ml-9 mb-1.5 h-4 relative">
            {monthLabels.map((item) => (
              <span
                key={`${item.colIdx}-${item.label}`}
                style={{ left: `${item.colIdx * 18}px` }}
                className="absolute text-[10px] font-semibold text-[#4a6490] whitespace-nowrap"
              >
                {item.label}
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            {/* Weekday axis */}
            <div className="flex flex-col justify-between py-0.5 text-[10px] font-medium text-[#6a80a8] w-7 shrink-0">
              {DAY_LABELS.map((label, idx) => (
                <span key={label} className="h-[14px] leading-[14px]">
                  {idx % 2 === 1 ? label : ''}
                </span>
              ))}
            </div>

            {/* Week columns */}
            <div
              className="flex gap-1"
              role="grid"
              aria-label="Activity heatmap"
              onMouseLeave={() => setHoveredCell(null)}
            >
              {weekColumns.map((col, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-1" role="row">
                  {col.map((cell) => {
                    if (cell.isFuture) {
                      return (
                        <span
                          key={cell.dateKey}
                          aria-hidden="true"
                          className="h-[14px] w-[14px] rounded-[4px] border border-transparent"
                        />
                      )
                    }
                    const label = `${cell.count} ${cell.count === 1 ? 'topic' : 'topics'} forged on ${FULL_DATE_FMT.format(cell.date)}`
                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        role="gridcell"
                        aria-label={label}
                        title={label}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onFocus={() => setHoveredCell(cell)}
                        onBlur={() => setHoveredCell(null)}
                        className={`h-[14px] w-[14px] rounded-[4px] border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-offset-1 ${LEVEL_CLASSES[cell.level]} ${
                          cell.isToday ? 'ring-1 ring-[#0a2a72] ring-offset-1' : ''
                        }`}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
