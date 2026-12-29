export const SOCKET_CONSTANTS = {
  CONVERSATION_JOIN: "conversation:join",
  CONVERSATION_ERROR: "conversation:error",
  AUTHENTICATION_REQUIRED: "Authentication required",
  CONVERSATION_JOINED: "conversation:joined",
  UNABLE_TO_JOIN_CONVERSATION: "Unable to join conversation",
  CONVERSATION_LEAVE: "conversation:leave",
  TYPING_START: "typing:start",
  TYPING_STOP: "typing:stop",
  AUDIO: "audio",
  VIDEO: "video",
  CALL_INITIATE: "call:initiate",
  CALL_INCOMING: "call:incoming",
  VIDEO_2: "Video",
  AUDIO_2: "Audio",
  INFO: "INFO",
  SOMEONE: "Someone",
  CALL_ACCEPT: "call:accept",
  CALL_ACCEPTED: "call:accepted",
  CALL_REJECT: "call:reject",
  CALL_REJECTED: "call:rejected",
  DECLINED: "declined",
  CALL_END: "call:end",
  CALL_ENDED: "call:ended",
} as const;

export const SOCKET_ROOMS = {
  conversation: (conversationId: string) => `conversation:${conversationId}`,
  user: (userId: string) => `user:${userId}`,
} as const;

export const SOCKET_NOTIFICATIONS = {
  incomingCallTitle: (callTypeLabel: string) => `Incoming ${callTypeLabel} Call`,
  incomingCallMessage: (callerName?: string) => `${callerName || SOCKET_CONSTANTS.SOMEONE} is calling you...`,
} as const;
