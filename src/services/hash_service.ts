import { Context, Effect, Layer } from "effect";
import type { FileSystemError } from "../errors/file_system_error";
import { ContextEntry } from "../contexts/context_entry";
import { FileRepository } from "../repositories/file_repository";
import crypto from "crypto";
import path from "path";

export class HashService extends Context.Tag("HashService")<
  HashService,
  {
    readonly doesHashChange: (
      oldHash: string,
      newHash: string,
    ) => Effect.Effect<boolean>;
    readonly computeHashOfFiles: (
      filePaths: string[],
    ) => Effect.Effect<string, FileSystemError>;
    readonly getSavedHash: () => Effect.Effect<
      string,
      FileSystemError,
      ContextEntry
    >;
    readonly upsertHashFile: (
      newHash: string,
    ) => Effect.Effect<void, FileSystemError, ContextEntry>;
  }
>() {}

export const HashServiceLive = Layer.effect(
  HashService,
  Effect.gen(function* () {
    const fileRepository = yield* FileRepository;

    return {
      doesHashChange: (oldHash, newHash) => {
        return Effect.succeed(oldHash !== newHash);
      },
      computeHashOfFiles: (filePaths) =>
        Effect.gen(function* () {
          const hash = crypto.createHash("sha256");

          for (const filePath of filePaths) {
            yield* fileRepository.handleReadStreamFile(filePath, (chunk) => {
              hash.update(chunk);
            });
          }

          return hash.digest("hex");
        }),
      getSavedHash: () => {
        return Effect.gen(function* () {
          const context = yield* ContextEntry;

          return yield* fileRepository.getFileContent(context.hashFilePath);
        });
      },
      upsertHashFile: (newHash) => {
        return Effect.gen(function* () {
          const context = yield* ContextEntry;

          const fullHashFilePath = path.resolve(
            process.cwd(),
            context.hashFilePath,
          );

          return yield* fileRepository.writeFile(
            fullHashFilePath,
            newHash,
            true,
          );
        });
      },
    };
  }),
);
