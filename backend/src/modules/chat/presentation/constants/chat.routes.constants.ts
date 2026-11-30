export const CHAT_ROUTES = {
    CONVERSATIONS: "/conversations",
    MESSAGES: "/conversations/:conversationId/messages",
    UPLOAD: "/upload",
    READ: "/conversations/:conversationId/read"
} as const;
