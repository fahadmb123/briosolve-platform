import React from "react";
import type { AiChatSession } from "../types";

interface AiChatSidebarProps {
    sessions: AiChatSession[];
    activeSessionId: string | null;
    onSelectSession: (id: string) => void;
    onNewChat: () => void;
    onDeleteSession: (id: string) => void;
    isLoading?: boolean;
    isOpen?: boolean;
    onClose?: () => void;
}

const BADGE_PALETTES = [
    { icon: "fas fa-comment-alt", bg: "rgba(124, 58, 237, 0.12)", color: "#7C3AED" },
    { icon: "fas fa-file-alt", bg: "rgba(13, 148, 136, 0.12)", color: "#0D9488" },
    { icon: "fas fa-atom", bg: "rgba(30, 41, 59, 0.12)", color: "#0EA5E9" },
    { icon: "fas fa-user", bg: "rgba(139, 92, 246, 0.12)", color: "#8B5CF6" },
    { icon: "fas fa-sparkles", bg: "rgba(245, 158, 11, 0.12)", color: "#D97706" },
];

function getSessionVisual(id: string, index: number) {
    let sum = 0;
    for (let i = 0; i < id.length; i++) {
        sum += id.charCodeAt(i);
    }
    return BADGE_PALETTES[(sum + index) % BADGE_PALETTES.length];
}

function formatSessionDate(dateVal: string | Date): string {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export const AiChatSidebar: React.FC<AiChatSidebarProps> = ({
    sessions,
    activeSessionId,
    onSelectSession,
    onNewChat,
    onDeleteSession,
    isLoading = false,
    isOpen = true,
    onClose,
}) => {
    return (
        <aside className={`ai-chat-sidebar ${isOpen ? "open" : "closed"}`}>
            <div className="ai-chat-sidebar-header">
                <button
                    type="button"
                    onClick={onNewChat}
                    className="ai-chat-sidebar-new-btn"
                >
                    <span>New chat</span>
                </button>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="ai-chat-sidebar-close-btn"
                        aria-label="Close sidebar"
                    >
                        <i className="fas fa-times" />
                    </button>
                )}
            </div>

            <div className="ai-chat-sidebar-list">
                {isLoading && sessions.length === 0 ? (
                    <div className="ai-chat-sidebar-loading" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((item) => (
                            <div key={item} className="ai-chat-sidebar-skeleton-item">
                                <div className="ai-chat-skeleton-avatar ai-chat-skeleton-shimmer" />
                                <div className="ai-chat-skeleton-lines">
                                    <div
                                        className="ai-chat-skeleton-title ai-chat-skeleton-shimmer"
                                        style={{ width: `${55 + (item % 3) * 18}%` }}
                                    />
                                    <div className="ai-chat-skeleton-date ai-chat-skeleton-shimmer" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : sessions.length === 0 ? (
                    <div className="ai-chat-sidebar-empty">
                        <i className="fas fa-comments text-2xl opacity-40 mb-2" />
                        <p className="text-xs">No conversations yet</p>
                    </div>
                ) : (
                    sessions.map((session, index) => {
                        const isActive = session.id === activeSessionId;
                        const visual = getSessionVisual(session.id, index);

                        return (
                            <div
                                key={session.id}
                                onClick={() => onSelectSession(session.id)}
                                className={`ai-chat-session-item ${isActive ? "active" : ""}`}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        onSelectSession(session.id);
                                    }
                                }}
                            >
                                <div
                                    className="ai-chat-session-icon"
                                    style={{
                                        backgroundColor: visual.bg,
                                        color: visual.color,
                                    }}
                                >
                                    <i className={visual.icon} />
                                </div>

                                <div className="ai-chat-session-info">
                                    <span className="ai-chat-session-title">
                                        {session.title || "Untitled Chat"}
                                    </span>
                                    <span className="ai-chat-session-date">
                                        {formatSessionDate(session.updatedAt || session.createdAt)}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDeleteSession(session.id);
                                    }}
                                    className="ai-chat-session-delete-btn"
                                    title="Delete chat"
                                    aria-label="Delete chat"
                                >
                                    <i className="fas fa-trash-alt text-xs" />
                                </button>
                            </div>
                        );
                    })
                )}
            </div>
        </aside>
    );
};
