import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAiChat } from "../hooks/useAiChat";
import { ChatWindow } from "../components/ChatWindow";
import { AiChatSidebar } from "../components/AiChatSidebar";
import "../styles/aiChat.css";

export const AiChatPage: React.FC = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const location = useLocation();
    const serviceRequestId = (location.state as any)?.serviceRequestId;
    const initialPrompt = (location.state as any)?.initialPrompt;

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
                    />
                </main>
            </div>
        </div>
    );
};

export default AiChatPage;
