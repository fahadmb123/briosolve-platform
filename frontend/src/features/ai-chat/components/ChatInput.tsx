import React, { useState, useRef, useEffect } from "react";
import { useSubscription } from "../../subscription";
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
    const [showUsagePopover, setShowUsagePopover] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const { subscription, getLimit } = useSubscription();

    const tokensLimit = getLimit("ai_assistant_access");
    const tokensUsed = subscription?.tokensUsed ?? 0;
    const isUnlimited = tokensLimit === -1;
    const tokensLeft = isUnlimited ? null : Math.max(0, tokensLimit - tokensUsed);
    const usagePct = isUnlimited || tokensLimit <= 0 ? 0 : Math.min(100, Math.round((tokensUsed / tokensLimit) * 100));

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
    const limitDisplay = isUnlimited
        ? "1,000,000"
        : tokensLimit > 0
        ? tokensLimit.toLocaleString()
        : "0";

    const inputContent = (
        <div className={`ai-chat-input-box ${disabled ? "opacity-80" : ""}`}>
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
            <div className="ai-chat-input-bottom-row">
                <div
                    className="ai-usage-trigger-wrap"
                    onMouseEnter={() => setShowUsagePopover(true)}
                    onMouseLeave={() => setShowUsagePopover(false)}
                >
                    <button
                        type="button"
                        className="ai-usage-trigger-btn"
                        tabIndex={-1}
                    >
                        <i className="fas fa-brain text-[10px]" />
                        <span>View Usage</span>
                        <i className="fas fa-chevron-down text-[9px] opacity-70" />
                    </button>

                    {showUsagePopover && (
                        <div className="ai-usage-popover">
                            <div className="ai-usage-popover-header">
                                <div className="ai-usage-popover-title-wrap">
                                    <i className="fas fa-brain text-[#ff7900] text-xs" />
                                    <span className="ai-usage-popover-title">AI Monthly Token Utilization</span>
                                </div>
                                <span className="ai-usage-popover-count">
                                    {tokensUsed.toLocaleString()} / {limitDisplay}
                                </span>
                            </div>

                            <div className="ai-usage-bar-track">
                                <div
                                    className="ai-usage-bar-fill"
                                    style={{ width: `${tokensUsed > 0 ? Math.max(2, usagePct) : 0}%` }}
                                />
                            </div>

                            <div className="ai-usage-popover-footer">
                                <span>
                                    {isUnlimited
                                        ? `${Math.max(0, 1000000 - tokensUsed).toLocaleString()} tokens left`
                                        : `${(tokensLeft ?? 0).toLocaleString()} tokens left`}
                                </span>
                                <span>{usagePct}% quota consumed</span>
                            </div>
                        </div>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={disabled || !text.trim()}
                    className="ai-chat-send-circle-btn focus:outline-none focus:ring-0"
                    aria-label="Send message"
                >
                    {disabled ? (
                        <i className="fas fa-spinner fa-spin text-xs" />
                    ) : (
                        <i className="fas fa-arrow-right text-xs" />
                    )}
                </button>
            </div>
        </div>
    );

    return (
        <form onSubmit={handleSubmit} className="ai-chat-input-bar">
            {isPage ? (
                <div className="ai-chat-input-bar-inner">
                    {inputContent}
                    <div className="ai-chat-helper-text text-center mt-1.5">
                        {helperText}
                    </div>
                </div>
            ) : (
                <>
                    {inputContent}
                    <div className="ai-chat-helper-text text-center mt-1.5">
                        {helperText}
                    </div>
                </>
            )}
        </form>
    );
};
