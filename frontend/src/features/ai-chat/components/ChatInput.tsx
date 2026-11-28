import React, { useState, useRef, useEffect } from "react";
import "../styles/aiChat.css";

interface ChatInputProps {
    onSend: (message: string) => void;
    disabled?: boolean;
    placeholder?: string;
    isPage?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
    onSend,
    disabled = false,
    placeholder = "Ask BrioSolve Assistant anything...",
    isPage = false,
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
        if (!isPage && textareaRef.current) {
            textareaRef.current.focus();
        }
    }, [isPage]);

    useEffect(() => {
        if (!disabled && textareaRef.current) {
            textareaRef.current.focus();
        }
    }, [disabled]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
    }, [text]);

    const activePlaceholder = disabled ? "AI is thinking..." : placeholder;
    const helperText = disabled ? "Please wait, AI is generating response..." : "Press Enter to send, Shift + Enter for new line";

    const inputContent = (
        <div className={`ai-chat-input-wrap ${disabled ? "opacity-80" : ""}`}>
            <textarea
                ref={textareaRef}
                rows={1}
                value={text}
                disabled={disabled}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={activePlaceholder}
                className="ai-chat-textarea border-0 ring-0 focus:ring-0 focus:border-transparent focus:outline-none focus:shadow-none outline-none shadow-none"
            />
            <button
                type="submit"
                disabled={disabled || !text.trim()}
                className="ai-chat-send-btn focus:outline-none focus:ring-0"
                aria-label="Send message"
            >
                {disabled ? (
                    <i className="fas fa-spinner fa-spin text-xs" />
                ) : (
                    <i className="fas fa-paper-plane text-xs" />
                )}
            </button>
        </div>
    );

    return (
        <form onSubmit={handleSubmit} className="ai-chat-input-bar">
            {isPage ? (
                <div className="ai-chat-input-bar-inner">
                    {inputContent}
                    <div className="text-[10px] text-center text-gray-400 mt-1.5 opacity-75">
                        {helperText}
                    </div>
                </div>
            ) : (
                <>
                    {inputContent}
                    <div className="text-[10px] text-center text-gray-400 mt-1.5 opacity-75">
                        {helperText}
                    </div>
                </>
            )}
        </form>
    );
};
