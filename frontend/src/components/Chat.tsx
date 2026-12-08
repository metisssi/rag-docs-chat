import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { askQuestion } from '../api'
import type { Source } from '../api'
import { ChevronIcon, SendIcon, SparkIcon } from './icons'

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

// Подсказки для пустого чата: по клику подставляются в поле ввода
const SUGGESTIONS = [
  'Summarize this document in a few sentences',
  'What are the main topics covered?',
  'List the key terms and their definitions',
]

const Chat = ({ hasDocuments }: Props) => {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isAsking, setIsAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nextId = useRef(1)
  const endRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Прокручиваем вниз, когда пришёл новый ответ или появился индикатор "Thinking"
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, isAsking])

  // Поле растёт вместе с текстом, но не выше 160px
  const resizeTextarea = () => {
    const element = textareaRef.current

    if (!element) return

    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`
  }

  useEffect(resizeTextarea, [question])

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

  // Enter отправляет, Shift+Enter делает перенос строки
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      formRef.current?.requestSubmit()
    }
  }

  const canSend = hasDocuments && !isAsking && question.trim() !== ''

  return (
    <section className="chat">
      <div className="chat__scroll">
        {messages.length === 0 && !isAsking ? (
          <div className="chat__empty">
            <span className="chat__empty-icon">
              <SparkIcon size={28} />
            </span>
            <h2>{hasDocuments ? 'Ask anything about your documents' : 'Upload a document first'}</h2>
            <p>
              {hasDocuments
                ? 'Answers come with sources, so you can check the exact page.'
                : 'Add a PDF in the panel on the left, then come back and ask questions.'}
            </p>

            {hasDocuments && (
              <div className="suggestions">
                {SUGGESTIONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setQuestion(text)
                      textareaRef.current?.focus()
                    }}
                  >
                    {text}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="messages">
            {messages.map((message) => (
              <article key={message.id} className="turn">
                <div className="bubble bubble--user">{message.question}</div>

                <div className="reply">
                  <span className="avatar" aria-hidden="true">
                    <SparkIcon size={16} />
                  </span>
                  <div className="reply__body">
                    <p className="reply__text">{message.answer}</p>

                    {message.sources.length > 0 && (
                      <div className="sources">
                        <p className="sources__title">Sources</p>
                        {message.sources.map((source) => (
                          <details key={source.n} className="source">
                            <summary>
                              <span className="source__num">{source.n}</span>
                              <span className="source__name">{source.filename}</span>
                              <span className="source__page">p. {source.page ?? '?'}</span>
                              <ChevronIcon />
                            </summary>
                            <p className="source__snippet">{source.snippet}...</p>
                          </details>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}

            {isAsking && (
              <div className="reply">
                <span className="avatar" aria-hidden="true">
                  <SparkIcon size={16} />
                </span>
                <div className="typing" role="status" aria-label="Thinking">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
          </div>
        )}

        <div ref={endRef} />
      </div>

      <div className="composer">
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        <form ref={formRef} className="composer__form" onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            rows={1}
            value={question}
            maxLength={MAX_QUESTION_LENGTH}
            placeholder={
              hasDocuments ? 'Ask a question about your documents' : 'Upload a document first'
            }
            disabled={!hasDocuments || isAsking}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button type="submit" className="send-btn" disabled={!canSend} aria-label="Send">
            <SendIcon />
          </button>
        </form>

        <p className="composer__hint">
          Enter to send, Shift+Enter for a new line
          {question.length > MAX_QUESTION_LENGTH * 0.8 &&
            ` · ${question.length}/${MAX_QUESTION_LENGTH}`}
        </p>
      </div>
    </section>
  )
}

export default Chat
