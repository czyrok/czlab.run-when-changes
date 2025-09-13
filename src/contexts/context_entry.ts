import { Context } from "effect";

export class ContextEntry extends Context.Tag("ContextEntry")<
  ContextEntry,
  {
    readonly globs: string[];
    readonly exludedGlobs: string[];
    readonly hashFilePath: string;
    readonly command: string;
    readonly commandArgs: string[];
  }
>() {}
