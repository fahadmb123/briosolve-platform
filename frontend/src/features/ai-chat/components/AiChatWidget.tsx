import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAiChat } from "../hooks/useAiChat";
import { ChatWindow } from "./ChatWindow";
import { useAuthStore } from "../../auth/stores/auth.store";
import "../styles/aiChat.css";

export const AiChatWidget: React.FC = () => {
    let pathname = "";
    try {
        pathname = useLocation().pathname;
    } catch {
        pathname = typeof window !== "undefined" ? window.location.pathname : "";
    }

    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const [isOpen, setIsOpen] = useState(false);

    const {
        messages,
        isLoading,
        isHistoryLoading,
        isLoadingOlder,
        hasMore,
        loadOlderMessages,
        sendMessage,
        createNewSession,
        clearMessages,
        messagesEndRef,
    } = useAiChat(undefined, undefined, isOpen);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen) {
                setIsOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen]);

    if (
        !isAuthenticated ||
        !user ||
        pathname.startsWith("/ai-assistant") ||
        pathname.startsWith("/provider/ai-assistant") ||
        pathname.startsWith("/admin") ||
        user?.role === "ADMIN"
    ) {
        return null;
    }

    const handleExpand = () => {
        setIsOpen(false);
        const targetRoute = user?.role === "PROVIDER" ? "/provider/ai-assistant" : "/ai-assistant";
        navigate(targetRoute);
    };

    return (
        <div className="ai-chat-root ai-chat-widget-wrapper">
            {isOpen && (
                <>
                    {user ? (
                        <ChatWindow
                            messages={messages}
                            isLoading={isLoading}
                            isHistoryLoading={isHistoryLoading}
                            isLoadingOlder={isLoadingOlder}
                            hasMore={hasMore}
                            onLoadOlder={loadOlderMessages}
                            onSendMessage={sendMessage}
                            onClose={() => setIsOpen(false)}
                            onClear={clearMessages}
                            onNewChat={createNewSession}
                            onExpand={handleExpand}
                            messagesEndRef={messagesEndRef}
                            mode="popup"
                        />
                    ) : (
                        <div className="ai-chat-popup-card">
                            <div className="ai-chat-header">
                                <div className="flex items-center gap-3">
                                    <div className="ai-chat-avatar-wrap">
                                        <img src="/briosolve-logo.svg" alt="BrioSolve" className="w-5 h-5 object-contain brightness-0 invert" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm leading-tight text-white m-0">BrioSolve Assistant</h3>
                                        <span className="text-[11px] text-white/90">Sign in to start</span>
                                    </div>
                                </div>
                                <div className="ai-chat-header-actions">
                                    <button
                                        type="button"
                                        onClick={() => setIsOpen(false)}
                                        title="Close chat"
                                        className="ai-chat-header-btn"
                                        aria-label="Close chat"
                                    >
                                        <i className="fas fa-times text-sm" />
                                    </button>
                                </div>
                            </div>

                            <div className="ai-chat-empty-state">
                                <div className="ai-chat-empty-icon">
                                    <i className="fas fa-lock" />
                                </div>
                                <h4 className="text-base font-bold text-[var(--ai-text)] m-0 mb-1">
                                    Sign In to Access Support
                                </h4>
                                <p className="text-xs text-[var(--ai-text-secondary)] m-0 leading-relaxed mb-5">
                                    Log in to evaluate quotes, manage bookings, check wallet balance, and get recommendations.
                                </p>
                                <Link
                                    to="/login"
                                    onClick={() => setIsOpen(false)}
                                    className="px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#FF7900] to-[#E06A00] hover:brightness-110 shadow-lg transition-all"
                                >
                                    Sign In Now
                                </Link>
                            </div>
                        </div>
                    )}
                </>
            )}

            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="ai-chat-trigger-btn"
                title={isOpen ? "Close Assistant" : "Chat with BrioSolve AI Assistant"}
                aria-label={isOpen ? "Close Assistant" : "Open Assistant"}
            >
                {isOpen ? (
                    <i className="fas fa-times text-xl" />
                ) : (
                    <>
                        <i className="fas fa-comment-dots text-xl" />
                        <span className="ai-chat-online-badge" />
                    </>
                )}
            </button>
        </div>
    );
};
