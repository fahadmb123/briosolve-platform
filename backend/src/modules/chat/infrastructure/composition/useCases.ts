import type { Server } from "socket.io";
import { conversationRepository, conversationParticipantRepository, messageRepository } from "./repositories";
import { StartConversationUseCase } from "../../application/use-cases/conversation/startConversation.useCase";
import { GetConversationsUseCase } from "../../application/use-cases/conversation/getConversations.useCase";
import { GetMessagesUseCase } from "../../application/use-cases/message/getMessages.useCase";
import { JoinConversationUseCase } from "../../application/use-cases/conversation/joinConversation.useCase";
import { MarkMessagesAsReadUseCase } from "../../application/use-cases/message/markMessagesAsRead.useCase";
import { SendMessageUseCase } from "../../application/use-cases/message/sendMessage.useCase";
import { SocketIoMessageDeliveryAdapter } from "../adapters/socket-io-message-delivery.adapter";
import { webPushDelivery } from "../../../notification/infrastructure/composition/useCases";

export const startConversationUseCase = new StartConversationUseCase(
    conversationRepository,
    conversationParticipantRepository
);

export const getConversationsUseCase = new GetConversationsUseCase(
    conversationRepository
);

export const getMessagesUseCase = new GetMessagesUseCase(
    conversationParticipantRepository,
    messageRepository
);

export const joinConversationUseCase = new JoinConversationUseCase(
    conversationParticipantRepository
);

export function createMarkMessagesAsReadUseCase(io: Server): MarkMessagesAsReadUseCase {
    const messageDelivery = new SocketIoMessageDeliveryAdapter(io);
    return new MarkMessagesAsReadUseCase(
        conversationParticipantRepository,
        messageDelivery
    );
}

export function createSendMessageUseCase(io: Server): SendMessageUseCase {
    const messageDelivery = new SocketIoMessageDeliveryAdapter(io, webPushDelivery);
    return new SendMessageUseCase(
        conversationRepository,
        conversationParticipantRepository,
        messageRepository,
        messageDelivery
    );
}

