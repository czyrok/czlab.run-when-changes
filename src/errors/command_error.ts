import { Data } from "effect";

export class CommandError extends Data.TaggedError("FileSystemError")<{
  readonly message: string;
  readonly code: number;
  readonly originalError?: Error;
}> {}
