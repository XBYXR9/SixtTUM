import { useEffect, useRef, useState } from 'react';
import { postChatIntake } from '../api/backendApi.js';
import './IntakeChat.css';

const initialAssistantMessage =
  "Hi, I'm your SIXT SmartGuard assistant. I'll ask a few quick questions to find the best car and protection for you. What kind of trip are you planning?";

export default function IntakeChat({ onIntakeComplete }) {
  const [conversation, setConversation] = useState([
    { role: 'assistant', content: initialAssistantMessage },
  ]);
  const [intake, setIntake] = useState({});
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState('');
  const chatRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [conversation]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMessage = { role: 'user', content: input.trim() };
    const newConversation = [...conversation, userMessage];
    setConversation(newConversation);
    setInput('');
    setLoading(true);

    try {
      const response = await postChatIntake(newConversation, intake);
      const assistantMessage = response.assistantMessage || 'I am here to help.';
      const updatedIntake = response.updatedIntake || intake;
      const nextConversation = [...newConversation, { role: 'assistant', content: assistantMessage }];

      setConversation(nextConversation);
      setIntake(updatedIntake);

      if (response.done && typeof onIntakeComplete === 'function') {
        onIntakeComplete(updatedIntake);
      }
    } catch (error) {
      const fallback = 'Something went wrong reaching the assistant. Please try again.';
      setConversation((prev) => [...prev, { role: 'assistant', content: fallback }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-card">
      <div className="chat-window" ref={chatRef}>
        {conversation.map((message, idx) => (
          <div key={idx} className={`chat-row ${message.role === 'assistant' ? 'assistant' : 'user'}`}>
            <div className="bubble">{message.content}</div>
          </div>
        ))}
        {loading && (
          <div className="chat-row assistant">
            <div className="bubble muted">Thinking...</div>
          </div>
        )}
      </div>
      <div className="chat-input">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message"
          rows={2}
        />
        <button onClick={sendMessage} disabled={loading}>
          Send
        </button>
      </div>
    </div>
  );
}
