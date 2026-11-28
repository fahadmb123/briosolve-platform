export interface AiChatSessionProps {
    id: string;
    userId: string;
    title: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export class AiChatSession {
    private readonly _id: string;
    private readonly _userId: string;
    private _title: string;
    private readonly _createdAt: Date;
    private _updatedAt: Date;

    constructor(props: AiChatSessionProps) {
        this._id = props.id;
        this._userId = props.userId;
        this._title = props.title;
        this._createdAt = props.createdAt ?? new Date();
        this._updatedAt = props.updatedAt ?? new Date();
    }

    get id(): string {
        return this._id;
    }

    get userId(): string {
        return this._userId;
    }

    get title(): string {
        return this._title;
    }

    get createdAt(): Date {
        return this._createdAt;
    }

    get updatedAt(): Date {
        return this._updatedAt;
    }

    updateTitle(newTitle: string): void {
        this._title = newTitle;
        this._updatedAt = new Date();
    }
}
