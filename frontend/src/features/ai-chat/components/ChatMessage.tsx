import React from "react";
import type { AiChatMessageItem } from "../types";
import "../styles/aiChat.css";

interface ChatMessageProps {
    message: AiChatMessageItem;
}

function parseInlineFormatting(text: string): React.ReactNode[] {
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
    return parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
            return (
                <strong key={index} className="font-semibold text-[var(--ai-text,#0F172A)] dark:text-white">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        if (part.startsWith("*") && part.endsWith("*")) {
            return <em key={index}>{part.slice(1, -1)}</em>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
            return (
                <code
                    key={index}
                    className="px-1.5 py-0.5 mx-0.5 rounded bg-black/5 dark:bg-white/10 text-[11px] font-mono text-[#FF7900] font-semibold"
                >
                    {part.slice(1, -1)}
                </code>
            );
        }
        return part;
    });
}

function formatContent(content: string): React.ReactNode {
    const rawLines = content.split("\n");
    const elements: React.ReactNode[] = [];
    let currentBulletList: React.ReactNode[] = [];
    let listCounter = 0;

    const flushList = () => {
        if (currentBulletList.length > 0) {
            elements.push(
                <ul key={`list-${listCounter++}`} className="ai-chat-response-list">
                    {currentBulletList}
                </ul>
            );
            currentBulletList = [];
        }
    };

    rawLines.forEach((line, index) => {
        const trimmed = line.trim();

        if (!trimmed) {
            flushList();
            elements.push(<div key={`spacer-${index}`} className="h-1.5" />);
            return;
        }

        const isHeading3 = trimmed.startsWith("### ");
        const isHeading2 = trimmed.startsWith("## ");
        const isHeading1 = trimmed.startsWith("# ");

        if (isHeading1 || isHeading2 || isHeading3) {
            flushList();
            const headingText = trimmed.replace(/^#+\s+/, "");
            elements.push(
                <div key={`heading-${index}`} className="ai-chat-response-heading">
                    {parseInlineFormatting(headingText)}
                </div>
            );
            return;
        }

        const bulletMatch = trimmed.match(/^([-*•]|\d+\.)\s+(.+)$/);
        if (bulletMatch) {
            const prefix = bulletMatch[1];
            const itemText = bulletMatch[2];
            const isNumbered = /^\d+\./.test(prefix);

            currentBulletList.push(
                <li key={`item-${index}`} className="ai-chat-response-item">
                    <span className="ai-chat-response-bullet">
                        {isNumbered ? prefix : "•"}
                    </span>
                    <span className="ai-chat-response-text">
                        {parseInlineFormatting(itemText)}
                    </span>
                </li>
            );
            return;
        }

        flushList();
        elements.push(
            <p key={`p-${index}`} className="ai-chat-response-paragraph">
                {parseInlineFormatting(trimmed)}
            </p>
        );
    });

    flushList();
    return elements;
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
                    <div className="ai-chat-avatar-mini" title="BrioSolve Assistant">
                        <i className="fas fa-headset text-xs" />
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
                        {isUser ? message.content : formatContent(message.content)}
                    </div>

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
