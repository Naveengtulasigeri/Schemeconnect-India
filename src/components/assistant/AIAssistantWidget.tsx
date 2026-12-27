/**
 * SchemeConnect India - Kannada & English AI Scholarship Assistant (VidyaSahayak)
 * Connects to server-side Gemini API (/api/ai/assistant) to answer eligibility,
 * gap analysis, document, and application questions in Kannada and English.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  MessageSquare,
  X,
  Send,
  Languages,
  Loader2,
  AlertCircle,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { AssistantLanguage, ChatMessage } from '../../types/index.ts';
import { useEligibility } from '../../context/EligibilityContext.tsx';
import { useAuth } from '../../context/AuthContext.tsx';

import { safeExternalUrl } from '../../utils/eligibilityEngine.ts';

interface CachedReply {
  content: string;
  sources?: Array<{ title: string; url: string }>;
  usedSearch?: boolean;
  ts: number;
}

interface ExtendedChatMessage extends ChatMessage {
  sources?: Array<{ title: string; url: string }>;
  usedSearch?: boolean;
  retryQuery?: string;
  isStreaming?: boolean;
}

const AI_CACHE_KEY = 'schemeconnect_ai_cache_v1';
const AI_CACHE_TTL_MS = 30 * 60 * 1000;

function readAiCache(): Record<string, CachedReply> {
  try {
    const raw = sessionStorage.getItem(AI_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CachedReply>) : {};
  } catch {
    return {};
  }
}

function writeAiCache(key: string, entry: CachedReply): void {
  try {
    const cache = readAiCache();
    cache[key] = entry;
    // Keep cache compact (max 25 entries)
    const keys = Object.keys(cache);
    if (keys.length > 25) {
      keys
        .sort((a, b) => cache[a].ts - cache[b].ts)
        .slice(0, keys.length - 25)
        .forEach((k) => delete cache[k]);
    }
    sessionStorage.setItem(AI_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

const QUICK_PROMPTS: Record<AssistantLanguage, string[]> = {
  en: [
    'Open SC scholarships',
    'SSP Karnataka last date',
    'Am I eligible?',
  ],
  kn: [
    'SC ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಯಾವುವು?',
    'ಕರ್ನಾಟಕ SSP ಕೊನೆಯ ದಿನಾಂಕ ಯಾವಾಗ?',
    'ನಾನು ಅರ್ಹನೇ?',
  ],
  bilingual: [
    'Open SC scholarships',
    'SSP Karnataka last date',
    'Am I eligible?',
  ],
};

const FARMER_QUICK_PROMPTS: Record<AssistantLanguage, string[]> = {
  en: [
    'How do I apply for PM-KISAN and complete e-KYC?',
    'Explain Karnataka Krishi Bhagya 80%/90% subsidy and documents',
    'How does Kisan Credit Card (KCC) 4% interest rate work?',
    'What crops qualify for Karnataka Raitha Siri ₹10,000/ha incentive?',
  ],
  kn: [
    'ಕರ್ನಾಟಕ ಕೃಷಿ ಭಾಗ್ಯ ಯೋಜನೆಗೆ ಅರ್ಹತೆ ಮತ್ತು ದಾಖಲೆಗಳು ಯಾವುವು?',
    'PM-KISAN ಯೋಜನೆಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮತ್ತು e-KYC ಮಾಡುವ ವಿಧಾನ ತಿಳಿಸಿ',
    'ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ (KCC) ಶೇ.4 ಬಡ್ಡಿದರದ ಕೃಷಿ ಸಾಲ ಪಡೆಯುವುದು ಹೇಗೆ?',
    'ಕರ್ನಾಟಕ ರೈತ ಸಿರಿ ಸಿರಿಧಾನ್ಯ ಪ್ರೋತ್ಸಾಹಧನಕ್ಕೆ ಹೇಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಬೇಕು?',
  ],
  bilingual: [
    'Explain Karnataka Krishi Bhagya & FRUITS ID steps (English + ಕನ್ನಡ)',
    'Compare PM Fasal Bima Yojana & Kisan Credit Card (English + ಕನ್ನಡ)',
    'How to apply for PM Krishi Sinchai micro-irrigation subsidy?',
  ],
};

const WELCOME_MESSAGES: Record<AssistantLanguage, string> = {
  en: 'Namaskara! I am VidyaSahayak, your scholarship, farmer & government scheme assistant. Ask me about eligibility, required documents, deadlines, or step-by-step application procedures in English or Kannada.',
  kn: 'ನಮಸ್ಕಾರ! ನಾನು ವಿದ್ಯಾಸಹಾಯಕ (VidyaSahayak). ವಿದ್ಯಾರ್ಥಿವೇತನ, ರೈತರ ಕೃಷಿ ಯೋಜನೆಗಳ ಅರ್ಹತೆ, ಬೇಕಾದ ದಾಖಲೆಗಳು ಮತ್ತು ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನದ ಬಗ್ಗೆ ಕನ್ನಡದಲ್ಲಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ.',
  bilingual:
    'Namaskara! Ask any question about scholarships, farmer schemes, documents, or eligibility — I will answer in both simple English and Kannada (ಕನ್ನಡ).\n\nನಮಸ್ಕಾರ! ವಿದ್ಯಾರ್ಥಿವೇತನ, ರೈತ ಯೋಜನೆಗಳು, ದಾಖಲೆಗಳು ಅಥವಾ ಅರ್ಹತೆಯ ಬಗ್ಗೆ ಕೇಳಿ — ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡ ಎರಡರಲ್ಲೂ ಸರಳವಾಗಿ ಉತ್ತರಿಸುತ್ತೇನೆ.',
};

export const AIAssistantWidget: React.FC = () => {
  const { formData } = useEligibility();
  const { user } = useAuth();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState<AssistantLanguage>('bilingual');
  const [assistantContext, setAssistantContext] = useState<'general' | 'farmer'>('general');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ExtendedChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: WELCOME_MESSAGES.bilingual,
      language: 'bilingual',
      timestamp: new Date().toISOString(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Listen for global "open-ai-assistant" events from Dashboard / Gap Analyzer / Farmers Page / Modals
  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<{
        prompt?: string;
        language?: AssistantLanguage;
        context?: 'general' | 'farmer';
      }>;
      setIsOpen(true);
      if (customEvent.detail?.language) {
        setLanguage(customEvent.detail.language);
      }
      if (customEvent.detail?.context) {
        setAssistantContext(customEvent.detail.context);
      }
      if (customEvent.detail?.prompt) {
        setInput(customEvent.detail.prompt);
      }
    };
    window.addEventListener('open-ai-assistant', handler);
    return () => window.removeEventListener('open-ai-assistant', handler);
  }, []);

  const isFarmerMode = location.pathname === '/farmers' || assistantContext === 'farmer';
  const activeQuickPrompts = isFarmerMode ? FARMER_QUICK_PROMPTS[language] : QUICK_PROMPTS[language];

  const handleLanguageChange = (nextLang: AssistantLanguage) => {
    setLanguage(nextLang);
    if (messages.length === 1 && messages[0].id === 'welcome') {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: WELCOME_MESSAGES[nextLang],
          language: nextLang,
          timestamp: new Date().toISOString(),
        },
      ]);
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isLoading) return;

    const userMsg: ExtendedChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: query,
      language,
      timestamp: new Date().toISOString(),
    };

    const activeProfile = user?.profile || formData;
    const profileSummary = activeProfile
      ? {
          state: activeProfile.state,
          category: activeProfile.category,
          annualFamilyIncome: activeProfile.annualFamilyIncome,
          educationLevel: activeProfile.educationLevel,
          currentCourse: activeProfile.currentCourse,
          yearOfStudy: activeProfile.yearOfStudy,
          previousExamPercentage: activeProfile.previousExamPercentage,
          gender: activeProfile.gender,
          occupation: activeProfile.occupation,
        }
      : null;

    const normalizedQuery = query.toLowerCase().replace(/\s+/g, ' ');
    const profileKey = profileSummary
      ? `${profileSummary.state || ''}|${profileSummary.category || ''}|${profileSummary.annualFamilyIncome || ''}|${profileSummary.occupation || ''}`
      : 'anon';
    const cacheKey = `${language}::${normalizedQuery}::${profileKey}`;
    const isFreshLiveQuery = /\b(latest|extended|extension|today|updated?\s+deadline|new\s+deadline)\b/i.test(query);

    // Check sessionStorage cache for repeated questions (skip live-deadline queries)
    if (!isFreshLiveQuery) {
      const cached = readAiCache()[cacheKey];
      if (cached && Date.now() - cached.ts < AI_CACHE_TTL_MS && cached.content) {
        setMessages((prev) => [
          ...prev,
          userMsg,
          {
            id: `ai_cache_${Date.now()}`,
            role: 'assistant',
            content: cached.content,
            sources: cached.sources,
            usedSearch: cached.usedSearch,
            language,
            timestamp: new Date().toISOString(),
          },
        ]);
        setInput('');
        return;
      }
    }

    const assistantMsgId = `ai_${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        language,
        timestamp: new Date().toISOString(),
        isStreaming: true,
      },
    ]);
    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    let gotFirstChunk = false;
    const timeoutId = window.setTimeout(() => {
      if (!gotFirstChunk) controller.abort();
    }, 10000);

    try {
      const historyPayload: Array<{ role: 'user' | 'assistant'; content: string }> = [];
      for (let i = 0; i < messages.length; i++) {
        const m = messages[i];
        if (m.id === 'welcome' || m.isError || m.isStreaming) continue;
        const next = messages[i + 1];
        if (m.role === 'user' && next?.isError) continue;
        if (typeof m.content === 'string' && m.content.trim()) {
          historyPayload.push({ role: m.role, content: m.content });
        }
      }

      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        signal: controller.signal,
        body: JSON.stringify({
          message: query,
          language,
          stream: true,
          history: historyPayload.slice(-4),
          profileSummary,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          (typeof errData?.error === 'string' && errData.error.trim()) ||
            'Unable to reach the assistant right now. Please tap Retry.'
        );
      }

      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullText = '';
        let sources: Array<{ title: string; url: string }> | undefined;
        let usedSearch = false;
        let streamError = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const evt = JSON.parse(jsonStr);
              if (evt.type === 'delta' && typeof evt.text === 'string') {
                if (!gotFirstChunk) {
                  gotFirstChunk = true;
                  window.clearTimeout(timeoutId);
                }
                fullText += evt.text;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantMsgId ? { ...m, content: fullText, isStreaming: true } : m))
                );
              } else if (evt.type === 'done') {
                sources = Array.isArray(evt.sources) ? evt.sources : undefined;
                usedSearch = Boolean(evt.usedSearch);
              } else if (evt.type === 'error' && typeof evt.error === 'string') {
                streamError = evt.error;
              }
            } catch {
              // Ignore malformed partial SSE frame
            }
          }
        }

        if (streamError && !fullText.trim()) {
          throw new Error(streamError);
        }
        if (!fullText.trim()) {
          throw new Error('Empty response received. Please tap Retry.');
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: fullText.trim(), sources, usedSearch, isStreaming: false }
              : m
          )
        );
        if (!isFreshLiveQuery) {
          writeAiCache(cacheKey, { content: fullText.trim(), sources, usedSearch, ts: Date.now() });
        }
      } else {
        // Fallback JSON handling
        const data = await res.json().catch(() => ({}));
        const replyText = typeof data?.reply === 'string' ? data.reply.trim() : '';
        if (!replyText) {
          throw new Error(data?.error || 'Unable to get a response. Please tap Retry.');
        }
        gotFirstChunk = true;
        window.clearTimeout(timeoutId);
        const sources = Array.isArray(data?.sources) ? data.sources : undefined;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: replyText, sources, usedSearch: Boolean(data?.usedSearch), isStreaming: false }
              : m
          )
        );
        if (!isFreshLiveQuery) {
          writeAiCache(cacheKey, { content: replyText, sources, usedSearch: Boolean(data?.usedSearch), ts: Date.now() });
        }
      }
    } catch (err: unknown) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      const errorText = isTimeout
        ? 'The assistant took longer than 10 seconds to respond. Please tap Retry.'
        : err instanceof Error && err.message
        ? err.message
        : 'Network error while connecting to VidyaSahayak. Please tap Retry.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? { ...m, content: errorText, isError: true, isStreaming: false, retryQuery: query }
            : m
        )
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: WELCOME_MESSAGES[language],
        language,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  // Safe inline parser for [label](https://...) markdown links and bare URLs (no dangerouslySetInnerHTML)
  const renderInlineLinks = (lineText: string, keyPrefix: string) => {
    const clean = lineText.replace(/\*\*/g, '');
    const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"')]+)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let idx = 0;

    while ((match = pattern.exec(clean)) !== null) {
      if (match.index > lastIndex) {
        parts.push(<React.Fragment key={`${keyPrefix}_t_${idx++}`}>{clean.slice(lastIndex, match.index)}</React.Fragment>);
      }
      const label = match[1] || match[3];
      const rawUrl = match[2] || match[3];
      const safe = safeExternalUrl(rawUrl);
      if (safe !== '#') {
        parts.push(
          <a
            key={`${keyPrefix}_a_${idx++}`}
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-800 underline font-semibold hover:text-blue-950 break-all"
          >
            {label}
          </a>
        );
      } else {
        parts.push(<React.Fragment key={`${keyPrefix}_u_${idx++}`}>{label}</React.Fragment>);
      }
      lastIndex = pattern.lastIndex;
    }
    if (lastIndex < clean.length) {
      parts.push(<React.Fragment key={`${keyPrefix}_e_${idx++}`}>{clean.slice(lastIndex)}</React.Fragment>);
    }
    return parts;
  };

  // Safe formatted text renderer (no dangerouslySetInnerHTML)
  const renderFormattedContent = (text: string) => {
    return text.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-1.5" />;
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
        return (
          <div key={idx} className="flex items-start gap-1.5 pl-1">
            <span className="text-blue-700 font-bold mt-0.5 shrink-0">•</span>
            <span className="leading-relaxed">{renderInlineLinks(trimmed.slice(2), `b_${idx}`)}</span>
          </div>
        );
      }
      return (
        <p key={idx} className="leading-relaxed">
          {renderInlineLinks(trimmed, `p_${idx}`)}
        </p>
      );
    });
  };

  return (
    <>
      {/* Floating Launch Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-blue-900 hover:bg-blue-950 text-white shadow-xl border border-blue-800 transition-all duration-150 active:scale-95 no-print"
          aria-label="Open Kannada & English AI Assistant"
        >
          <MessageSquare className="w-5 h-5 text-amber-300 shrink-0" />
          <div className="text-left leading-tight">
            <span className="block text-xs font-bold whitespace-nowrap">Ask AI Assistant</span>
            <span className="block text-[10px] text-blue-200 whitespace-nowrap">English · ಕನ್ನಡ</span>
          </div>
        </button>
      )}

      {/* Chat Drawer */}
      {isOpen && (
        <div
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[420px] h-[580px] max-h-[82vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden no-print"
          role="dialog"
          aria-label="VidyaSahayak Kannada and English Scholarship AI Assistant"
        >
          {/* Header */}
          <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-800 text-amber-300 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">
                  {isFarmerMode ? 'Raitha & Scheme AI' : 'VidyaSahayak AI'}
                </h3>
                <p className="text-[11px] text-slate-300 truncate">
                  {isFarmerMode
                    ? 'Kannada & English Farmer Scheme Guide'
                    : 'Kannada & English Scholarship & Scheme Guide'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title="Start new conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close AI Assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Language Switcher Bar */}
          <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              <Languages className="w-3.5 h-3.5 text-blue-800" />
              <span>Reply Language</span>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'kn', label: 'ಕನ್ನಡ' },
                  { id: 'bilingual', label: 'Both' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleLanguageChange(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                    language === opt.id
                      ? 'bg-white text-blue-950 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Viewport */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1 ${
                    msg.role === 'user'
                      ? 'bg-blue-900 text-white rounded-br-sm'
                      : msg.isError
                      ? 'bg-red-50 text-red-900 border border-red-200 rounded-bl-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {msg.isError && (
                    <div className="flex items-center gap-1.5 font-bold text-red-700 mb-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Assistant Notice</span>
                    </div>
                  )}
                  {msg.isStreaming && !msg.content ? (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-900" />
                      <span>{language === 'kn' ? 'ಉತ್ತರ ಬರೆಯಲಾಗುತ್ತಿದೆ…' : 'Typing answer…'}</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {renderFormattedContent(msg.content)}
                      {msg.isStreaming && (
                        <span className="inline-block w-1.5 h-3 bg-blue-700 align-middle animate-pulse ml-0.5" />
                      )}
                    </div>
                  )}

                  {msg.isError && msg.retryQuery && !isLoading && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(msg.retryQuery)}
                      className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Retry</span>
                    </button>
                  )}

                  {!msg.isStreaming && !msg.isError && msg.sources && msg.sources.length > 0 && (
                    <div className="pt-1.5 mt-1 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {msg.sources.slice(0, 3).map((src, sIdx) => (
                        <a
                          key={sIdx}
                          href={safeExternalUrl(src.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200/70 truncate max-w-[180px]"
                        >
                          {src.title} ↗
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Quick Prompt Suggestions (when conversation is fresh) */}
            {messages.length <= 2 && !isLoading && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {language === 'kn' ? 'ತ್ವರಿತ ಪ್ರಶ್ನೆಗಳು:' : 'Suggested questions:'}
                </p>
                <div className="flex flex-col gap-1.5">
                  {activeQuickPrompts.map((promptText, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(promptText)}
                      className="text-left text-xs px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-950 transition-colors"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'kn'
                  ? 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...'
                  : 'Ask in English or ಕನ್ನಡ...'
              }
              maxLength={2000}
              disabled={isLoading}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/25 text-xs text-slate-900 disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white transition-colors disabled:opacity-40 shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
