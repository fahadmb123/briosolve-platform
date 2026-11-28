export interface ToolExecutionContext {
    userId: string;
    role?: string;
    serviceRequestId?: string;
}

export interface IAgentTool<TArgs = any, TResult = any> {
    readonly name: string;
    readonly description: string;
    readonly parameters: Record<string, unknown>;
    execute(args: TArgs, context: ToolExecutionContext): Promise<TResult>;
}
