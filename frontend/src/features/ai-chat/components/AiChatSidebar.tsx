import React, { useState } from "react";
import type { AiChatSession } from "../types";
import { ConfirmModal } from "../../../shared/components/ui/ConfirmModal/ConfirmModal";

interface AiChatSidebarProps {
    sessions: AiChatSession[];
    activeSessionId: string | null;
    onSelectSession: (id: string) => void;
    onNewChat: () => void;
    onDeleteSession: (id: string) => Promise<void> | void;
    isLoading?: boolean;
    isOpen?: boolean;
    onClose?: () => void;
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
    const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState<boolean>(false);

    const handleConfirmDelete = async () => {
        if (!sessionToDelete) return;
        setIsDeleting(true);
        try {
            await onDeleteSession(sessionToDelete);
            setSessionToDelete(null);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <aside className={`ai-chat-sidebar ${isOpen ? "open" : "closed"}`}>
            <div className="ai-chat-sidebar-header">
                <div className="ai-chat-sidebar-brand flex items-center justify-between w-full mb-3 px-1">
                    <div className="flex items-center gap-2">
                        <img src="/briosolve-logo.svg" alt="BrioSolve" className="w-5 h-5 object-contain" />
                        <span className="font-bold text-sm tracking-tight text-[var(--ai-text)]">Brio AI</span>
                    </div>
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
                <button
                    type="button"
                    onClick={onNewChat}
                    className="ai-chat-sidebar-new-btn"
                >
                    <i className="fas fa-plus text-xs" />
                    <span>New chat</span>
                </button>
            </div>

            <div className="ai-chat-sidebar-list">
                {isLoading && sessions.length === 0 ? (
                    <div className="ai-chat-sidebar-loading" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((item) => (
                            <div key={item} className="ai-chat-sidebar-skeleton-item">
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
                    sessions.map((session) => {
                        const isActive = session.id === activeSessionId;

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
                                        setSessionToDelete(session.id);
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

            <ConfirmModal
                isOpen={Boolean(sessionToDelete)}
                title="Delete Conversation"
                message="Are you sure you want to delete this chat conversation? This action cannot be undone."
                confirmText="Delete"
                cancelText="Cancel"
                isDanger={true}
                isLoading={isDeleting}
                onConfirm={handleConfirmDelete}
                onCancel={() => {
                    if (!isDeleting) {
                        setSessionToDelete(null);
                    }
                }}
            />
        </aside>
    );
};
