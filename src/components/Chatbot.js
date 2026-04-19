import { useEffect, useRef, useState } from "react";
import { sendChatMessage } from "../services/api";

function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hey! Ask me anything about studying abroad — universities, loans, visa, ROI, you name it." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const userMsg = { role: "user", content: text };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const reply = await sendChatMessage(next.filter((m) => m.role !== "assistant" || next.indexOf(m) > 0));
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <>
      {open && (
        <div className="cb-drawer">
          <div className="cb-header">
            <span>Study Advisor</span>
            <button className="cb-close" onClick={() => setOpen(false)}>✕</button>
          </div>

          <div className="cb-messages">
            {messages.map((m, i) => (
              <div key={i} className={`cb-msg cb-msg--${m.role}`}>
                {m.content}
              </div>
            ))}
            {loading && (
              <div className="cb-msg cb-msg--assistant cb-typing">
                <span /><span /><span />
              </div>
            )}
            {error && <p className="cb-error">{error}</p>}
            <div ref={bottomRef} />
          </div>

          <div className="cb-input-row">
            <textarea
              className="cb-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask anything…"
            />
            <button className="cb-send" onClick={send} disabled={loading || !input.trim()}>
              ↑
            </button>
          </div>
        </div>
      )}

      <button className="cb-fab" onClick={() => setOpen((o) => !o)} aria-label="Open chat">
        {open ? "✕" : "💬"}
      </button>
    </>
  );
}

export default Chatbot;
