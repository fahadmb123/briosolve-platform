import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import {
  useGetAiChatHistory,
  useSendAiChatMessage
} from "../../hooks/useQuotationMutations";
import type { AiChatMessageItem } from "../../types/quotation.types";
import "./AiChatAssistantModal.css";

interface AiChatAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceRequestId?: string;
  requestTitle?: string;
  activeQuotationsCount?: number;
}

const DEFAULT_SUGGESTIONS = [
  "Compare all bids and recommend the best provider",
  "Which provider has the most experience and verified reviews?",
  "Are there any exclusions or hidden charges I should watch out for?",
  "Who offers the quickest duration and best availability?"
];

export const AiChatAssistantModal: React.FC<AiChatAssistantModalProps> = ({
  isOpen,
  onClose,
  serviceRequestId,
  requestTitle,
  activeQuotationsCount
}) => {
  const { data: historyData, isLoading: isLoadingHistory, refetch: refetchHistory } = useGetAiChatHistory(30, isOpen);
  const sendMutation = useSendAiChatMessage();

  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState<AiChatMessageItem[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (historyData?.data) {
      setMessages(historyData.data);
    }
  }, [historyData?.data]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen, messages, sendMutation.isPending]);

  if (!isOpen) return null;

  const handleSendMessage = (textToSend?: string) => {
    const raw = textToSend !== undefined ? textToSend : inputMessage;
    const trimmed = raw.trim();
    if (!trimmed || sendMutation.isPending) return;

    const tempUserMessage: AiChatMessageItem = {
      id: "temp-" + Date.now(),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString()
    };

    setMessages((prev) => [...prev, tempUserMessage]);
    setInputMessage("");

    sendMutation.mutate(
      {
        message: trimmed,
        serviceRequestId
      },
      {
        onSuccess: (res) => {
          if (res.data) {
            const aiMessage: AiChatMessageItem = {
              id: "ai-" + Date.now(),
              role: "model",
              content: res.data.message,
              toolCalls: res.data.toolCalls,
              createdAt: new Date().toISOString()
            };
            setMessages((prev) => [...prev, aiMessage]);
          }
        },
        onError: (err: { response?: { data?: { message?: string } }; message?: string }) => {
          const errText = err?.response?.data?.message || err?.message || "Failed to reach AI agent";
          toast.error(errText);
          const errorPlaceholder: AiChatMessageItem = {
            id: "err-" + Date.now(),
            role: "model",
            content: "I encountered an issue processing your request: " + errText + ". Please try again.",
            createdAt: new Date().toISOString()
          };
          setMessages((prev) => [...prev, errorPlaceholder]);
        }
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const renderContentFormatted = (content: string) => {
    const paragraphs = content.split("\n\n");
    return paragraphs.map((para, idx) => {
      const lines = para.split("\n");
      return (
        <p key={idx} className="ai-chat-bubble-paragraph">
          {lines.map((line, lineIdx) => {
            const isBullet = line.trim().startsWith("- ") || line.trim().startsWith("* ");
            const cleaned = isBullet ? line.trim().substring(2) : line;
            return (
              <span key={lineIdx} className={isBullet ? "ai-chat-bullet-line" : "ai-chat-normal-line"}>
                {isBullet && <span className="ai-chat-bullet-dot">•</span>}
                {cleaned}
                {lineIdx < lines.length - 1 && <br />}
              </span>
            );
          })}
        </p>
      );
    });
  };

  return (
    <div className="ai-chat-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="ai-chat-container" onClick={(e) => e.stopPropagation()}>
        <div className="ai-chat-header">
          <div className="ai-chat-header-main">
            <div className="ai-chat-header-avatar">
              <i className="fas fa-wand-magic-sparkles" />
            </div>
            <div>
              <div className="ai-chat-title-group">
                <h3 className="ai-chat-title">Brio AI Assistant</h3>
                <span className="ai-chat-badge">Gemini Orchestrator</span>
              </div>
              <p className="ai-chat-context">
                {requestTitle ? `Context: ${requestTitle}` : "Live Quotations Assistant"}
                {activeQuotationsCount !== undefined && ` (${activeQuotationsCount} bids available)`}
              </p>
            </div>
          </div>
          <div className="ai-chat-header-controls">
            <button
              type="button"
              className="ai-chat-icon-btn"
              onClick={() => refetchHistory()}
              title="Refresh conversation"
              aria-label="Refresh conversation"
            >
              <i className="fas fa-rotate" />
            </button>
            <button
              type="button"
              className="ai-chat-icon-btn close"
              onClick={onClose}
              title="Close chat"
              aria-label="Close chat"
            >
              <i className="fas fa-times" />
            </button>
          </div>
        </div>

        <div className="ai-chat-messages-area">
          {isLoadingHistory ? (
            <div className="ai-chat-history-loading">
              <i className="fas fa-spinner fa-spin" />
              <span>Loading conversation history...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="ai-chat-empty-state">
              <div className="ai-chat-empty-icon">
                <i className="fas fa-robot" />
              </div>
              <h4 className="ai-chat-empty-title">How can I assist you with these bids?</h4>
              <p className="ai-chat-empty-desc">
                Ask me to compare estimates, find the best priced provider, identify missing materials, or evaluate terms.
              </p>
            </div>
          ) : (
            <div className="ai-chat-message-list">
              {messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <div
                    key={m.id}
                    className={`ai-chat-message-wrapper ${isUser ? "user-wrapper" : "model-wrapper"}`}
                  >
                    {!isUser && (
                      <div className="ai-chat-msg-avatar model-avatar">
                        <i className="fas fa-wand-magic-sparkles" />
                      </div>
                    )}
                    <div className={`ai-chat-bubble ${isUser ? "user-bubble" : "model-bubble"}`}>
                      {!isUser && m.toolCalls && m.toolCalls.length > 0 && (
                        <div className="ai-chat-tool-execution-banner">
                          <i className="fas fa-bolt" />
                          <span>
                            Executed tool: {m.toolCalls.map((tc) => tc.name || tc.functionCall?.name || "Tool").join(", ")}
                          </span>
                        </div>
                      )}
                      <div className="ai-chat-bubble-text">
                        {renderContentFormatted(m.content)}
                      </div>
                      {m.createdAt && (
                        <span className="ai-chat-msg-time">
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                    {isUser && (
                      <div className="ai-chat-msg-avatar user-avatar">
                        <i className="fas fa-user" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {sendMutation.isPending && (
            <div className="ai-chat-message-wrapper model-wrapper">
              <div className="ai-chat-msg-avatar model-avatar">
                <i className="fas fa-wand-magic-sparkles" />
              </div>
              <div className="ai-chat-bubble model-bubble ai-chat-thinking-bubble">
                <div className="ai-chat-thinking-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="ai-chat-thinking-label">Gemini is analyzing & orchestrating tools...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="ai-chat-footer">
          <div className="ai-chat-suggestions-bar">
            {DEFAULT_SUGGESTIONS.map((suggestion, sIdx) => (
              <button
                key={sIdx}
                type="button"
                className="ai-chat-suggestion-chip"
                onClick={() => handleSendMessage(suggestion)}
                disabled={sendMutation.isPending}
              >
                <i className="fas fa-sparkles" />
                <span>{suggestion}</span>
              </button>
            ))}
          </div>

          <div className="ai-chat-input-row">
            <textarea
              ref={inputRef}
              className="ai-chat-textarea"
              rows={1}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about the quotations (e.g., 'Compare all bids and find the cheapest')..."
              disabled={sendMutation.isPending}
            />
            <button
              type="button"
              className="ai-chat-send-btn"
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || sendMutation.isPending}
              aria-label="Send message"
            >
              {sendMutation.isPending ? (
                <i className="fas fa-spinner fa-spin" />
              ) : (
                <i className="fas fa-paper-plane" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};