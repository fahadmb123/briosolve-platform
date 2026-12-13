export interface ToolExecutionContext {
    userId: string;
    role?: string;
    serviceRequestId?: string;
}

export interface IAgentTool<TArgs = unknown, TResult = unknown> {
    readonly name: string;
    readonly description: string;
    readonly parameters: Record<string, unknown>;
    readonly supportedRoles?: readonly ("CUSTOMER" | "PROVIDER")[];
    execute(args: TArgs, context: ToolExecutionContext): Promise<TResult>;
}
