import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAiChat } from "../hooks/useAiChat";
import { ChatWindow } from "../components/ChatWindow";
import { AiChatSidebar } from "../components/AiChatSidebar";
import { useAuthStore } from "../../auth/stores/auth.store";
import { useSubscription } from "../../subscription/hooks/useSubscription";
import "../styles/aiChat.css";

export const AiChatPage: React.FC = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const location = useLocation();
    const navigate = useNavigate();
    const user = useAuthStore((s) => s.user);
    const { hasFeature, getLimit, isLoading: isSubLoading } = useSubscription();
    const hasAiAccess = hasFeature("ai_assistant_access");

    const locationState = location.state as { serviceRequestId?: string; initialPrompt?: string } | null;
    const serviceRequestId = locationState?.serviceRequestId;
    const initialPrompt = locationState?.initialPrompt;

    const {
        sessions,
        activeSessionId,
        messages,
        isLoading,
        isLoadingSessions,
        isHistoryLoading,
        isLoadingOlder,
        hasMore,
        loadOlderMessages,
        selectSession,
        createNewSession,
        deleteSession,
        sendMessage,
        clearMessages,
        messagesEndRef,
    } = useAiChat(serviceRequestId);

    // ── Session limit ────────────────────────────────────────────────────────
    // -1 = unlimited, 0 = no access (blocked upstream), >0 = hard cap
    const sessionLimitValue = getLimit("ai_sessions_limit");
    const sessionLimitReached =
        sessionLimitValue > 0 && sessions.length >= sessionLimitValue;

    // ── Token limit ──────────────────────────────────────────────────────────
    // Detected reactively: when the AI replies with a QUOTA_EXCEEDED message
    // (the backend 403 is caught by useAiChat and surfaced as an error message)
    const tokenLimitValue = getLimit("ai_assistant_access");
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
            // Successful reply means quota is fine
            setTokenLimitReached(false);
        }
    }, [messages]);

    const tokenUsageLabel =
        tokenLimitValue > 0
            ? `You've reached your monthly AI token limit (${tokenLimitValue.toLocaleString()} tokens). Upgrade to Pro or Premium for unlimited access.`
            : undefined;

    // ── Initial prompt from navigation state ─────────────────────────────────
    const initialSentRef = useRef(false);
    useEffect(() => {
        if (initialPrompt && !initialSentRef.current && !isLoadingSessions) {
            initialSentRef.current = true;
            createNewSession();
            sendMessage(initialPrompt);
        }
    }, [initialPrompt, isLoadingSessions, createNewSession, sendMessage]);

    return (
        <div className="ai-chat-root ai-chat-page-container">
            <div className="ai-chat-layout-wrapper">
                <AiChatSidebar
                    sessions={sessions}
                    activeSessionId={activeSessionId}
                    onSelectSession={selectSession}
                    onNewChat={() => createNewSession()}
                    onDeleteSession={deleteSession}
                    isLoading={isLoadingSessions}
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    sessionLimit={sessionLimitValue}
                />
                <main className="ai-chat-main-content">
                    {!sidebarOpen && (
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="ai-chat-sidebar-toggle-btn"
                            aria-label="Open conversation sidebar"
                        >
                            <i className="fas fa-bars" />
                        </button>
                    )}
                    <ChatWindow
                        messages={messages}
                        isLoading={isLoading}
                        isHistoryLoading={isHistoryLoading}
                        isLoadingOlder={isLoadingOlder}
                        hasMore={hasMore}
                        onLoadOlder={loadOlderMessages}
                        onSendMessage={sendMessage}
                        onClear={clearMessages}
                        messagesEndRef={messagesEndRef}
                        mode="page"
                        tokenLimitReached={tokenLimitReached}
                        tokenUsageLabel={tokenUsageLabel}
                        sessionLimitReached={sessionLimitReached}
                    />
                    {!isSubLoading && !hasAiAccess && (
                        <div className="ai-chat-locked-overlay">
                            <div className="ai-chat-locked-card">
                                <div className="ai-chat-locked-icon">
                                    <i className="fas fa-lock" />
                                </div>
                                <h3 className="ai-chat-locked-title">Smart AI Assistant is Locked</h3>
                                <p className="ai-chat-locked-desc">
                                    AI-powered bid comparisons, smart pricing breakdowns, and real-time trade assistance require an active Plus, Pro, or Premium subscription plan.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => navigate(user?.role === "PROVIDER" ? "/provider/subscription" : "/subscription")}
                                    className="ai-chat-locked-btn"
                                >
                                    <i className="fas fa-crown" />
                                    <span>View Subscription Plans</span>
                                </button>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default AiChatPage;
