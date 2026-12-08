import 'dotenv/config'
import app from './app.js'
import { failInterrupted } from './repositories/documents.js'

const port = process.env.PORT ?? 3001

// Документы, которые не успели обработаться до перезапуска, помечаем как неудавшиеся
await failInterrupted()

app.listen(port, () => console.log(`API on port ${port}`))
