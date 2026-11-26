import React from "react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import type { AiChatMessageItem } from "../types";

interface ChatWindowProps {
    messages: AiChatMessageItem[];
    isLoading: boolean;
    onSendMessage: (msg: string) => void;
    onClose?: () => void;
    onClear?: () => void;
    messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
    messages,
    isLoading,
    onSendMessage,
    onClose,
    onClear,
    messagesEndRef,
}) => {
    return (
        <div className="flex flex-col h-full bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-zinc-800 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white select-none">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                        <i className="fas fa-sparkles text-amber-300 text-sm" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-sm leading-tight">Brio AI Assistant</h3>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-[11px] text-blue-100 font-medium">Online</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1">
                    {onClear && messages.length > 0 && (
                        <button
                            type="button"
                            onClick={onClear}
                            title="Clear conversation"
                            className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                        >
                            <i className="fas fa-trash-alt text-xs" />
                        </button>
                    )}
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            title="Close chat"
                            className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                        >
                            <i className="fas fa-times text-sm" />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-1">
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500 dark:text-zinc-400">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-zinc-800 flex items-center justify-center text-blue-600 dark:text-blue-400 text-xl mb-3 shadow-sm">
                            <i className="fas fa-comments" />
                        </div>
                        <h4 className="text-sm font-semibold text-gray-800 dark:text-zinc-200">How can I help you today?</h4>
                        <p className="text-xs text-gray-400 dark:text-zinc-400 mt-1 max-w-[240px]">
                            Ask me to compare quotations, check booking status, or answer questions.
                        </p>
                    </div>
                ) : (
                    messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
                )}

                {isLoading && (
                    <div className="flex w-full justify-start mb-4">
                        <div className="flex items-end max-w-[82%] sm:max-w-[75%] gap-2 flex-row">
                            <div className="w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs shrink-0">
                                <i className="fas fa-robot text-[11px]" />
                            </div>
                            <div className="px-4 py-3 rounded-2xl bg-gray-100 text-gray-800 dark:bg-zinc-800 dark:text-zinc-100 border border-gray-200/60 dark:border-zinc-700/60 rounded-bl-none shadow-sm flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-gray-400 dark:bg-zinc-400 animate-bounce [animation-delay:-0.3s]" />
                                <span className="w-2 h-2 rounded-full bg-gray-400 dark:bg-zinc-400 animate-bounce [animation-delay:-0.15s]" />
                                <span className="w-2 h-2 rounded-full bg-gray-400 dark:bg-zinc-400 animate-bounce" />
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            <ChatInput onSend={onSendMessage} disabled={isLoading} />
        </div>
    );
};
