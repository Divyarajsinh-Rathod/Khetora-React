import { useEffect, useRef, useState } from "react";
import { BookOpen, ExternalLink, Mic, MicOff, Send, Trash2, Volume2, VolumeX } from "lucide-react";
import { askAssistant, clearAssistantHistory, getAssistantHistory } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const EN_EXAMPLE_SEARCH_HINTS = [
  "tomato yellow leaves chlorosis blight",
  "rose cultivation pruning black spot",
  "chilli fertiliser NPK leaf curl thrips",
  "brinjal eggplant insects shoot fruit borer",
  "wheat irrigation crown root initiation CRI",
  "heavy rain rainfall drainage spraying",
  "improve soil quality organic carbon Soil Health Card"
];

export default function AiAssistant() {
  const { t, lang, speechLang } = useI18n();
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [requestingVoice, setRequestingVoice] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [speakingIdx, setSpeakingIdx] = useState(null);

  const recognitionRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    getAssistantHistory()
      .then((rows) => {
        if (Array.isArray(rows)) setMessages(rows);
      })
      .catch(() => {});
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function sendQuestion(rawText, searchHint = "") {
    const q = (rawText ?? question).trim();
    if (!q || busy) return;
    setError("");
    setQuestion("");

    const tempUser = { id: `u-${Date.now()}`, role: "user", message: q, language: lang, sources: [] };
    setMessages((prev) => [...prev, tempUser]);
    setBusy(true);

    try {
      const res = await askAssistant(q, lang, searchHint || q);
      const assistantEntry = {
        id: `a-${Date.now()}`,
        role: "assistant",
        language: lang,
        message: res.answer || res.message || "",
        llmConfigured: Boolean(res.llmConfigured),
        sources: res.sources || [],
        ragDocuments: res.ragDocuments || []
      };
      setMessages((prev) => [...prev, assistantEntry]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleVoiceInput() {
    setVoiceNote("");
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote(t("assistant.voiceUnsupported"));
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    if (requestingVoice) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceNote(t("assistant.voiceUnsupported"));
      return;
    }

    // Ask only after the farmer taps Speak. Stop this preflight stream before
    // the browser speech recognizer starts listening.
    setRequestingVoice(true);
    let microphoneStream;
    try {
      microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (permissionError) {
      const denied = permissionError?.name === "NotAllowedError" || permissionError?.name === "PermissionDeniedError";
      setVoiceNote(denied ? t("assistant.voicePermissionDenied") : t("assistant.voiceUnsupported"));
      setRequestingVoice(false);
      return;
    }
    microphoneStream.getTracks().forEach((track) => track.stop());
    setRequestingVoice(false);

    const rec = new SpeechRec();
    rec.lang = speechLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setQuestion((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = (event) => {
      setListening(false);
      const code = event?.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setVoiceNote(t("assistant.voicePermissionDenied"));
      } else if (code === "no-speech") {
        setVoiceNote(t("assistant.voiceNoSpeech"));
      } else if (code === "network") {
        setVoiceNote(t("assistant.voiceNetworkError"));
      } else {
        setVoiceNote(t("assistant.voiceUnsupported"));
      }
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try {
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNote(t("assistant.voiceUnsupported"));
    }
  }

  function speakText(text, idx) {
    setVoiceNote("");
    if (!("speechSynthesis" in window)) {
      setVoiceNote(t("assistant.ttsUnsupported"));
      return;
    }
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechLang;
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
    if (matchingVoice) utter.voice = matchingVoice;
    utter.onend = () => setSpeakingIdx(null);
    utter.onerror = () => {
      setSpeakingIdx(null);
      setVoiceNote(t("assistant.ttsUnsupported"));
    };
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utter);
  }

  async function handleClear() {
    try {
      await clearAssistantHistory();
      setMessages([]);
    } catch {
      setMessages([]);
    }
  }

  const examples = t("assistant.examples") || [];

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("assistant.kicker")}</p>
          <h1>{t("assistant.title")}</h1>
          <p>{t("assistant.subtitle")}</p>
        </div>
      </section>

      <section className="panel module-card">
        <div className="examples-header">
          <p className="helper-text"><strong>{t("assistant.examplesTitle")}</strong></p>
          {messages.length > 0 && (
            <button type="button" className="btn btn-outline btn-small" onClick={handleClear}>
              <Trash2 size={13} aria-hidden="true" /> {t("assistant.clearChatBtn")}
            </button>
          )}
        </div>
        <div className="chip-row">
          {Array.isArray(examples) &&
            examples.map((ex, idx) => (
              <button
                type="button"
                key={idx}
                className="chip-btn"
                onClick={() => sendQuestion(ex, EN_EXAMPLE_SEARCH_HINTS[idx] || ex)}
              >
                {ex}
              </button>
            ))}
        </div>

        <div className="assistant-chat-thread" aria-live="polite">
          {messages.map((msg, idx) => {
            const ragDocs = Array.isArray(msg.ragDocuments) ? msg.ragDocuments : [];
            const isLegacySentinel = typeof msg.message === "string" && msg.message.startsWith("LLM_NOT_CONFIGURED:");
            const displayText = isLegacySentinel
              ? (ragDocs.length
                  ? ragDocs.map((d) => `• ${d.title}: ${d.content}`).join("\n\n")
                  : t("assistant.subtitle"))
              : msg.message;
            return (
              <div key={msg.id || idx} className={`chat-bubble ${msg.role === "user" ? "chat-user" : "chat-bot"}`}>
                <div className="chat-text">{displayText}</div>
                {msg.role === "assistant" && (
                  <div className="chat-meta-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-small"
                      onClick={() => speakText(displayText, idx)}
                    >
                      {speakingIdx === idx ? <VolumeX size={13} /> : <Volume2 size={13} />}
                      {speakingIdx === idx ? t("assistant.stopAudioBtn") : t("assistant.speakAnswerBtn")}
                    </button>
                  </div>
                )}
                {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                  <div className="chat-sources">
                    <span><BookOpen size={11} aria-hidden="true" /> {t("assistant.sourcesLabel")}:</span>
                    {msg.sources.map((src, sIdx) => (
                      <a key={sIdx} href={src.sourceUrl} target="_blank" rel="noopener noreferrer">
                        {src.sourceName || src.title} <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {busy && <div className="chat-bubble chat-bot">{t("common.loading")}</div>}
          <div ref={endRef} />
        </div>

        {voiceNote && <p className="helper-text status-message" role="status">{voiceNote}</p>}
        {error && <p className="error-message" role="alert">{error}</p>}

        <p className="helper-text assistant-voice-hint" id="voice-permission-hint">
          {t("assistant.voicePermissionHint")}
        </p>

        <form
          className="assistant-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(question);
          }}
        >
          <button
            type="button"
            className={`btn touch-btn ${listening ? "btn-danger" : "btn-forest"}`}
            onClick={toggleVoiceInput}
            aria-label={requestingVoice ? t("assistant.voiceRequesting") : t("assistant.voiceStartBtn")}
            aria-describedby="voice-permission-hint"
            disabled={requestingVoice}
          >
            {listening ? <MicOff size={17} /> : <Mic size={17} />}
            <span className="voice-btn-label">
              {requestingVoice ? t("assistant.voiceRequesting") : listening ? t("assistant.voiceStopBtn") : t("assistant.voiceStartBtn")}
            </span>
          </button>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t("assistant.inputPlaceholder")}
            maxLength={1500}
            aria-label={t("assistant.inputPlaceholder")}
          />
          <button type="submit" className="btn btn-clay touch-btn" disabled={busy || !question.trim()}>
            <Send size={16} aria-hidden="true" /> {t("assistant.sendBtn")}
          </button>
        </form>
        <p className="helper-text">{t("assistant.followUpHint")}</p>
      </section>
    </div>
  );
}
