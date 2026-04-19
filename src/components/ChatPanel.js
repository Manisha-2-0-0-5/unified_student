import { useState } from "react";
import mammoth from "mammoth";
import * as pdfjsLib from "pdfjs-dist";
import { extractProfileWithAI } from "../services/api";

async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer, disableWorker: true }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += " " + content.items.map((item) => ("str" in item ? item.str : "")).join(" ");
  }
  return text.trim();
}

async function extractTextFromDocx(file) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value.trim();
}

function ChatPanel({ onProfileExtract }) {
  const [prompt, setPrompt] = useState("");
  const [uploadMsg, setUploadMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runExtraction = async (text) => {
    setLoading(true);
    setError("");
    try {
      const profile = await extractProfileWithAI(text);
      onProfileExtract(profile);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = file.name.toLowerCase();
    setUploadMsg("");
    setError("");
    try {
      let content = "";
      if (name.endsWith(".txt") || file.type.includes("text/plain")) content = await file.text();
      else if (name.endsWith(".pdf") || file.type.includes("pdf")) content = await extractTextFromPdf(file);
      else if (name.endsWith(".docx")) content = await extractTextFromDocx(file);
      else { setUploadMsg("Unsupported file. Use .txt, .pdf or .docx"); return; }
      const normalized = content.replace(/\s+/g, " ").trim();
      if (!normalized) { setUploadMsg("File appears empty."); return; }
      setPrompt(normalized.slice(0, 500) + (normalized.length > 500 ? "…" : ""));
      setUploadMsg("Resume loaded — click Analyse to extract profile.");
      await runExtraction(normalized);
    } catch {
      setUploadMsg("Could not parse file. Try another.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    await runExtraction(prompt);
  };

  return (
    <div className="chat-wrap">
      <p className="section-title">Tell us about yourself</p>
      <p className="chat-hint">
        Upload your resume or describe yourself — like{" "}
        <em>7.5 CGPA, MS Computer Science, USA, budget 20 lakhs</em>.
        AI will extract your profile automatically.
      </p>

      <div className="upload-zone">
        <input
          type="file"
          accept=".txt,.pdf,.docx,text/plain,application/pdf"
          onChange={handleFile}
          disabled={loading}
        />
        <p>Upload resume (.txt, .pdf, .docx) for auto-extraction</p>
        {uploadMsg && <p style={{ color: "var(--accent)", marginTop: 4 }}>{uploadMsg}</p>}
      </div>

      <form onSubmit={handleSubmit} className="chat-form">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={4}
          placeholder="Or type your details here — CGPA, course, target country, budget…"
          disabled={loading}
        />
        {error && <p className="error-banner">{error}</p>}
        <button type="submit" disabled={loading || !prompt.trim()}>
          {loading ? "Extracting profile…" : "Analyse Profile →"}
        </button>
      </form>
    </div>
  );
}

export default ChatPanel;
