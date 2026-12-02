import { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { ApiError } from "../../../shared/api/ApiError";
import { aiChatService } from "../services/aiChat.service";
import type { AiChatMessageItem, AiChatSession } from "../types";
import { useAuthStore } from "../../auth/stores/auth.store";
import { useSubscriptionStore } from "../../subscription/stores/subscription.store";

export function useAiChat(serviceRequestId?: string, defaultSessionId?: string, enabled: boolean = true) {
    const queryClient = useQueryClient();
    const user = useAuthStore((state) => state.user);
    const [sessions, setSessions] = useState<AiChatSession[]>([]);
    const [activeSessionId, setActiveSessionId] = useState<string | null>(defaultSessionId ?? null);
    const [messagesMap, setMessagesMap] = useState<Record<string, AiChatMessageItem[]>>({});
    const [draftMessages, setDraftMessages] = useState<AiChatMessageItem[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isLoadingSessions, setIsLoadingSessions] = useState<boolean>(false);
    const [isHistoryLoading, setIsHistoryLoading] = useState<boolean>(false);
    const [isLoadingOlder, setIsLoadingOlder] = useState<boolean>(false);
    const [hasMoreMap, setHasMoreMap] = useState<Record<string, boolean>>({});
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const lastMessageIdRef = useRef<string | null>(null);
    const prevActiveSessionIdRef = useRef<string | null>(null);

    const messages = activeSessionId ? (messagesMap[activeSessionId] || []) : draftMessages;

    const scrollToBottom = useCallback(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({
                behavior: "auto",
            });
        }
    }, []);

    useEffect(() => {
        const lastMsg = messages[messages.length - 1];
        const lastId = lastMsg ? lastMsg.id : null;
        const sessionChanged = prevActiveSessionIdRef.current !== activeSessionId;
        const newMsgArrived = lastId !== null && lastId !== lastMessageIdRef.current;

        if (sessionChanged || newMsgArrived || isLoading) {
            scrollToBottom();
        }

        lastMessageIdRef.current = lastId;
        prevActiveSessionIdRef.current = activeSessionId;
    }, [messages, isLoading, activeSessionId, scrollToBottom]);

    const loadSessions = useCallback(async () => {
        if (!enabled || !user) {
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
    }, [enabled, user]);

    useEffect(() => {
        if (enabled) {
            loadSessions();
        }
    }, [enabled, loadSessions]);

    const loadHistoryForSession = useCallback(async (sessionId: string | null) => {
        if (!enabled || !user || !sessionId) {
            setIsHistoryLoading(false);
            return;
        }

        if (messagesMap[sessionId] !== undefined) {
            setIsHistoryLoading(false);
            return;
        }

        setIsHistoryLoading(true);
        try {
            const limit = 20;
            const history = await aiChatService.getHistory(limit, sessionId, 0);
            if (Array.isArray(history) && history.length > 0) {
                const mapped: AiChatMessageItem[] = history
                    .map((item, index: number) => ({
                        id: item.id || `hist-${index}-${Date.now()}`,
                        role: (item.role === "model" ? "assistant" : "user") as "user" | "assistant",
                        content: item.content,
                        timestamp: item.createdAt ? new Date(item.createdAt) : new Date(),
                        toolCalls: (item.toolCalls as AiChatMessageItem["toolCalls"]) || undefined,
                        sessionId: (item as { sessionId?: string }).sessionId,
                        status: "sent" as const,
                    }))
                    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
                setMessagesMap((prev) => ({
                    ...prev,
                    [sessionId]: mapped,
                }));
                setHasMoreMap((prev) => ({
                    ...prev,
                    [sessionId]: history.length >= limit,
                }));
            } else {
                setMessagesMap((prev) => ({
                    ...prev,
                    [sessionId]: [],
                }));
                setHasMoreMap((prev) => ({
                    ...prev,
                    [sessionId]: false,
                }));
            }
        } catch {
            setMessagesMap((prev) => ({
                ...prev,
                [sessionId]: [],
            }));
            setHasMoreMap((prev) => ({
                ...prev,
                [sessionId]: false,
            }));
        } finally {
            setIsHistoryLoading(false);
        }
    }, [enabled, user, messagesMap]);

    const loadOlderMessages = useCallback(async () => {
        if (!enabled || !user || !activeSessionId || isLoadingOlder || isHistoryLoading) {
            return;
        }

        if (hasMoreMap[activeSessionId] === false) {
            return;
        }

        const currentMessages = messagesMap[activeSessionId] || [];
        if (currentMessages.length === 0) {
            return;
        }

        const limit = 20;
        const offset = currentMessages.length;
        const oldestMessage = currentMessages[0];
        const before = oldestMessage?.timestamp instanceof Date ? oldestMessage.timestamp.toISOString() : undefined;

        setIsLoadingOlder(true);
        try {
            const olderHistory = await aiChatService.getHistory(limit, activeSessionId, offset, before);
            if (Array.isArray(olderHistory) && olderHistory.length > 0) {
                const existingIds = new Set(currentMessages.map((m) => m.id));
                const mapped: AiChatMessageItem[] = olderHistory
                    .filter((item) => !existingIds.has(item.id))
                    .map((item, index: number) => ({
                        id: item.id || `older-${index}-${Date.now()}`,
                        role: (item.role === "model" ? "assistant" : "user") as "user" | "assistant",
                        content: item.content,
                        timestamp: item.createdAt ? new Date(item.createdAt) : new Date(),
                        toolCalls: (item.toolCalls as AiChatMessageItem["toolCalls"]) || undefined,
                        sessionId: (item as { sessionId?: string }).sessionId,
                        status: "sent" as const,
                    }))
                    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

                setMessagesMap((prev) => ({
                    ...prev,
                    [activeSessionId]: [...mapped, ...(prev[activeSessionId] || [])],
                }));
                setHasMoreMap((prev) => ({
                    ...prev,
                    [activeSessionId]: olderHistory.length >= limit,
                }));
            } else {
                setHasMoreMap((prev) => ({
                    ...prev,
                    [activeSessionId]: false,
                }));
            }
        } catch {
            setHasMoreMap((prev) => ({
                ...prev,
                [activeSessionId]: false,
            }));
        } finally {
            setIsLoadingOlder(false);
        }
    }, [enabled, user, activeSessionId, isLoadingOlder, isHistoryLoading, hasMoreMap, messagesMap]);

    useEffect(() => {
        if (enabled && activeSessionId) {
            loadHistoryForSession(activeSessionId);
        }
    }, [enabled, activeSessionId, loadHistoryForSession]);

    const selectSession = useCallback((sessionId: string) => {
        setActiveSessionId(sessionId);
        setError(null);
    }, []);

    const createNewSession = useCallback(() => {
        setActiveSessionId(null);
        setDraftMessages([]);
        setError(null);
    }, []);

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
            setMessagesMap((prev) => {
                const next = { ...prev };
                delete next[sessionId];
                return next;
            });
            setHasMoreMap((prev) => {
                const next = { ...prev };
                delete next[sessionId];
                return next;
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

            if (activeSessionId) {
                setMessagesMap((prev) => ({
                    ...prev,
                    [activeSessionId]: [...(prev[activeSessionId] || []), userMsg],
                }));
            } else {
                setDraftMessages((prev) => [...prev, userMsg]);
            }

            setIsLoading(true);
            setError(null);

            try {
                const response = await aiChatService.sendMessage({
                    message: trimmed,
                    serviceRequestId,
                    sessionId: activeSessionId ?? undefined,
                });

                queryClient.invalidateQueries({ queryKey: ["mySubscription"] });
                useSubscriptionStore.getState().fetchSubscription(true);

                const targetSessionId = response.sessionId || activeSessionId;
                const aiMsg: AiChatMessageItem = {
                    id: `ai-${Date.now()}`,
                    role: "assistant",
                    content: response.message,
                    timestamp: new Date(),
                    toolCalls: response.toolCalls,
                    sessionId: targetSessionId ?? undefined,
                    status: "sent",
                };

                if (response.sessionId && response.sessionId !== activeSessionId) {
                    setMessagesMap((prev) => ({
                        ...prev,
                        [response.sessionId!]: [...draftMessages, userMsg, aiMsg],
                    }));
                    setDraftMessages([]);
                    setActiveSessionId(response.sessionId);
                    const list = await aiChatService.getSessions();
                    setSessions(list);
                } else if (targetSessionId) {
                    setMessagesMap((prev) => ({
                        ...prev,
                        [targetSessionId]: [...(prev[targetSessionId] || []), aiMsg],
                    }));
                } else {
                    setDraftMessages((prev) => [...prev, aiMsg]);
                }
            } catch (err: unknown) {
                let friendlyMsg = "Sorry, I encountered an issue. Please try again.";
                if (err instanceof ApiError) {
                    if (err.status === 429) {
                        friendlyMsg = "The AI is resting, please try again in a minute.";
                    } else if ((err as { response?: { data?: { message?: string } }; message?: string })?.message && (err as { response?: { data?: { message?: string } }; message?: string })?.message !== "An unexpected error occurred") {
                        friendlyMsg = (err as { response?: { data?: { message?: string } }; message?: string })?.message || friendlyMsg;
                    }
                } else if (axios.isAxiosError(err)) {
                    if ((err as { response?: { status?: number } })?.response?.status === 429) {
                        friendlyMsg = "The AI is resting, please try again in a minute.";
                    } else if ((err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message) {
                        friendlyMsg = err.response?.data?.message || friendlyMsg;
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
                if (activeSessionId) {
                    setMessagesMap((prev) => ({
                        ...prev,
                        [activeSessionId]: [...(prev[activeSessionId] || []), errorAiMsg],
                    }));
                } else {
                    setDraftMessages((prev) => [...prev, errorAiMsg]);
                }
            } finally {
                setIsLoading(false);
            }
        },
        [isLoading, activeSessionId, draftMessages, serviceRequestId]
    );

    const clearMessages = useCallback(() => {
        if (activeSessionId) {
            setMessagesMap((prev) => ({
                ...prev,
                [activeSessionId]: [],
            }));
            setHasMoreMap((prev) => ({
                ...prev,
                [activeSessionId]: false,
            }));
        } else {
            setDraftMessages([]);
        }
        setError(null);
    }, [activeSessionId]);

    return {
        sessions,
        activeSessionId,
        messages,
        isLoading,
        isLoadingSessions,
        isHistoryLoading,
        isLoadingOlder,
        hasMore: activeSessionId ? (hasMoreMap[activeSessionId] ?? false) : false,
        error,
        selectSession,
        createNewSession,
        deleteSession,
        sendMessage,
        clearMessages,
        loadOlderMessages,
        refreshSessions: loadSessions,
        messagesEndRef,
        scrollToBottom,
    };
}
