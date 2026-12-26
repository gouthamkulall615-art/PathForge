/**
 * MapCanvas.jsx
 *
 * Canvas surface hosting the panning SVG layers (edges, dotted grid)
 * and HTML overlay nodes (PhaseHub, TopicNode, FinalNode).
 */

import { memo } from 'react'
import { Edges } from './Edges'
import { PhaseHub } from './PhaseHub'
import { TopicNode } from './TopicNode'
import { FinalNode } from './FinalNode'

function MapCanvasComponent({
  containerRef,
  contentRef,
  panZoomEvents,
  nodes,
  edges,
  bounds,
  completedSet,
  personalizedMap,
  selectedNodeId,
  hoveredNodeId,
  searchQuery,
  searchMatchedTopicIds,
  missingSkillTopicIds,
  isPersonalizedRoute,
  onSelectNode,
  onToggleExpandPhase,
  onHoverNode,
}) {
  const stageWidth = Math.max((bounds.maxX ?? bounds.width) + 120, bounds.width, 1000)
  const stageHeight = Math.max((bounds.maxY ?? bounds.height) + 120, bounds.height, 700)

  return (
    <div
      ref={containerRef}
      {...panZoomEvents}
      className="relative w-full h-[540px] sm:h-[620px] overflow-hidden rounded-3xl border border-[#cfe2fb] bg-[#f8fbff] shadow-[0_18px_40px_-26px_rgba(17,70,184,0.35)] cursor-grab active:cursor-grabbing select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
      style={{ touchAction: 'none' }}
      tabIndex={0}
      aria-label="Interactive career roadmap tree. Drag to pan, Ctrl+scroll or pinch to zoom, press 0 to fit the whole map."
    >
      {/* Subtle fixed background dot grid so margins never look like blank void */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(17, 70, 184, 0.14) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Transformed Stage Container */}
      <div
        ref={contentRef}
        className="absolute top-0 left-0 will-change-transform"
        style={{
          width: `${stageWidth}px`,
          height: `${stageHeight}px`,
        }}
      >
        {/* SVG Layer: Edges */}
        <svg
          className="absolute inset-0 pointer-events-none"
          width={stageWidth}
          height={stageHeight}
        >
          {/* Connector Edges */}
          <Edges
            edges={edges}
            completedSet={completedSet}
            hoveredNodeId={hoveredNodeId}
            isPersonalizedRoute={isPersonalizedRoute}
          />
        </svg>

        {/* HTML Nodes Layer */}
        <div className="absolute inset-0">
          {nodes.map((node) => {
            const isSelected = selectedNodeId === node.id
            const isHovered = hoveredNodeId === node.id
            const isDimmed =
              hoveredNodeId && !isHovered && node.id !== hoveredNodeId && node.phaseId !== hoveredNodeId
            const isSearchMatch =
              node.type === 'topic' && searchMatchedTopicIds?.has(node.topicId)
            const isMissingSkill =
              node.type === 'topic' && missingSkillTopicIds?.has(node.topicId)

            if (node.type === 'phase') {
              const personalizedPhase = personalizedMap?.get(node.phaseId) || null
              return (
                <div
                  key={node.id}
                  onMouseEnter={() => onHoverNode(node.id)}
                  onMouseLeave={() => onHoverNode(null)}
                >
                  <PhaseHub
                    node={node}
                    completedSet={completedSet}
                    personalizedPhase={personalizedPhase}
                    isSelected={isSelected}
                    isDimmed={isDimmed}
                    onSelect={onSelectNode}
                    onToggleExpand={onToggleExpandPhase}
                  />
                </div>
              )
            }

            if (node.type === 'topic') {
              const personalizedPhase = personalizedMap?.get(node.phaseId) || null
              return (
                <div
                  key={node.id}
                  onMouseEnter={() => onHoverNode(node.id)}
                  onMouseLeave={() => onHoverNode(null)}
                >
                  <TopicNode
                    node={node}
                    completedSet={completedSet}
                    personalizedPhase={personalizedPhase}
                    isSelected={isSelected}
                    isDimmed={isDimmed}
                    isSearchMatch={isSearchMatch}
                    isMissingSkill={isMissingSkill}
                    searchQuery={searchQuery}
                    onSelect={onSelectNode}
                  />
                </div>
              )
            }

            if (node.type === 'final') {
              return (
                <div
                  key={node.id}
                  onMouseEnter={() => onHoverNode(node.id)}
                  onMouseLeave={() => onHoverNode(null)}
                >
                  <FinalNode
                    node={node}
                    isSelected={isSelected}
                    isDimmed={isDimmed}
                    onSelect={onSelectNode}
                  />
                </div>
              )
            }

            return null
          })}
        </div>
      </div>
    </div>
  )
}

export const MapCanvas = memo(MapCanvasComponent)

