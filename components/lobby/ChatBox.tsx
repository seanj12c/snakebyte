'use client'

import { useState, useRef, useEffect } from 'react'

interface ChatBoxProps {
  messages: { userId: string; username: string; text: string; timestamp: number }[]
  onSend: (text: string) => void
  collapsed?: boolean
}

export default function ChatBox({ messages, onSend, collapsed = false }: ChatBoxProps) {
  const [text, setText] = useState('')
  const [isOpen, setIsOpen] = useState(!collapsed)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = () => {
    if (!text.trim()) return
    onSend(text.trim())
    setText('')
  }

  return (
    <div className={`chatbox ${isOpen ? 'open' : 'collapsed'}`}>
      <button className="chatbox-toggle" onClick={() => setIsOpen(!isOpen)}>
        💬 Chat {!isOpen && messages.length > 0 && <span className="chat-badge">{messages.length}</span>}
      </button>

      {isOpen && (
        <>
          <div className="chatbox-messages">
            {messages.length === 0 && (
              <p className="chat-empty">No messages yet...</p>
            )}
            {messages.map((msg, i) => (
              <div key={i} className="chat-msg">
                <span className="chat-author">{msg.username}:</span>
                <span className="chat-text">{msg.text}</span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="chatbox-input">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type a message..."
              maxLength={200}
            />
            <button onClick={handleSend} className="chat-send-btn">
              ➤
            </button>
          </div>
        </>
      )}
    </div>
  )
}
