import { Router } from 'express'
import * as controller from '../controllers/chat.js'

const router = Router()

router.post('/', controller.ask)

export default router
