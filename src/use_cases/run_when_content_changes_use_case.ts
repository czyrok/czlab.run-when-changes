import { Context, Effect, Layer } from 'effect'
import { CommandInstructions } from '../contexts/command_instructions'
import { ContextEntry } from '../contexts/context_entry'
import type { FileSystemError } from '../errors/file_system_error'
import { CommandRunner, CommandRunnerLive } from '../runners/command_runner'
import { FileService } from '../services/file_service'
import { HashService } from '../services/hash_service'

export class RunWhenContentChangesUseCase extends Context.Tag(
    'RunWhenContentChangesUseCase'
)<
    RunWhenContentChangesUseCase,
    { readonly run: () => Effect.Effect<void, FileSystemError, ContextEntry> }
>() {}

export const RunWhenContentChangesUseCaseLive = Layer.effect(
    RunWhenContentChangesUseCase,
    Effect.provide(
        Effect.gen(function* () {
            const fileService = yield* FileService
            const hashService = yield* HashService
            const commandRunner = yield* CommandRunner

            return {
                run: () => {
                    return Effect.gen(function* () {
                        const context = yield* ContextEntry

                        const filePaths = yield* fileService.getPathsFromGlobs()
                        const currentHash =
                            yield* hashService.computeHashOfFiles(filePaths)

                        const savedHash = yield* Effect.orElse(
                            hashService.getSavedHash(),
                            () => Effect.succeed('')
                        )

                        const doesHashChange = yield* hashService.doesHashChange(
                            savedHash,
                            currentHash
                        )

                        if (doesHashChange) {
                            yield* hashService.upsertHashFile(currentHash)

                            const commandInstructions = Layer.succeed(
                                CommandInstructions,
                                {
                                    command: context.command,
                                    args: context.commandArgs,
                                }
                            )

                            yield* Effect.provide(
                                commandRunner.run(),
                                commandInstructions
                            )
                        }
                    })
                },
            }
        }),
        CommandRunnerLive
    )
)
