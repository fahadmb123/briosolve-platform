export interface IAgentTool<TArgs = any, TResult = any> {
    readonly name: string;
    readonly description: string;
    readonly parameters: Record<string, unknown>;
    execute(args: TArgs): Promise<TResult>;
}
