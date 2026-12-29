import type { DefaultEventsMap, Socket } from "socket.io";
import { JoinConversationUseCase } from "../../application/use-cases/conversation/joinConversation.useCase";
import type { SocketData } from "../../../../shared/realtime/types/socket-data.types";
import { SOCKET_CONSTANTS, SOCKET_ROOMS } from "../../../../shared/constants/socket";

export class ChatSocketHandler {
    constructor(
        private readonly _joinConversationUseCase: JoinConversationUseCase
    ) { }

    register(socket: Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>): void {
        socket.on(SOCKET_CONSTANTS.CONVERSATION_JOIN, async (conversationId: string) => {
            try {
                const userId = socket.data.user?.userId ?? (socket.data as { userId?: string })?.userId;

                if (!userId) {
                    socket.emit(SOCKET_CONSTANTS.CONVERSATION_ERROR, {
                        message: SOCKET_CONSTANTS.AUTHENTICATION_REQUIRED
                    });
                    return;
                }

                await this._joinConversationUseCase.execute({
                    conversationId,
                    userId
                });

                await socket.join(SOCKET_ROOMS.conversation(conversationId));

                socket.emit(SOCKET_CONSTANTS.CONVERSATION_JOINED, {
                    conversationId
                });
            } catch (error: unknown) {
                socket.emit(SOCKET_CONSTANTS.CONVERSATION_ERROR, {
                    message: error instanceof Error
                        ? error.message
                        : SOCKET_CONSTANTS.UNABLE_TO_JOIN_CONVERSATION
                });
            }
        });

        socket.on(SOCKET_CONSTANTS.CONVERSATION_LEAVE, async (conversationId: string) => {
            await socket.leave(SOCKET_ROOMS.conversation(conversationId));
        });

        socket.on(SOCKET_CONSTANTS.TYPING_START, (data: { conversationId: string; recipientId?: string }) => {
            const userId = socket.data.user?.userId ?? (socket.data as { userId?: string })?.userId;
            if (!userId || !data?.conversationId) return;
            const payload = {
                conversationId: String(data.conversationId).trim(),
                userId: String(userId).trim()
            };
            socket.to(SOCKET_ROOMS.conversation(payload.conversationId)).emit(SOCKET_CONSTANTS.TYPING_START, payload);
            if (data.recipientId) {
                socket.to(SOCKET_ROOMS.user(String(data.recipientId).trim())).emit(SOCKET_CONSTANTS.TYPING_START, payload);
            }
        });

        socket.on(SOCKET_CONSTANTS.TYPING_STOP, (data: { conversationId: string; recipientId?: string }) => {
            const userId = socket.data.user?.userId ?? (socket.data as { userId?: string })?.userId;
            if (!userId || !data?.conversationId) return;
            const payload = {
                conversationId: String(data.conversationId).trim(),
                userId: String(userId).trim()
            };
            socket.to(SOCKET_ROOMS.conversation(payload.conversationId)).emit(SOCKET_CONSTANTS.TYPING_STOP, payload);
            if (data.recipientId) {
                socket.to(SOCKET_ROOMS.user(String(data.recipientId).trim())).emit(SOCKET_CONSTANTS.TYPING_STOP, payload);
            }
        });
    }
}
