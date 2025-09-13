import { Context, Effect, Layer } from "effect";
import fs from "fs";
import { glob } from "glob";
import path from "path";
import { FileSystemError } from "../errors/file_system_error";
import { promiseIntoEffect } from "../tools/promise_into_effect";

export class FileRepository extends Context.Tag("FileRepository")<
    FileRepository,
    {
        readonly getPathsFromGlobs: (
            globs: string[],
            excludedGlobs: string[],
        ) => Effect.Effect<string[], FileSystemError>;
        readonly getFileContent: (
            filePath: string,
        ) => Effect.Effect<string, FileSystemError>;
        readonly handleReadStreamFile: (
            filePath: string,
            handleChunk: (chunk: string | Buffer) => void,
        ) => Effect.Effect<void, FileSystemError>;
        readonly writeFile: (
            filePath: string,
            content: string,
            createsSubFolders: boolean,
        ) => Effect.Effect<void, FileSystemError>;
    }
>() {}

export const FileRepositoryLive = Layer.succeed(FileRepository, {
    getPathsFromGlobs: (globs, excludedGlobs) => {
        return promiseIntoEffect(
            glob(globs, {
                ignore: excludedGlobs,
                cwd: process.cwd(),
            }),
            {
                errorConstructor: FileSystemError,
                default: {
                    message: "Unable to find globs",
                },
            },
        );
    },
    getFileContent: (filePath) => {
        return promiseIntoEffect(fs.promises.readFile(filePath, "utf-8"), {
            errorConstructor: FileSystemError,
            default: {
                message: `Unable to retrieve the content of the file '${filePath}'`,
            },
        });
    },
    handleReadStreamFile: (filePath, handleChunk) => {
        return promiseIntoEffect(
            new Promise<void>((resolve, reject) => {
                const stream = fs.createReadStream(filePath);

                stream.on("error", reject);
                stream.on("data", handleChunk);
                stream.on("end", () => resolve());
            }),
            {
                errorConstructor: FileSystemError,
                default: {
                    message: `Unable to retrieve the content of the file '${filePath}'`,
                },
            },
        );
    },
    writeFile: (filePath, content, createsSubFolders) => {
        return Effect.gen(function* () {
            if (createsSubFolders) {
                // TODO: node 22 uniquement
                const folderTree = filePath.split(path.posix.sep).toSpliced(-1, 1);
                const folderTreePath = folderTree.join(path.posix.sep);

                yield* promiseIntoEffect(
                    fs.promises.mkdir(folderTreePath, { recursive: true }),
                    {
                        errorConstructor: FileSystemError,
                        default: {
                            message: "Unable to create folder tree",
                        },
                    },
                );
            }

            yield* promiseIntoEffect(fs.promises.writeFile(filePath, content, "utf-8"), {
                errorConstructor: FileSystemError,
                default: {
                    message: "Unable to write file",
                },
            });
        });
    },
});
