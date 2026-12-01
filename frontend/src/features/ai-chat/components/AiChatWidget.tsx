import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAiChat } from "../hooks/useAiChat";
import { ChatWindow } from "./ChatWindow";
import { useAuthStore } from "../../auth/stores/auth.store";
import { useSubscription } from "../../subscription/hooks/useSubscription";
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
    const { hasFeature, getLimit, tier } = useSubscription();
    const hasAiAccess = hasFeature("ai_assistant_access");

    const {
        sessions,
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

    // Session limit enforcement
    const sessionLimitValue = getLimit("ai_sessions_limit");
    const sessionLimitReached =
        sessionLimitValue > 0 && sessions.length >= sessionLimitValue;

    // Token-limit: detect QUOTA_EXCEEDED error messages reactively
    const [tokenLimitReached, setTokenLimitReached] = useState(false);
    useEffect(() => {
        const lastMsg = messages[messages.length - 1];
        if (!lastMsg) return;
        if (lastMsg.role === "assistant" && lastMsg.status === "error") {
            const content = (lastMsg.content || "").toLowerCase();
            if (content.includes("quota") || content.includes("token quota")) {
                setTokenLimitReached(true);
            }
        } else if (lastMsg.role === "assistant" && lastMsg.status === "sent") {
            setTokenLimitReached(false);
        }
    }, [messages]);

    const tokenLimitValue = getLimit("ai_assistant_access");
    const tokenUsageLabel =
        tokenLimitValue > 0
            ? `You've reached your monthly AI token limit. Upgrade to Pro or Premium for unlimited access.`
            : undefined;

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
        user?.role === "ADMIN" ||
        tier === "FREE" ||
        !hasAiAccess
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
                    {!hasAiAccess ? (
                        <div className="ai-chat-popup-card">
                            <div className="ai-chat-header">
                                <div className="flex items-center gap-3">
                                    <div className="ai-chat-avatar-wrap">
                                        <img src="/briosolve-logo.svg" alt="BrioSolve" className="w-5 h-5 object-contain brightness-0 invert" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm leading-tight text-white m-0">BrioSolve AI Assistant</h3>
                                        <span className="text-[11px] text-white/90">Subscription Feature</span>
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
                                <div className="ai-chat-empty-icon" style={{ background: "rgba(255, 121, 0, 0.12)", color: "#ff7900" }}>
                                    <i className="fas fa-lock" />
                                </div>
                                <h4 className="text-base font-bold text-[var(--ai-text)] m-0 mb-1">
                                    Smart Assistant is Locked
                                </h4>
                                <p className="text-xs text-[var(--ai-text-secondary)] m-0 leading-relaxed mb-5">
                                    AI-powered quote evaluations, trade diagnostics, and automated assistance require an active Plus, Pro, or Premium subscription plan.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsOpen(false);
                                        navigate(user?.role === "PROVIDER" ? "/provider/subscription" : "/subscription");
                                    }}
                                    className="px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#FF7900] to-[#E06A00] hover:brightness-110 shadow-lg transition-all"
                                >
                                    <i className="fas fa-crown mr-1.5" /> View Subscription Plans
                                </button>
                            </div>
                        </div>
                    ) : user ? (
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
                            onNewChat={sessionLimitReached ? undefined : createNewSession}
                            onExpand={handleExpand}
                            messagesEndRef={messagesEndRef}
                            mode="popup"
                            tokenLimitReached={tokenLimitReached}
                            tokenUsageLabel={tokenUsageLabel}
                            sessionLimitReached={sessionLimitReached}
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
                className={`ai-chat-trigger-btn ${!hasAiAccess ? "is-locked" : ""}`}
                title={isOpen ? "Close Assistant" : (!hasAiAccess ? "Smart AI Assistant (Requires Subscription)" : "Chat with BrioSolve AI Assistant")}
                aria-label={isOpen ? "Close Assistant" : "Open Assistant"}
            >
                {isOpen ? (
                    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <img
                            src="https://res.cloudinary.com/zjhxcdmi/image/upload/v1796112990/Cheerful_Chatbot_Robot_Mascot.png"
                            alt="Close Assistant"
                            style={{ width: "80px", height: "80px", objectFit: "contain", filter: "drop-shadow(0 8px 18px rgba(0,0,0,0.35))" }}
                        />
                        <span
                            style={{
                                position: "absolute",
                                top: "0px",
                                right: "0px",
                                width: "22px",
                                height: "22px",
                                borderRadius: "9999px",
                                background: "#ff7900",
                                color: "#ffffff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "11px",
                                border: "2px solid #ffffff",
                                boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
                            }}
                        >
                            <i className="fas fa-times" />
                        </span>
                    </div>
                ) : (
                    <>
                        <img
                            src="https://res.cloudinary.com/zjhxcdmi/image/upload/v1796112990/Cheerful_Chatbot_Robot_Mascot.png"
                            alt="BrioSolve AI Assistant"
                            style={{ width: "84px", height: "84px", objectFit: "contain", filter: "drop-shadow(0 8px 18px rgba(0,0,0,0.35))" }}
                        />
                        {!hasAiAccess ? (
                            <span className="ai-chat-lock-badge" title="Subscription required">
                                <i className="fas fa-lock" />
                            </span>
                        ) : (
                            <span className="ai-chat-online-badge" />
                        )}
                    </>
                )}
            </button>
        </div>
    );
};
