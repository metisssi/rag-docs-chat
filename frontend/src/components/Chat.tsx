import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { askQuestion } from '../api'
import type { Source } from '../api'

type Message = {
  id: number
  question: string
  answer: string
  sources: Source[]
}

type Props = {
  hasDocuments: boolean
}

const MAX_QUESTION_LENGTH = 1000

const Chat = ({ hasDocuments }: Props) => {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isAsking, setIsAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nextId = useRef(1)
  const endRef = useRef<HTMLDivElement>(null)

  // Прокручиваем к последнему сообщению, когда оно появилось
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmed = question.trim()

    if (trimmed.length === 0 || isAsking) return

    setError(null)
    setIsAsking(true)

    try {
      const { answer, sources } = await askQuestion(trimmed)

      setMessages((previous) => [
        ...previous,
        { id: nextId.current++, question: trimmed, answer, sources },
      ])
      setQuestion('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsAsking(false)
    }
  }

  return (
    <section className="card">
      <h2>Ask your documents</h2>

      {messages.map((message) => (
        <article key={message.id} className="message">
          <p className="question">{message.question}</p>
          <p className="answer">{message.answer}</p>

          {message.sources.length > 0 && (
            <details>
              <summary>Sources ({message.sources.length})</summary>
              <ul className="sources">
                {message.sources.map((source) => (
                  <li key={source.n}>
                    <strong>
                      [{source.n}] {source.filename}, page {source.page ?? '?'}
                    </strong>
                    <p>{source.snippet}...</p>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </article>
      ))}

      {isAsking && <p className="status">Thinking...</p>}
      {error && <p className="error">{error}</p>}
      <div ref={endRef} />

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={question}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder={
            hasDocuments ? 'Ask a question about your documents' : 'Upload a document first'
          }
          disabled={!hasDocuments || isAsking}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" disabled={!hasDocuments || isAsking || question.trim() === ''}>
          Ask
        </button>
      </form>
    </section>
  )
}

export default Chat
