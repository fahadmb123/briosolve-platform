import React from "react";
import { useAiChat } from "../hooks/useAiChat";
import { ChatWindow } from "../components/ChatWindow";

export const AiChatPage: React.FC = () => {
    const { messages, isLoading, sendMessage, clearMessages, messagesEndRef } = useAiChat();

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 p-4 sm:p-6 lg:p-8 flex items-center justify-center">
            <div className="w-full max-w-3xl h-[85vh] flex flex-col">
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
