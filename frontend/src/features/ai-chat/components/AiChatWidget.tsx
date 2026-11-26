import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAiChat } from "../hooks/useAiChat";
import { ChatWindow } from "./ChatWindow";
import { useAuthStore } from "../../auth/stores/auth.store";

export const AiChatWidget: React.FC = () => {
    const user = useAuthStore((state) => state.user);
    const [isOpen, setIsOpen] = useState(false);
    const { messages, isLoading, sendMessage, clearMessages, messagesEndRef } = useAiChat();

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            {isOpen && (
                <div className="w-[360px] sm:w-[400px] h-[540px] max-h-[85vh] mb-3 transition-all duration-200 ease-out animate-in fade-in slide-in-from-bottom-5">
                    {user ? (
                        <ChatWindow
                            messages={messages}
                            isLoading={isLoading}
                            onSendMessage={sendMessage}
                            onClose={() => setIsOpen(false)}
                            onClear={clearMessages}
                            messagesEndRef={messagesEndRef}
                        />
                    ) : (
                        <div className="flex flex-col h-full bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-zinc-800 overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white select-none">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                        <i className="fas fa-sparkles text-amber-300 text-sm" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-sm leading-tight">Brio AI Assistant</h3>
                                        <span className="text-[11px] text-blue-100 font-medium">Please sign in</span>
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
                            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-zinc-800 flex items-center justify-center text-blue-600 dark:text-blue-400 text-2xl mb-4 shadow-sm">
                                    <i className="fas fa-robot" />
                                </div>
                                <h4 className="text-base font-semibold text-gray-800 dark:text-zinc-200 mb-1">
                                    Sign In to Chat
                                </h4>
                                <p className="text-xs text-gray-500 dark:text-zinc-400 mb-6 max-w-[240px]">
                                    Log in to your account to get personalized quotes, booking assistance, and recommendations.
                                </p>
                                <Link
                                    to="/login"
                                    onClick={() => setIsOpen(false)}
                                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl shadow-md hover:shadow-lg transition-all"
                                >
                                    Sign In Now
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-14 h-14 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xl hover:shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer relative"
                aria-label={isOpen ? "Close AI Chat" : "Open AI Chat"}
            >
                {isOpen ? (
                    <i className="fas fa-times text-xl" />
                ) : (
                    <>
                        <i className="fas fa-sparkles text-xl text-amber-300" />
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full" />
                    </>
                )}
            </button>
        </div>
    );
};
