import type { AgentToolCallRecord } from "../adapters/IAgentAdapter";
export interface AiChatMessageProps {
    id: string;
    userId: string;
    role: "user" | "model";
    content: string;
    toolCalls?: AgentToolCallRecord[] | null;
    sessionId?: string;
    createdAt?: Date;
}

export class AiChatMessage {
    private readonly _id: string;
    private readonly _userId: string;
    private readonly _role: "user" | "model";
    private readonly _content: string;
    private readonly _toolCalls?: AgentToolCallRecord[] | null;
    private readonly _sessionId?: string;
    private readonly _createdAt: Date;

    constructor(props: AiChatMessageProps) {
        this._id = props.id;
        this._userId = props.userId;
        this._role = props.role;
        this._content = props.content;
        this._toolCalls = props.toolCalls ?? null;
        this._sessionId = props.sessionId;
        this._createdAt = props.createdAt ?? new Date();
    }

    get id(): string {
        return this._id;
    }

    get userId(): string {
        return this._userId;
    }

    get role(): "user" | "model" {
        return this._role;
    }

    get content(): string {
        return this._content;
    }

    get toolCalls(): AgentToolCallRecord[] | null | undefined {
        return this._toolCalls;
    }

    get sessionId(): string | undefined {
        return this._sessionId;
    }

    get createdAt(): Date {
        return this._createdAt;
    }
}
