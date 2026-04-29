import { useState, useEffect, useRef } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { chatAPI } from '../services/api';
import { useUser } from '../context/UserContext';

// ── Typing indicator component ───────────────────────────
const TypingIndicator = () => (
  <div className="message-row assistant">
    <div className="message-bubble">
      <div className="typing-indicator">
        <div className="typing-dot" />
        <div className="typing-dot" />
        <div className="typing-dot" />
      </div>
    </div>
  </div>
);

// ── Single message bubble ────────────────────────────────
const MessageBubble = ({ role, content }) => (
  <div className={`message-row ${role}`}>
    <div
      className="message-bubble"
      dangerouslySetInnerHTML={{ __html: formatMessage(content) }}
    />
  </div>
);

// Simple markdown-like formatter (bold, bullets)
function formatMessage(text) {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^### (.+)$/gm, '<strong>$1</strong>')
    .replace(/^## (.+)$/gm, '<strong>$1</strong>')
    .replace(/^# (.+)$/gm, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^\* (.+)$/gm, '<li>$1</li>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n/g, '<br/>');
}

// ── Suggestions for empty chat ───────────────────────────
const SUGGESTIONS = [
  '💼 Review my career goals',
  '📚 Create a study plan for React',
  '🎯 How to improve my skills?',
  '📅 Help me plan my week',
];

export default function ChatPage() {
  const { user, logout } = useUser();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [activeConvoId, setActiveConvoId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeExpert, setActiveExpert] = useState('GENERAL');
  const [loadingConvos, setLoadingConvos] = useState(true);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, []);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const loadConversations = async () => {
    try {
      const res = await chatAPI.getConversations();
      setConversations(res.data.conversations);
    } catch (e) {
      console.error('Failed to load conversations', e);
    } finally {
      setLoadingConvos(false);
    }
  };

  const openConversation = async (id) => {
    setActiveConvoId(id);
    try {
      const res = await chatAPI.getConversation(id);
      setMessages(res.data.conversation.messages);
    } catch (e) {
      console.error('Failed to load conversation', e);
    }
  };

  const startNewChat = async () => {
    try {
      const res = await chatAPI.createConversation();
      const newConvo = res.data.conversation;
      setConversations((prev) => [newConvo, ...prev]);
      setActiveConvoId(newConvo.id);
      setMessages([]);
    } catch (e) {
      console.error('Failed to create conversation', e);
    }
  };

  const deleteConversation = async (e, id) => {
    e.stopPropagation();
    try {
      await chatAPI.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvoId === id) {
        setActiveConvoId(null);
        setMessages([]);
      }
    } catch (e) {
      console.error('Failed to delete conversation', e);
    }
  };

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || isTyping) return;

    // If no active conversation, create one first
    let convoId = activeConvoId;
    if (!convoId) {
      try {
        const res = await chatAPI.createConversation();
        convoId = res.data.conversation.id;
        setActiveConvoId(convoId);
        setConversations((prev) => [res.data.conversation, ...prev]);
      } catch (e) {
        console.error('Failed to create conversation', e);
        return;
      }
    }

    // Optimistically add user message
    const userMsg = { id: Date.now(), role: 'user', content: msg };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await chatAPI.sendMessage(convoId, msg);
      const aiMsg = { id: res.data.aiMessageId, role: 'assistant', content: res.data.reply };
      setMessages((prev) => [...prev, aiMsg]);
      
      if (res.data.intent) {
        setActiveExpert(res.data.intent);
      }

      // Update conversation title if first message
      if (messages.length === 0) {
        await loadConversations();
      }
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: 'assistant', content: '⚠️ Something went wrong. Please try again.' },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const activeConvo = conversations.find((c) => c.id === activeConvoId);
  const userInitial = user?.email?.[0]?.toUpperCase() || 'U';

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">🧠</div>
            Aurion
          </div>
          <button id="btn-new-chat" className="btn-new-chat" onClick={startNewChat}>
            <span>＋</span> New Chat
          </button>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          <NavLink to="/chat" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            💬 Chat
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            👤 My Profile
          </NavLink>
        </nav>

        {/* Conversations list */}
        <div className="sidebar-convos">
          {!loadingConvos && conversations.length > 0 && (
            <>
              <div className="sidebar-section-title">Recent</div>
              {conversations.map((c) => (
                <div
                  key={c.id}
                  className={`convo-item${activeConvoId === c.id ? ' active' : ''}`}
                  onClick={() => openConversation(c.id)}
                >
                  <span className="convo-title">{c.title}</span>
                  <button
                    className="convo-delete"
                    onClick={(e) => deleteConversation(e, c.id)}
                    title="Delete"
                  >
                    ×
                  </button>
                </div>
              ))}
            </>
          )}
        </div>

        {/* User footer */}
        <div className="sidebar-footer">
          <div className="user-info" onClick={() => navigate('/profile')}>
            <div className="user-avatar">{userInitial}</div>
            <span className="user-email">{user?.email}</span>
            <button
              className="btn-logout"
              onClick={(e) => { e.stopPropagation(); logout(); }}
              title="Logout"
            >
              ⏏
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main chat area ── */}
      <main className="main-content">
        {/* Header */}
        <div className="chat-header">
          <div className="status-dot" />
          <div className="chat-header-title">
            {activeConvo?.title || 'Aurion — Your AI Growth Assistant'}
          </div>
          
          {/* Expert Badge */}
          <div className={`expert-badge ${activeExpert.toLowerCase()}`}>
            {activeExpert === 'CAREER' && '💼 Career Expert'}
            {activeExpert === 'LEARNING' && '📚 Learning Expert'}
            {activeExpert === 'GENERAL' && '🧠 Aurion General'}
          </div>
        </div>

        {/* Messages */}
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="empty-chat">
              <div className="empty-chat-icon">🧠</div>
              <div className="empty-chat-title">Hello, I'm Aurion</div>
              <div className="empty-chat-sub">
                Your personal AI built to help you grow. Ask me anything about your goals, learning, or career.
              </div>
              <div className="suggestion-chips">
                {SUGGESTIONS.map((s) => (
                  <button key={s} className="chip" onClick={() => sendMessage(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <MessageBubble key={msg.id} role={msg.role} content={msg.content} />
            ))
          )}
          {isTyping && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="chat-input-area">
          <div className="chat-input-wrapper">
            <textarea
              ref={textareaRef}
              id="chat-input"
              className="chat-textarea"
              placeholder="Ask Aurion anything… (Enter to send, Shift+Enter for newline)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={isTyping}
            />
            <button
              id="btn-send"
              className="btn-send"
              onClick={() => sendMessage()}
              disabled={!input.trim() || isTyping}
              title="Send message"
            >
              ➤
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
