import { Router } from 'express'
import multer from 'multer'
import * as controller from '../controllers/documents.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
})

const router = Router()

router.get('/', controller.list)
router.post('/', upload.single('file'), controller.upload)
router.delete('/:id', controller.remove)

export default router
