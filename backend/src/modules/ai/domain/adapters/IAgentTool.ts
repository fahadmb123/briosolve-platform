import { z } from "zod";

export interface IAgentTool<TArgs = any, TResult = any> {
    readonly name: string;
    readonly description: string;
    readonly parameters: z.ZodType<TArgs>;
    execute(args: TArgs): Promise<TResult>;
}
