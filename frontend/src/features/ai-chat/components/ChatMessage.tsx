import React from "react";
import type { AiChatMessageItem } from "../types";
import "../styles/aiChat.css";

interface ChatMessageProps {
    message: AiChatMessageItem;
}

function formatText(content: string): React.ReactNode {
    const lines = content.split("\n");
    return lines.map((line, lineIndex) => {
        const trimmed = line.trim();
        const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ");
        const lineContent = isBullet ? trimmed.replace(/^[-*•]\s+/, "") : line;

        const parts = lineContent.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
        const formattedParts = parts.map((part, partIndex) => {
            if (part.startsWith("**") && part.endsWith("**")) {
                return <strong key={partIndex} className="font-semibold">{part.slice(2, -2)}</strong>;
            }
            if (part.startsWith("*") && part.endsWith("*")) {
                return <em key={partIndex}>{part.slice(1, -1)}</em>;
            }
            if (part.startsWith("`") && part.endsWith("`")) {
                return (
                    <code
                        key={partIndex}
                        className="px-1.5 py-0.5 rounded bg-black/20 text-amber-300 text-[11px] font-mono"
                    >
                        {part.slice(1, -1)}
                    </code>
                );
            }
            return part;
        });

        if (isBullet) {
            return (
                <div key={lineIndex} className="flex items-start gap-2 my-0.5">
                    <span className="text-[#FFA042] text-xs mt-0.5">•</span>
                    <span>{formattedParts}</span>
                </div>
            );
        }

        return (
            <React.Fragment key={lineIndex}>
                {formattedParts}
                {lineIndex < lines.length - 1 && <br />}
            </React.Fragment>
        );
    });
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
    const isUser = message.role === "user";

    const formattedTime = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "numeric",
        hour12: true,
    }).format(new Date(message.timestamp));

    return (
        <div className={`ai-chat-message-row ${isUser ? "outgoing" : "incoming"}`}>
            <div className="ai-chat-bubble-wrap">
                {!isUser && (
                    <div className="ai-chat-avatar-mini">
                        <svg className="w-3.5 h-3.5 text-[#FFE642]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                        </svg>
                    </div>
                )}

                <div className="flex flex-col">
                    <div
                        className={
                            isUser
                                ? "ai-chat-bubble-user"
                                : message.status === "error"
                                ? "ai-chat-bubble-agent is-error"
                                : "ai-chat-bubble-agent"
                        }
                    >
                        {formatText(message.content)}
                    </div>

                    {message.toolCalls && message.toolCalls.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                            {message.toolCalls.map((tc, idx) => (
                                <span key={idx} className="ai-chat-tool-pill">
                                    <i className="fas fa-bolt text-[9px]" />
                                    <span>{tc.name}</span>
                                </span>
                            ))}
                        </div>
                    )}

                    <span
                        className={`ai-chat-meta-time ${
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
