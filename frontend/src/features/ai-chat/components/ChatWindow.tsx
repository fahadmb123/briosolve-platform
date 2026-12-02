import React, { useState, useRef, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { ConfirmModal } from "../../../shared/components/ui/ConfirmModal/ConfirmModal";
import { useAuthStore } from "../../../features/auth/stores/auth.store";
import type { AiChatMessageItem } from "../types";
import "../styles/aiChat.css";

interface ChatWindowProps {
    messages: AiChatMessageItem[];
    isLoading: boolean;
    isHistoryLoading?: boolean;
    isLoadingOlder?: boolean;
    hasMore?: boolean;
    onLoadOlder?: () => void;
    onSendMessage: (msg: string) => void;
    onClose?: () => void;
    onClear?: () => void;
    onNewChat?: () => void;
    onExpand?: () => void;
    messagesEndRef: React.RefObject<HTMLDivElement | null>;
    mode?: "popup" | "page";
    /** When true, the chat input is disabled with a token-exhausted message */
    tokenLimitReached?: boolean;
    /** When set, shows token usage e.g. "45000 / 50000 tokens used" */
    tokenUsageLabel?: string;
    /** When true, session limit reached so new chats cannot be created */
    sessionLimitReached?: boolean;
}

const CUSTOMER_STARTER_SUGGESTIONS = [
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

const PROVIDER_STARTER_SUGGESTIONS = [
    {
        icon: "fas fa-search-dollar",
        label: "Find new leads & service requests",
        prompt: "Show me new leads and service requests to bid on.",
    },
    {
        icon: "fas fa-file-invoice-dollar",
        label: "Check my submitted quotations",
        prompt: "Check the status of my submitted quotations.",
    },
    {
        icon: "fas fa-calendar-alt",
        label: "View my upcoming job schedule",
        prompt: "What are my upcoming scheduled bookings?",
    },
    {
        icon: "fas fa-shield-check",
        label: "How does escrow payout work?",
        prompt: "How does the escrow payout and 72-hour release work?",
    },
];

export const ChatWindow: React.FC<ChatWindowProps> = ({
    messages,
    isLoading,
    isHistoryLoading = false,
    isLoadingOlder = false,
    hasMore = false,
    onLoadOlder,
    onSendMessage,
    onClose,
    onClear,
    onNewChat,
    onExpand,
    messagesEndRef,
    mode = "popup",
    tokenLimitReached = false,
    tokenUsageLabel,
    sessionLimitReached = false,
}) => {
    const isPage = mode === "page";
    const location = useLocation();
    const user = useAuthStore((state) => state.user);
    const isProvider = location.pathname.startsWith("/provider") || user?.role === "PROVIDER";
    const starterSuggestions = isProvider ? PROVIDER_STARTER_SUGGESTIONS : CUSTOMER_STARTER_SUGGESTIONS;
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [isClearing, setIsClearing] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const prevScrollHeightRef = useRef<number>(0);
    const prevFirstMessageIdRef = useRef<string | null>(null);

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

    useLayoutEffect(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        const firstMsgId = messages[0]?.id ?? null;
        if (prevFirstMessageIdRef.current && firstMsgId !== prevFirstMessageIdRef.current && prevScrollHeightRef.current > 0) {
            const heightDiff = container.scrollHeight - prevScrollHeightRef.current;
            if (heightDiff > 0) {
                container.scrollTop = container.scrollTop + heightDiff;
            }
        }

        prevFirstMessageIdRef.current = firstMsgId;
        prevScrollHeightRef.current = container.scrollHeight;
    }, [messages]);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const target = e.currentTarget;
        if (target.scrollTop <= 40 && hasMore && !isLoadingOlder && !isHistoryLoading) {
            if (scrollContainerRef.current) {
                prevScrollHeightRef.current = scrollContainerRef.current.scrollHeight;
            }
            onLoadOlder?.();
        }
    };

    return (
        <div className={`ai-chat-root ${isPage ? "ai-chat-page-card" : "ai-chat-popup-card"}`}>
            <div className="ai-chat-header">
                <div className="flex items-center gap-3">
                    <div className="ai-chat-avatar-wrap">
                        <img src="/briosolve-logo.svg" alt="BrioSolve" className="w-5 h-5 object-contain brightness-0 invert" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm leading-tight text-white m-0">
                            {isProvider ? "BrioSolve Provider Assistant" : "BrioSolve Assistant"}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span className="text-[11px] text-white/90 font-medium">
                                Online
                            </span>
                        </div>
                    </div>
                </div>

                <div className="ai-chat-header-actions">
                    {onNewChat && !sessionLimitReached && (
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

            <div
                className="ai-chat-body-thread"
                ref={scrollContainerRef}
                onScroll={handleScroll}
            >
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
                    ) : messages.length === 0 && !isPage ? (
                        <div className="ai-chat-moby-greeting">
                            <div className="ai-chat-moby-avatar">
                                <i className="fas fa-robot text-xs" />
                            </div>
                            <div className="ai-chat-moby-bubble">
                                I&apos;m listening. Where shall we start?
                            </div>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="ai-chat-empty-state">
                            <div className="ai-chat-empty-icon">
                                <img src="/briosolve-logo.svg" alt="BrioSolve" className="w-8 h-8 object-contain" />
                            </div>
                            <h4 className="text-base font-bold text-[var(--ai-text)] m-0 mb-3">
                                {isProvider ? "How can we assist your business today?" : "How can we assist you today?"}
                            </h4>

                            <div className="ai-chat-suggestions">
                                {starterSuggestions.map((item, index) => (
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
                        <>
                            {hasMore && (
                                <div className="flex justify-center py-1.5 shrink-0">
                                    {isLoadingOlder ? (
                                        <div className="flex items-center gap-2 py-1 px-3 rounded-full bg-[var(--ai-surface-elevated)] border border-[var(--ai-border)] text-[11px] text-[var(--ai-text-secondary)]">
                                            <div className="w-3.5 h-3.5 border-2 border-[var(--ai-primary)] border-t-transparent rounded-full animate-spin" />
                                            <span>Loading older messages...</span>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (scrollContainerRef.current) {
                                                    prevScrollHeightRef.current = scrollContainerRef.current.scrollHeight;
                                                }
                                                onLoadOlder?.();
                                            }}
                                            className="text-[11px] px-3 py-1 rounded-full bg-[var(--ai-surface-elevated)] border border-[var(--ai-border)] text-[var(--ai-text-secondary)] hover:text-white hover:border-[var(--ai-primary)] transition-colors cursor-pointer"
                                        >
                                            <i className="fas fa-arrow-up mr-1 text-[9px]" />
                                            Load older messages
                                        </button>
                                    )}
                                </div>
                            )}
                            {messages.map((msg) => (
                                <ChatMessage
                                    key={msg.id}
                                    message={msg}
                                    onSelectOption={onSendMessage}
                                />
                            ))}
                        </>
                    )}

                    {isLoading && (
                        <div className="ai-chat-message-row incoming">
                            <div className="ai-chat-bubble-wrap">
                                <div className="ai-chat-avatar-mini">
                                    <img src="/briosolve-logo.svg" alt="BrioSolve" className="w-3.5 h-3.5 object-contain brightness-0 invert" />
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

            {sessionLimitReached && messages.length === 0 ? (
                <div className="ai-chat-input-bar flex items-center justify-center">
                    <div className="ai-chat-input-bar-inner w-full">
                        <div className="ai-chat-input-wrap opacity-75 cursor-not-allowed select-none flex items-center gap-3 px-4 py-3">
                            <i className="fas fa-folder-minus text-amber-400 text-sm flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-[var(--ai-text)] m-0 leading-tight">Session Limit Reached</p>
                                <p className="text-[10px] text-[var(--ai-text-secondary)] m-0 mt-0.5 leading-tight">
                                    You have reached your maximum active chat sessions. Delete an older conversation in the full view to start a new chat.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : tokenLimitReached ? (
                <div className="ai-chat-input-bar flex items-center justify-center">
                    <div className="ai-chat-input-bar-inner w-full">
                        <div className="ai-chat-input-wrap opacity-60 cursor-not-allowed select-none flex items-center gap-3 px-4 py-3">
                            <i className="fas fa-lock text-orange-400 text-sm flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-[var(--ai-text)] m-0 leading-tight">Monthly AI token quota reached</p>
                                <p className="text-[10px] text-[var(--ai-text-secondary)] m-0 mt-0.5 leading-tight">
                                    {tokenUsageLabel || "Upgrade to Pro or Premium for unlimited AI access."}
                                </p>
                            </div>
                            <span className="text-[10px] font-bold text-orange-400 bg-orange-400/10 border border-orange-400/30 rounded-full px-2 py-0.5 flex-shrink-0">LIMIT REACHED</span>
                        </div>
                    </div>
                </div>
            ) : (
                <ChatInput
                    onSend={onSendMessage}
                    disabled={isLoading}
                    placeholder={isProvider ? "Ask BrioSolve Business Advisor anything..." : "Ask BrioSolve Assistant anything..."}
                    isPage={isPage}
                />
            )}

            {!isPage && messages.length === 0 && !isHistoryLoading && (
                <div className="ai-chat-side-actions-panel">
                    {starterSuggestions.map((item, idx) => (
                        <button
                            key={idx}
                            type="button"
                            className={`ai-chat-side-action-card ${idx === 1 ? "is-recommended" : ""}`}
                            onClick={() => onSendMessage(item.prompt)}
                        >
                            {idx === 1 && (
                                <span className="ai-chat-recommended-badge">Recommended</span>
                            )}
                            <span className="flex items-center gap-2">
                                <i className={`${item.icon} text-[#ff7900] text-xs`} />
                                <span className="ai-chat-side-action-label">{item.label}</span>
                            </span>
                            <i className="fas fa-chevron-right text-[11px] opacity-70" />
                        </button>
                    ))}
                </div>
            )}

            {!isPage && messages.length === 0 && !isHistoryLoading && (
                <div className="ai-chat-side-actions-panel">
                    {starterSuggestions.map((item, idx) => (
                        <button
                            key={idx}
                            type="button"
                            className={`ai-chat-side-action-card ${idx === 1 ? "is-recommended" : ""}`}
                            onClick={() => onSendMessage(item.prompt)}
                        >
                            {idx === 1 && (
                                <span className="ai-chat-recommended-badge">Recommended</span>
                            )}
                            <span className="flex items-center gap-2">
                                <i className={`${item.icon} text-[#ff7900] text-xs`} />
                                <span className="ai-chat-side-action-label">{item.label}</span>
                            </span>
                            <i className="fas fa-chevron-right text-[11px] opacity-70" />
                        </button>
                    ))}
                </div>
            )}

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
