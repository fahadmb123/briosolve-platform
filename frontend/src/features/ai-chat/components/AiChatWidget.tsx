import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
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

    const user = useAuthStore((state) => state.user);
    const [isOpen, setIsOpen] = useState(false);
    const { messages, isLoading, sendMessage, clearMessages, messagesEndRef } = useAiChat();

    if (pathname.startsWith("/ai-assistant")) {
        return null;
    }

    return (
        <div className="ai-chat-root ai-chat-widget-wrapper">
            {isOpen && (
                <>
                    {user ? (
                        <ChatWindow
                            messages={messages}
                            isLoading={isLoading}
                            onSendMessage={sendMessage}
                            onClose={() => setIsOpen(false)}
                            onClear={clearMessages}
                            messagesEndRef={messagesEndRef}
                            mode="popup"
                        />
                    ) : (
                        <div className="ai-chat-popup-card">
                            <div className="ai-chat-header">
                                <div className="flex items-center gap-3">
                                    <div className="ai-chat-avatar-wrap">
                                        <svg className="w-5 h-5 text-[#FFE642]" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm leading-tight text-white m-0">Brio AI Assistant</h3>
                                        <span className="text-[11px] text-white/90">Sign in to start</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    title="Close chat"
                                    className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                                >
                                    <i className="fas fa-times text-sm" />
                                </button>
                            </div>

                            <div className="ai-chat-empty-state">
                                <div className="ai-chat-empty-icon">
                                    <i className="fas fa-lock" />
                                </div>
                                <h4 className="text-base font-bold text-[var(--ai-text)] m-0 mb-1">
                                    Sign In to Chat
                                </h4>
                                <p className="text-xs text-[var(--ai-text-secondary)] m-0 leading-relaxed mb-5">
                                    Log in to evaluate quotes, manage bookings, and get smart recommendations.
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
                aria-label={isOpen ? "Close AI Chat" : "Open AI Chat"}
            >
                {isOpen ? (
                    <i className="fas fa-times text-xl" />
                ) : (
                    <>
                        <svg className="w-6 h-6 text-[#FFE642]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                        </svg>
                        <span className="ai-chat-online-badge" />
                    </>
                )}
            </button>
        </div>
    );
};
