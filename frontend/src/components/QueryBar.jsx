import { Sparkles } from "lucide-react";
import { useState } from "react";

export function QueryBar({ onSubmit }) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;

    setLoading(true);
    setError("");
    const result = await onSubmit(trimmed);
    setLoading(false);
    if (!result.ok) {
      setError(result.message ?? "Could not answer that question.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="query-bar">
      <input
        type="text"
        placeholder="Ask a question…"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        aria-label="Natural language query"
      />
      <button type="submit" className="icon-button" disabled={loading} aria-label="Ask">
        <Sparkles size={16} aria-hidden="true" />
        <span className="icon-button__text">{loading ? "Asking…" : "Ask"}</span>
      </button>
      {error && (
        <p role="alert" className="query-error">
          {error}
        </p>
      )}
    </form>
  );
}
