import React from "react";
import type { AiChatMessageItem } from "../types";

interface ChatMessageProps {
    message: AiChatMessageItem;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
    const isUser = message.role === "user";

    const formattedTime = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "numeric",
        hour12: true,
    }).format(new Date(message.timestamp));

    return (
        <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"} mb-4`}>
            <div className={`flex items-end max-w-[82%] sm:max-w-[75%] gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
                <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0 ${
                        isUser
                            ? "bg-blue-600 text-white shadow-sm"
                            : "bg-amber-600 text-white shadow-sm"
                    }`}
                >
                    <i className={isUser ? "fas fa-user text-[11px]" : "fas fa-robot text-[11px]"} />
                </div>

                <div className="flex flex-col">
                    <div
                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                            isUser
                                ? "bg-blue-600 text-white rounded-br-none"
                                : message.status === "error"
                                ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800 rounded-bl-none"
                                : "bg-gray-100 text-gray-800 dark:bg-zinc-800 dark:text-zinc-100 border border-gray-200/60 dark:border-zinc-700/60 rounded-bl-none"
                        }`}
                    >
                        {message.content}
                    </div>

                    {message.toolCalls && message.toolCalls.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                            {message.toolCalls.map((tc, idx) => (
                                <span
                                    key={idx}
                                    className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50"
                                >
                                    <i className="fas fa-bolt text-[9px]" />
                                    <span>{tc.name}</span>
                                </span>
                            ))}
                        </div>
                    )}

                    <span
                        className={`text-[10px] text-gray-400 dark:text-zinc-400 mt-1 px-1 ${
                            isUser ? "text-right" : "text-left"
                        }`}
                    >
                        {formattedTime}
                    </span>
                </div>
            </div>
        </div>
    );
};
