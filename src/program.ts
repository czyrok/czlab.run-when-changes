import { ContextEntry } from '#contexts/context_entry'
import { FileRepositoryLive } from '#repositories/file_repository'
import { FileServiceLive } from '#services/file_service'
import { HashServiceLive } from '#services/hash_service'
import {
    RunWhenContentChangesUseCase,
    RunWhenContentChangesUseCaseLive,
} from '#use_cases/run_when_content_changes_use_case'
import { Effect, Layer } from 'effect'

const MainLive = RunWhenContentChangesUseCaseLive.pipe(
    Layer.provide(FileServiceLive),
    Layer.provide(HashServiceLive),
    Layer.provide(FileRepositoryLive)
)

const program = Effect.gen(function* () {
    const useCase = yield* RunWhenContentChangesUseCase

    const context = Layer.succeed(ContextEntry, {
        globs: ['./src/**.ts', './index.ts'],
        exludedGlobs: [],
        hashFilePath: './hashfile',
        command: 'echo',
        commandArgs: ['salut'],
    })

    yield* Effect.provide(useCase.run(), context)
})

export const runnableProgram = Effect.provide(program, MainLive)
