import { Router } from 'express'
import { getAiStatus, generateStudyBrief } from '../controllers/aiController.js'
import { optionalAuth } from '../middleware/authMiddleware.js'
import { createRateLimiter } from '../middleware/rateLimit.js'

const router = Router()

const studyBriefLimiter = createRateLimiter({
  windowMs: 60 * 60_000, // 1 hour
  max: 15,
  message: 'AI study brief limit reached for this hour. Please try again later.',
})

router.get('/status', getAiStatus)
router.post('/study-brief', studyBriefLimiter, optionalAuth, generateStudyBrief)

export default router
