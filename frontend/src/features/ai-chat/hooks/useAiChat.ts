import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { ApiError } from "../../../shared/api/ApiError";
import { aiChatService } from "../services/aiChat.service";
import type { AiChatMessageItem, AiChatSession } from "../types";
import { useAuthStore } from "../../auth/stores/auth.store";

export function useAiChat(serviceRequestId?: string, defaultSessionId?: string) {
    const user = useAuthStore((state) => state.user);
    const [sessions, setSessions] = useState<AiChatSession[]>([]);
    const [activeSessionId, setActiveSessionId] = useState<string | null>(defaultSessionId ?? null);
    const [messages, setMessages] = useState<AiChatMessageItem[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isLoadingSessions, setIsLoadingSessions] = useState<boolean>(false);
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

    const loadSessions = useCallback(async () => {
        if (!user) {
            setSessions([]);
            setActiveSessionId(null);
            return;
        }
        setIsLoadingSessions(true);
        try {
            const list = await aiChatService.getSessions();
            setSessions(list);
            setActiveSessionId((prev) => {
                if (prev && list.some((s) => s.id === prev)) {
                    return prev;
                }
                return list.length > 0 ? list[0].id : null;
            });
        } catch {
            setSessions([]);
        } finally {
            setIsLoadingSessions(false);
        }
    }, [user]);

    useEffect(() => {
        loadSessions();
    }, [loadSessions]);

    const loadHistoryForSession = useCallback(async (sessionId: string | null) => {
        if (!user) return;
        if (!sessionId) {
            setMessages([]);
            return;
        }
        try {
            const history = await aiChatService.getHistory(50, sessionId);
            if (Array.isArray(history) && history.length > 0) {
                const mapped: AiChatMessageItem[] = history
                    .map((item: any, index: number) => ({
                        id: item.id || `hist-${index}-${Date.now()}`,
                        role: (item.role === "model" ? "assistant" : "user") as "user" | "assistant",
                        content: item.content,
                        timestamp: item.createdAt ? new Date(item.createdAt) : new Date(),
                        toolCalls: item.toolCalls,
                        sessionId: item.sessionId,
                        status: "sent" as const,
                    }))
                    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
                setMessages(mapped);
            } else {
                setMessages([]);
            }
        } catch {
            setMessages([]);
        }
    }, [user]);

    useEffect(() => {
        loadHistoryForSession(activeSessionId);
    }, [activeSessionId, loadHistoryForSession]);

    const selectSession = useCallback((sessionId: string) => {
        setActiveSessionId(sessionId);
        setError(null);
    }, []);

    const createNewSession = useCallback(async (title?: string) => {
        if (!user) return null;
        try {
            const newSession = await aiChatService.createSession(title);
            setSessions((prev) => [newSession, ...prev.filter((s) => s.id !== newSession.id)]);
            setActiveSessionId(newSession.id);
            setMessages([]);
            setError(null);
            return newSession;
        } catch {
            setActiveSessionId(null);
            setMessages([]);
            return null;
        }
    }, [user]);

    const deleteSession = useCallback(async (sessionId: string) => {
        try {
            await aiChatService.deleteSession(sessionId);
            setSessions((prev) => {
                const remaining = prev.filter((s) => s.id !== sessionId);
                if (activeSessionId === sessionId) {
                    const nextId = remaining.length > 0 ? remaining[0].id : null;
                    setActiveSessionId(nextId);
                }
                return remaining;
            });
        } catch {
            setError("Failed to delete chat session.");
        }
    }, [activeSessionId]);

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
                sessionId: activeSessionId ?? undefined,
                status: "sent",
            };

            setMessages((prev) => [...prev, userMsg]);
            setIsLoading(true);
            setError(null);

            try {
                const response = await aiChatService.sendMessage({
                    message: trimmed,
                    serviceRequestId,
                    sessionId: activeSessionId ?? undefined,
                });

                if (response.sessionId && response.sessionId !== activeSessionId) {
                    setActiveSessionId(response.sessionId);
                    const list = await aiChatService.getSessions();
                    setSessions(list);
                }

                const aiMsg: AiChatMessageItem = {
                    id: `ai-${Date.now()}`,
                    role: "assistant",
                    content: response.message,
                    timestamp: new Date(),
                    toolCalls: response.toolCalls,
                    sessionId: response.sessionId || activeSessionId || undefined,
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
        [isLoading, activeSessionId, serviceRequestId]
    );

    const clearMessages = useCallback(() => {
        setMessages([]);
        setError(null);
    }, []);

    return {
        sessions,
        activeSessionId,
        messages,
        isLoading,
        isLoadingSessions,
        error,
        selectSession,
        createNewSession,
        deleteSession,
        sendMessage,
        clearMessages,
        refreshSessions: loadSessions,
        messagesEndRef,
        scrollToBottom,
    };
}
