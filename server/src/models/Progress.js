import mongoose from 'mongoose'

const phaseProjectSchema = new mongoose.Schema(
  {
    title: { type: String, default: '', maxlength: 140 },
    repoUrl: { type: String, default: '', maxlength: 500 },
    liveUrl: { type: String, default: '', maxlength: 500 },
    note: { type: String, default: '', maxlength: 600 },
    updatedAt: { type: String, default: '' },
  },
  { _id: false }
)

const progressSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    completedTopicIds: {
      type: [String],
      default: [],
    },
    // Parallel map: topicId -> ISO timestamp when marked complete.
    topicCompletedAt: {
      type: Map,
      of: String,
      default: () => new Map(),
    },
    // Personal plain-text notes keyed by topicId.
    topicNotes: {
      type: Map,
      of: String,
      default: () => new Map(),
    },
    // Bookmarked resource URLs (deduplicated).
    bookmarkedResourceUrls: {
      type: [String],
      default: [],
    },
    // Proof-of-work project links keyed by phaseId.
    phaseProjects: {
      type: Map,
      of: phaseProjectSchema,
      default: () => new Map(),
    },
    lastVisitedFieldId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

export const Progress = mongoose.model('Progress', progressSchema)
