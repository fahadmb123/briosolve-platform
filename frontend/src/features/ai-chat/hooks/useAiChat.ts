import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { ApiError } from "../../../shared/api/ApiError";
import { aiChatService } from "../services/aiChat.service";
import type { AiChatMessageItem } from "../types";
import { useAuthStore } from "../../auth/stores/auth.store";

export function useAiChat(serviceRequestId?: string) {
    const user = useAuthStore((state) => state.user);
    const [messages, setMessages] = useState<AiChatMessageItem[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    const scrollToBottom = useCallback((smooth = true) => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({
                behavior: smooth ? "smooth" : "auto",
            });
        }
    }, []);

    useEffect(() => {
        scrollToBottom(true);
    }, [messages, isLoading, scrollToBottom]);

    const loadHistory = useCallback(async () => {
        if (!user) return;
        try {
            const history = await aiChatService.getHistory(50);
            if (Array.isArray(history) && history.length > 0) {
                const mapped: AiChatMessageItem[] = history
                    .map((item: any, index: number) => ({
                        id: item.id || `hist-${index}-${Date.now()}`,
                        role: (item.role === "model" ? "assistant" : "user") as "user" | "assistant",
                        content: item.content,
                        timestamp: item.createdAt ? new Date(item.createdAt) : new Date(),
                        toolCalls: item.toolCalls,
                        status: "sent" as const,
                    }))
                    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
                setMessages(mapped);
            }
        } catch {
            setMessages([]);
        }
    }, [user]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const sendMessage = useCallback(
        async (text: string) => {
            const trimmed = text.trim();
            if (!trimmed || isLoading) return;

            const userMessageId = `user-${Date.now()}`;
            const userMsg: AiChatMessageItem = {
                id: userMessageId,
                role: "user",
                content: trimmed,
                timestamp: new Date(),
                status: "sent",
            };

            setMessages((prev) => [...prev, userMsg]);
            setIsLoading(true);
            setError(null);

            try {
                const response = await aiChatService.sendMessage({
                    message: trimmed,
                    serviceRequestId,
                });

                const aiMsg: AiChatMessageItem = {
                    id: `ai-${Date.now()}`,
                    role: "assistant",
                    content: response.message,
                    timestamp: new Date(),
                    toolCalls: response.toolCalls,
                    status: "sent",
                };

                setMessages((prev) => [...prev, aiMsg]);
            } catch (err: unknown) {
                let friendlyMsg = "Sorry, I encountered an issue. Please try again.";
                if (err instanceof ApiError) {
                    if (err.status === 429) {
                        friendlyMsg = "The AI is resting, please try again in a minute.";
                    } else if (err.message && err.message !== "An unexpected error occurred") {
                        friendlyMsg = err.message;
                    }
                } else if (axios.isAxiosError(err)) {
                    if (err.response?.status === 429) {
                        friendlyMsg = "The AI is resting, please try again in a minute.";
                    } else if (err.response?.data?.message) {
                        friendlyMsg = err.response.data.message;
                    } else if (!err.response) {
                        friendlyMsg = "Network connection lost. Please check your internet and try again.";
                    }
                }
                setError(friendlyMsg);
                const errorAiMsg: AiChatMessageItem = {
                    id: `ai-err-${Date.now()}`,
                    role: "assistant",
                    content: friendlyMsg,
                    timestamp: new Date(),
                    status: "error",
                };
                setMessages((prev) => [...prev, errorAiMsg]);
            } finally {
                setIsLoading(false);
            }
        },
        [isLoading, serviceRequestId]
    );

    const clearMessages = useCallback(() => {
        setMessages([]);
        setError(null);
    }, []);

    return {
        messages,
        isLoading,
        error,
        sendMessage,
        clearMessages,
        messagesEndRef,
        scrollToBottom,
    };
}
