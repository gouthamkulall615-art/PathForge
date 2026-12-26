import { useState } from 'react'
import { FolderGit2, Globe, ExternalLink, Pencil, Trash2, Check, Plus } from 'lucide-react'
import { useProgress } from '../contexts/ProgressContext'

/**
 * Compact Proof-of-Work project card anchored to a single `phaseId`.
 * Allows learners to save a project title, GitHub repo link, live demo link, and short reflection.
 */
export default function PhaseProjectCard({ phaseId, phaseLabel }) {
  const { phaseProjects, savePhaseProject, clearPhaseProject } = useProgress()
  const saved = phaseProjects[phaseId] || null

  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [liveUrl, setLiveUrl] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const startEditing = () => {
    setTitle(saved?.title || '')
    setRepoUrl(saved?.repoUrl || '')
    setLiveUrl(saved?.liveUrl || '')
    setNote(saved?.note || '')
    setError('')
    setEditing(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const result = savePhaseProject(phaseId, { title, repoUrl, liveUrl, note })
    if (!result.ok) {
      setError(result.error || 'Could not save project.')
      return
    }
    setError('')
    setEditing(false)
  }

  const handleRemove = () => {
    clearPhaseProject(phaseId)
    setEditing(false)
    setError('')
  }

  return (
    <div className="rounded-2xl border border-[#cfe2fb]/90 bg-[#f5f7fa]/80 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FolderGit2 className="h-4 w-4 text-[#1146b8] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <h4 className="font-display text-sm font-semibold text-[#0a2a72] truncate">
            Proof of work {phaseLabel ? `· ${phaseLabel}` : ''}
          </h4>
        </div>

        {!editing && saved && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={startEditing}
              aria-label="Edit proof-of-work project"
              className="p-1.5 rounded-lg text-[#4a6490] hover:text-[#1146b8] hover:bg-[#e3efff] transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Remove proof-of-work project"
              className="p-1.5 rounded-lg text-[#4a6490] hover:text-red-600 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>

      {!editing && !saved && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#4a6490] leading-relaxed">
            Built something for this phase? Attach your GitHub repo or live demo to track shipped work on your profile.
          </p>
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-[#cfe2fb] bg-white hover:border-[#5aa6f7] text-xs font-semibold text-[#1146b8] transition-colors shrink-0"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Add project
          </button>
        </div>
      )}

      {!editing && saved && (
        <div className="rounded-xl border border-[#cfe2fb]/80 bg-white p-3.5 space-y-2.5">
          {saved.title && (
            <p className="text-sm font-semibold text-[#0a2a72]">{saved.title}</p>
          )}
          {saved.note && (
            <p className="text-xs text-[#35507f] leading-relaxed">{saved.note}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {saved.repoUrl && (
              <a
                href={saved.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e3efff] hover:bg-[#cfe2fb] text-[11px] font-semibold text-[#1146b8] transition-colors"
              >
                <FolderGit2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                GitHub repo
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
              </a>
            )}
            {saved.liveUrl && (
              <a
                href={saved.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1146b8] hover:bg-[#0a2a72] text-[11px] font-semibold text-white transition-colors"
              >
                <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
                Live demo
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
              </a>
            )}
          </div>
        </div>
      )}

      {editing && (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            placeholder="Project title (e.g. Responsive Portfolio Site)"
            aria-label="Project title"
            className="w-full rounded-xl border border-[#cfe2fb] bg-white px-3 py-2 text-xs text-[#0a2a72] placeholder:text-[#7c91b8] focus:outline-none focus:ring-2 focus:ring-[#1d6fe0]/50"
          />

          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              maxLength={500}
              placeholder="https://github.com/you/project"
              aria-label="GitHub repository URL"
              className="w-full rounded-xl border border-[#cfe2fb] bg-white px-3 py-2 text-xs text-[#0a2a72] placeholder:text-[#7c91b8] focus:outline-none focus:ring-2 focus:ring-[#1d6fe0]/50"
            />
            <input
              type="url"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              maxLength={500}
              placeholder="https://your-demo.vercel.app (optional)"
              aria-label="Live demo URL"
              className="w-full rounded-xl border border-[#cfe2fb] bg-white px-3 py-2 text-xs text-[#0a2a72] placeholder:text-[#7c91b8] focus:outline-none focus:ring-2 focus:ring-[#1d6fe0]/50"
            />
          </div>

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={600}
            rows={2}
            placeholder="Short reflection or what you learned (optional)"
            aria-label="Project reflection note"
            className="w-full resize-y rounded-xl border border-[#cfe2fb] bg-white px-3 py-2 text-xs text-[#0a2a72] placeholder:text-[#7c91b8] focus:outline-none focus:ring-2 focus:ring-[#1d6fe0]/50"
          />

          {error && (
            <p className="text-[11px] font-medium text-red-600">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false)
                setError('')
              }}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#4a6490] hover:text-[#0a2a72] hover:bg-[#e3efff] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold text-white shadow-[0_8px_18px_-8px_rgba(17,70,184,0.85)] hover:brightness-110 transition-all"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
              Save project
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
