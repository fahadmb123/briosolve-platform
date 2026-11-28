import React, { useState } from "react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { ConfirmModal } from "../../../shared/components/ui/ConfirmModal/ConfirmModal";
import type { AiChatMessageItem } from "../types";
import "../styles/aiChat.css";

interface ChatWindowProps {
    messages: AiChatMessageItem[];
    isLoading: boolean;
    isHistoryLoading?: boolean;
    onSendMessage: (msg: string) => void;
    onClose?: () => void;
    onClear?: () => void;
    onNewChat?: () => void;
    onExpand?: () => void;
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
        icon: "fas fa-calendar-check",
        label: "Check my active bookings",
        prompt: "Can you show my current active bookings?",
    },
    {
        icon: "fas fa-wallet",
        label: "Check my wallet balance",
        prompt: "What is my current wallet balance?",
    },
    {
        icon: "fas fa-shield-alt",
        label: "How does escrow protection work?",
        prompt: "Can you explain how payment protection and escrow work on BrioSolve?",
    },
];

export const ChatWindow: React.FC<ChatWindowProps> = ({
    messages,
    isLoading,
    isHistoryLoading = false,
    onSendMessage,
    onClose,
    onClear,
    onNewChat,
    onExpand,
    messagesEndRef,
    mode = "popup",
}) => {
    const isPage = mode === "page";
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [isClearing, setIsClearing] = useState(false);

    const handleConfirmClear = async () => {
        if (!onClear) return;
        setIsClearing(true);
        try {
            await onClear();
            setShowClearConfirm(false);
        } finally {
            setIsClearing(false);
        }
    };

    return (
        <div className={`ai-chat-root ${isPage ? "ai-chat-page-card" : "ai-chat-popup-card"}`}>
            <div className="ai-chat-header">
                <div className="flex items-center gap-3">
                    <div className="ai-chat-avatar-wrap">
                        <i className="fas fa-headset text-white text-sm" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm leading-tight text-white m-0">BrioSolve Assistant</h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span className="text-[11px] text-white/90 font-medium">Customer Support & Guidance</span>
                        </div>
                    </div>
                </div>

                <div className="ai-chat-header-actions">
                    {onNewChat && (
                        <button
                            type="button"
                            onClick={onNewChat}
                            title="Start new chat"
                            className="ai-chat-header-btn"
                            aria-label="Start new chat"
                        >
                            <i className="fas fa-plus text-xs" />
                        </button>
                    )}
                    {onClear && messages.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setShowClearConfirm(true)}
                            title="Clear conversation"
                            className="ai-chat-header-btn"
                            aria-label="Clear conversation"
                        >
                            <i className="fas fa-trash-alt text-xs" />
                        </button>
                    )}
                    {!isPage && onExpand && (
                        <button
                            type="button"
                            onClick={onExpand}
                            title="Open full page"
                            className="ai-chat-header-btn"
                            aria-label="Open full page"
                        >
                            <i className="fas fa-expand-alt text-xs" />
                        </button>
                    )}
                    {!isPage && onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            title="Close chat"
                            className="ai-chat-header-btn"
                            aria-label="Close chat"
                        >
                            <i className="fas fa-times text-sm" />
                        </button>
                    )}
                </div>
            </div>

            <div className="ai-chat-body-thread">
                <div className={isPage ? "ai-chat-column-wrap" : "flex flex-col gap-3 w-full"}>
                    {isHistoryLoading ? (
                        <div className="ai-chat-thread-loading" aria-hidden="true">
                            <div className="ai-chat-message-row incoming">
                                <div className="ai-chat-bubble-wrap">
                                    <div className="ai-chat-avatar-mini ai-chat-skeleton-shimmer" />
                                    <div className="ai-chat-skeleton-bubble incoming">
                                        <div className="ai-chat-skeleton-line short ai-chat-skeleton-shimmer" />
                                        <div className="ai-chat-skeleton-line long ai-chat-skeleton-shimmer" />
                                        <div className="ai-chat-skeleton-line medium ai-chat-skeleton-shimmer" />
                                    </div>
                                </div>
                            </div>
                            <div className="ai-chat-message-row outgoing">
                                <div className="ai-chat-bubble-wrap outgoing">
                                    <div className="ai-chat-skeleton-bubble outgoing">
                                        <div className="ai-chat-skeleton-line medium ai-chat-skeleton-shimmer" />
                                        <div className="ai-chat-skeleton-line short ai-chat-skeleton-shimmer" />
                                    </div>
                                </div>
                            </div>
                            <div className="ai-chat-message-row incoming">
                                <div className="ai-chat-bubble-wrap">
                                    <div className="ai-chat-avatar-mini ai-chat-skeleton-shimmer" />
                                    <div className="ai-chat-skeleton-bubble incoming">
                                        <div className="ai-chat-skeleton-line long ai-chat-skeleton-shimmer" />
                                        <div className="ai-chat-skeleton-line medium ai-chat-skeleton-shimmer" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="ai-chat-empty-state">
                            <div className="ai-chat-empty-icon">
                                <i className="fas fa-comment-dots text-2xl" />
                            </div>
                            <h4 className="text-base font-bold text-[var(--ai-text)] m-0 mb-1">
                                How can we assist you today?
                            </h4>
                            <p className="text-xs text-[var(--ai-text-secondary)] m-0 leading-relaxed">
                                Ask questions about quotes, view active bookings, inspect your wallet balance, or review platform policies.
                            </p>

                            <div className="ai-chat-suggestions">
                                {STARTER_SUGGESTIONS.map((item, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => onSendMessage(item.prompt)}
                                        className="ai-chat-chip-btn"
                                    >
                                        <i className={`${item.icon} text-[#FF7900] text-xs`} />
                                        <span>{item.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        messages.map((msg) => (
                            <ChatMessage
                                key={msg.id}
                                message={msg}
                                onSelectOption={onSendMessage}
                            />
                        ))
                    )}

                    {isLoading && (
                        <div className="ai-chat-message-row incoming">
                            <div className="ai-chat-bubble-wrap">
                                <div className="ai-chat-avatar-mini">
                                    <i className="fas fa-headset text-xs" />
                                </div>
                                <div className="ai-chat-bubble-agent py-3 px-4">
                                    <div className="flex items-center gap-1.5 mb-2">
                                        <span className="ai-chat-typing-dot" />
                                        <span className="ai-chat-typing-dot" />
                                        <span className="ai-chat-typing-dot" />
                                    </div>
                                    <div className="ai-chat-response-skeleton">
                                        <div className="ai-chat-skeleton-line long ai-chat-skeleton-shimmer" />
                                        <div className="ai-chat-skeleton-line medium ai-chat-skeleton-shimmer" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} className="h-4 shrink-0" />
                </div>
            </div>

            <ChatInput onSend={onSendMessage} disabled={isLoading} isPage={isPage} />

            <ConfirmModal
                isOpen={showClearConfirm}
                title="Clear Conversation"
                message="Are you sure you want to clear this conversation? This will clear all messages in this view."
                confirmText="Clear"
                cancelText="Cancel"
                isDanger={true}
                isLoading={isClearing}
                onConfirm={handleConfirmClear}
                onCancel={() => {
                    if (!isClearing) {
                        setShowClearConfirm(false);
                    }
                }}
            />
        </div>
    );
};
