import { Context, Effect, Layer } from "effect";
import { ContextEntry } from "../contexts/context_entry";
import type { FileSystemError } from "../errors/file_system_error";
import { FileRepository } from "../repositories/file_repository";

export class FileService extends Context.Tag("FileService")<
    FileService,
    {
        readonly getPathsFromGlobs: () => Effect.Effect<
            string[],
            FileSystemError,
            ContextEntry
        >;
    }
>() {}

export const FileServiceLive = Layer.effect(
    FileService,
    Effect.gen(function* () {
        const fileRepository = yield* FileRepository;

        return {
            getPathsFromGlobs: () => {
                return Effect.gen(function* () {
                    const context = yield* ContextEntry;

                    return yield* fileRepository.getPathsFromGlobs(
                        context.globs,
                        context.exludedGlobs,
                    );
                });
            },
        };
    }),
);
