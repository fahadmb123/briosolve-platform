import React from "react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import type { AiChatMessageItem } from "../types";
import "../styles/aiChat.css";

interface ChatWindowProps {
    messages: AiChatMessageItem[];
    isLoading: boolean;
    onSendMessage: (msg: string) => void;
    onClose?: () => void;
    onClear?: () => void;
    messagesEndRef: React.RefObject<HTMLDivElement | null>;
    mode?: "popup" | "page";
}

const STARTER_SUGGESTIONS = [
    {
        icon: "fas fa-balance-scale",
        label: "Compare quotations for my request",
        prompt: "Please compare the quotations I received for my service request and recommend the best one.",
    },
    {
        icon: "fas fa-user-check",
        label: "How do I choose the right provider?",
        prompt: "What criteria should I use to select the right service provider on Briosolve?",
    },
    {
        icon: "fas fa-shield-alt",
        label: "How does escrow payment protection work?",
        prompt: "Can you explain how payment protection and escrow work on Briosolve?",
    },
];

export const ChatWindow: React.FC<ChatWindowProps> = ({
    messages,
    isLoading,
    onSendMessage,
    onClose,
    onClear,
    messagesEndRef,
    mode = "popup",
}) => {
    const isPage = mode === "page";

    return (
        <div className={`ai-chat-root ${isPage ? "ai-chat-page-card" : "ai-chat-popup-card"}`}>
            <div className="ai-chat-header">
                <div className="flex items-center gap-3">
                    <div className="ai-chat-avatar-wrap">
                        <svg className="w-5 h-5 text-[#FFE642]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="font-bold text-sm leading-tight text-white m-0">Brio AI Assistant</h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-[11px] text-white/90 font-medium">Online & Ready</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1.5">
                    {onClear && messages.length > 0 && (
                        <button
                            type="button"
                            onClick={onClear}
                            title="Clear conversation"
                            className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                        >
                            <i className="fas fa-trash-alt text-xs" />
                        </button>
                    )}
                    {!isPage && onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            title="Close chat"
                            className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                        >
                            <i className="fas fa-times text-sm" />
                        </button>
                    )}
                </div>
            </div>

            <div className="ai-chat-body-thread">
                <div className={isPage ? "ai-chat-column-wrap" : "flex flex-col gap-3 w-full"}>
                    {messages.length === 0 ? (
                        <div className="ai-chat-empty-state">
                            <div className="ai-chat-empty-icon">
                                <i className="fas fa-robot" />
                            </div>
                            <h4 className="text-base font-bold text-[var(--ai-text)] m-0 mb-1">
                                How can I help you today?
                            </h4>
                            <p className="text-xs text-[var(--ai-text-secondary)] m-0 leading-relaxed">
                                I can compare provider quotes, guide your bookings, and answer platform questions.
                            </p>

                            <div className="ai-chat-suggestions">
                                {STARTER_SUGGESTIONS.map((item, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => onSendMessage(item.prompt)}
                                        className="ai-chat-chip-btn"
                                    >
                                        <i className={`${item.icon} text-[#FFA042] text-xs`} />
                                        <span>{item.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
                    )}

                    {isLoading && (
                        <div className="ai-chat-message-row incoming">
                            <div className="ai-chat-bubble-wrap">
                                <div className="ai-chat-avatar-mini">
                                    <svg className="w-3.5 h-3.5 text-[#FFE642]" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                                    </svg>
                                </div>
                                <div className="ai-chat-bubble-agent flex items-center gap-1.5 py-3 px-4">
                                    <span className="ai-chat-typing-dot" />
                                    <span className="ai-chat-typing-dot" />
                                    <span className="ai-chat-typing-dot" />
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} className="h-4 shrink-0" />
                </div>
            </div>

            <ChatInput onSend={onSendMessage} disabled={isLoading} isPage={isPage} />
        </div>
    );
};
