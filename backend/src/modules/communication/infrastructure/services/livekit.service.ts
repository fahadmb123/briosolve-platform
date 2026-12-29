import { AccessToken } from "livekit-server-sdk";
import { ILiveKitService, GenerateTokenParams } from "../../domain/services/ILiveKitService";
import { envConfig } from "../../../../shared/config/env.config";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";

export class LiveKitService implements ILiveKitService {
    async generateToken(params: GenerateTokenParams): Promise<{ token: string; serverUrl: string }> {
        const apiKey = envConfig.LIVEKIT_API_KEY;
        const apiSecret = envConfig.LIVEKIT_API_SECRET;
        const serverUrl = envConfig.LIVEKIT_URL;

        if (!apiKey || !apiSecret || !serverUrl) {
            throw new ApplicationError(ERROR_CODES.SERVER_ERROR, ERROR_MESSAGES.COMMUNICATION.LIVEKIT_CONFIGURATION_IS_MISSING, ERROR_KINDS.INTERNAL);
        }

        const at = new AccessToken(apiKey, apiSecret, {
            identity: params.participantIdentity,
            name: params.participantName || params.participantIdentity
        });

        at.addGrant({
            roomJoin: true,
            room: params.roomName,
            canPublish: true,
            canSubscribe: true
        });

        const token = await at.toJwt();

        return {
            token,
            serverUrl
        };
    }
}

