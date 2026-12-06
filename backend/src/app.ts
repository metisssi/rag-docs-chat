import express from 'express'
import cors from 'cors'
import documentsRouter from './routes/documents.js'
import chatRouter from './routes/chat.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true }))
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ status: 'ok' })
})
app.use('/documents', documentsRouter)
app.use('/chat', chatRouter)

app.use(errorHandler)

export default app
