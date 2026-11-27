import React, { useState, useRef, useEffect } from "react";
import "../styles/aiChat.css";

interface ChatInputProps {
    onSend: (message: string) => void;
    disabled?: boolean;
    placeholder?: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({
    onSend,
    disabled = false,
    placeholder = "Ask Brio AI anything...",
}) => {
    const [text, setText] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleSubmit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed || disabled) return;
        onSend(trimmed);
        setText("");
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
    }, [text]);

    return (
        <form onSubmit={handleSubmit} className="ai-chat-input-bar">
            <div className="ai-chat-input-wrap">
                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={text}
                    disabled={disabled}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    className="ai-chat-textarea"
                />
                <button
                    type="submit"
                    disabled={disabled || !text.trim()}
                    className="ai-chat-send-btn"
                    aria-label="Send message"
                >
                    <i className="fas fa-paper-plane text-xs" />
                </button>
            </div>
            <div className="text-[10px] text-center text-gray-400 mt-1.5 opacity-75">
                Press Enter to send, Shift + Enter for new line
            </div>
        </form>
    );
};
