import { Router } from 'express'
import { googleLogin, logout, getMe } from '../controllers/authController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

// Public: exchange a verified Google ID token for a 30-day session JWT cookie
router.post('/google', googleLogin)

// Public: clear the session cookie
router.post('/logout', logout)

// Protected: fetch current authenticated user
router.get('/me', requireAuth, getMe)

export default router
