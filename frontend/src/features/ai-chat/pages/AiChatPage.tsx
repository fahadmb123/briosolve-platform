import React from "react";
import { useAiChat } from "../hooks/useAiChat";
import { ChatWindow } from "../components/ChatWindow";
import "../styles/aiChat.css";

export const AiChatPage: React.FC = () => {
    const { messages, isLoading, sendMessage, clearMessages, messagesEndRef } = useAiChat();

    return (
        <div className="ai-chat-root ai-chat-page-container">
            <div className="ai-chat-page-card">
                <ChatWindow
                    messages={messages}
                    isLoading={isLoading}
                    onSendMessage={sendMessage}
                    onClear={clearMessages}
                    messagesEndRef={messagesEndRef}
                />
            </div>
        </div>
    );
};

export default AiChatPage;
