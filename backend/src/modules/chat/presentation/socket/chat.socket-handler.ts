import type { DefaultEventsMap, Socket } from "socket.io";
import { JoinConversationUseCase } from "../../application/use-cases/conversation/joinConversation.useCase";
import type { SocketData } from "../../../../shared/realtime/types/socket-data.types";

export class ChatSocketHandler {
    constructor(
        private readonly _joinConversationUseCase: JoinConversationUseCase
    ) { }

    register(socket: Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>): void {
        socket.on("conversation:join", async (conversationId: string) => {
            try {
                const userId = socket.data.user?.userId ?? (socket.data as { userId?: string })?.userId;

                if (!userId) {
                    socket.emit("conversation:error", {
                        message: "Authentication required"
                    });
                    return;
                }

                await this._joinConversationUseCase.execute({
                    conversationId,
                    userId
                });

                await socket.join(`conversation:${conversationId}`);

                socket.emit("conversation:joined", {
                    conversationId
                });
            } catch (error: unknown) {
                socket.emit("conversation:error", {
                    message: error instanceof Error
                        ? error.message
                        : "Unable to join conversation"
                });
            }
        });

        socket.on("conversation:leave", async (conversationId: string) => {
            await socket.leave(`conversation:${conversationId}`);
        });

        socket.on("typing:start", (data: { conversationId: string; recipientId?: string }) => {
            const userId = socket.data.user?.userId ?? (socket.data as { userId?: string })?.userId;
            if (!userId || !data?.conversationId) return;
            const payload = {
                conversationId: String(data.conversationId).trim(),
                userId: String(userId).trim()
            };
            socket.to(`conversation:${payload.conversationId}`).emit("typing:start", payload);
            if (data.recipientId) {
                socket.to(`user:${String(data.recipientId).trim()}`).emit("typing:start", payload);
            }
        });

        socket.on("typing:stop", (data: { conversationId: string; recipientId?: string }) => {
            const userId = socket.data.user?.userId ?? (socket.data as { userId?: string })?.userId;
            if (!userId || !data?.conversationId) return;
            const payload = {
                conversationId: String(data.conversationId).trim(),
                userId: String(userId).trim()
            };
            socket.to(`conversation:${payload.conversationId}`).emit("typing:stop", payload);
            if (data.recipientId) {
                socket.to(`user:${String(data.recipientId).trim()}`).emit("typing:stop", payload);
            }
        });
    }
}
