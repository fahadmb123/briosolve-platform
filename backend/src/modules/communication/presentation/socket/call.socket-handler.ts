import { randomUUID } from "node:crypto";
import type { DefaultEventsMap, Server, Socket } from "socket.io";
import type { SocketData } from "../../../../shared/realtime/types/socket-data.types";
import type { INotificationDelivery } from "../../../notification/application/interfaces/INotificationDelivery";
import { SOCKET_CONSTANTS, SOCKET_ROOMS, SOCKET_NOTIFICATIONS } from "../../../../shared/constants/socket";

export interface InitiateCallPayload {
    recipientId: string;
    roomName: string;
    callType: typeof SOCKET_CONSTANTS.AUDIO | typeof SOCKET_CONSTANTS.VIDEO;
    callerName: string;
    callerAvatar?: string;
    conversationId?: string;
}

export interface AcceptCallPayload {
    callerId: string;
    roomName: string;
}

export interface RejectCallPayload {
    callerId: string;
    roomName: string;
    reason?: string;
}

export interface EndCallPayload {
    targetUserId: string;
    roomName: string;
    duration?: number;
}

export class CallSocketHandler {
    constructor(
        private readonly _io: Server,
        private readonly _pushDelivery?: INotificationDelivery
    ) {}

    register(socket: Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>): void {
        const userId = socket.data.user?.userId;
        const normalizedUserId = String(userId).trim();

        socket.on(SOCKET_CONSTANTS.CALL_INITIATE, (payload: InitiateCallPayload) => {
            if (!payload || !payload.recipientId) return;
            const recipientId = String(payload.recipientId).trim();

            this._io.to(SOCKET_ROOMS.user(recipientId)).emit(SOCKET_CONSTANTS.CALL_INCOMING, {
                callerId: normalizedUserId,
                callerName: payload.callerName,
                callerAvatar: payload.callerAvatar,
                roomName: payload.roomName,
                callType: payload.callType || SOCKET_CONSTANTS.AUDIO,
                conversationId: payload.conversationId
            });

            if (this._pushDelivery) {
                const callTypeLabel = payload.callType === SOCKET_CONSTANTS.VIDEO ? SOCKET_CONSTANTS.VIDEO_2 : SOCKET_CONSTANTS.AUDIO_2;
                this._pushDelivery.deliver({
                    id: randomUUID(),
                    recipient_id: recipientId,
                    type: SOCKET_CONSTANTS.INFO,
                    title: SOCKET_NOTIFICATIONS.incomingCallTitle(callTypeLabel),
                    message: SOCKET_NOTIFICATIONS.incomingCallMessage(payload.callerName),
                    is_read: false,
                    read_at: null,
                    created_at: new Date() as never
                }).catch(() => {});
            }
        });

        socket.on(SOCKET_CONSTANTS.CALL_ACCEPT, (payload: AcceptCallPayload) => {
            if (!payload || !payload.callerId) return;
            this._io.to(SOCKET_ROOMS.user(String(payload.callerId).trim())).emit(SOCKET_CONSTANTS.CALL_ACCEPTED, {
                calleeId: normalizedUserId,
                roomName: payload.roomName
            });
        });

        socket.on(SOCKET_CONSTANTS.CALL_REJECT, (payload: RejectCallPayload) => {
            if (!payload || !payload.callerId) return;
            this._io.to(SOCKET_ROOMS.user(String(payload.callerId).trim())).emit(SOCKET_CONSTANTS.CALL_REJECTED, {
                calleeId: normalizedUserId,
                roomName: payload.roomName,
                reason: payload.reason || SOCKET_CONSTANTS.DECLINED
            });
        });

        socket.on(SOCKET_CONSTANTS.CALL_END, (payload: EndCallPayload) => {
            if (!payload || !payload.targetUserId) return;
            this._io.to(SOCKET_ROOMS.user(String(payload.targetUserId).trim())).emit(SOCKET_CONSTANTS.CALL_ENDED, {
                userId: normalizedUserId,
                roomName: payload.roomName,
                duration: payload.duration
            });
        });
    }
}
