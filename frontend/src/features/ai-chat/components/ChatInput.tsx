import React, { useState, useRef, useEffect } from "react";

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
        <form onSubmit={handleSubmit} className="p-3 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-zinc-800">
            <div className="flex items-end gap-2 bg-gray-50 dark:bg-zinc-800/80 rounded-xl px-3 py-2 border border-gray-200 dark:border-zinc-700/80 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all">
                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={text}
                    disabled={disabled}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    className="flex-1 bg-transparent border-0 resize-none outline-none text-sm text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 max-h-28 overflow-y-auto leading-relaxed"
                />
                <button
                    type="submit"
                    disabled={disabled || !text.trim()}
                    className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 text-white transition-colors shrink-0 flex items-center justify-center cursor-pointer"
                    aria-label="Send message"
                >
                    <i className="fas fa-paper-plane text-xs" />
                </button>
            </div>
            <div className="text-[10px] text-gray-400 dark:text-zinc-500 mt-1.5 px-1 text-center">
                Press Enter to send, Shift + Enter for new line
            </div>
        </form>
    );
};
