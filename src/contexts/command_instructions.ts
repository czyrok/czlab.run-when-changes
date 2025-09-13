import { Context } from "effect";

export class CommandInstructions extends Context.Tag("CommandInstructions")<
  CommandInstructions,
  {
    readonly command: string;
    readonly args: string[];
    readonly cwd?: string;
  }
>() {}
