import spawn from "cross-spawn";
import { Context, Effect, Layer } from "effect";
import { CommandInstructions } from "../contexts/command_instructions";
import { CommandError } from "../errors/command_error";
import { promiseIntoEffect } from "../tools/promise_into_effect";

export class CommandRunner extends Context.Tag("CommandRunner")<
    CommandRunner,
    { readonly run: () => Effect.Effect<void, CommandError, CommandInstructions> }
>() {}

export const CommandRunnerLive = Layer.succeed(CommandRunner, {
    run: () => {
        return Effect.gen(function* () {
            const instructions = yield* CommandInstructions;

            yield* promiseIntoEffect(
                new Promise<void>((resolve, reject) => {
                    const child = spawn(instructions.command, instructions.args, {
                        // TODO: wrap the logs into ours...
                        stdio: "inherit",
                        cwd: instructions.cwd ?? process.cwd(),
                    });

                    child.on("close", (code) => {
                        if (!code || code === 0) {
                            resolve();
                        } else
                            reject(
                                new CommandError({
                                    message: "Unknown command error",
                                    code,
                                }),
                            );
                    });

                    child.on("error", (error) => {
                        reject(
                            new CommandError({
                                message: error.message,
                                code: 1,
                            }),
                        );
                    });
                }),
                {
                    errorConstructor: CommandError,
                    default: {
                        message: "Unknown command error",
                        code: 1,
                    },
                },
            );
        });
    },
});
