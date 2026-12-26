import mongoose from 'mongoose'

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
    // Kept separate from `completedTopicIds` for 100% backward compatibility.
    topicCompletedAt: {
      type: Map,
      of: String,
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
