import { Effect } from "effect";
import { InternalError } from "./src/errors/internal_error";
import { runnableProgram } from "./src/program";

Effect.runPromise(
    Effect.catchAllDefect(runnableProgram, (defect) => {
        const isError = function (error: unknown): error is Error {
            return !!(error as Error)?.message;
        };

        if (isError(defect)) {
            return Effect.fail(
                new InternalError({
                    message: defect.message,
                    originalError: defect,
                }),
            );
        }

        return Effect.fail(new InternalError({}));
    }),
).catch(console.error);
