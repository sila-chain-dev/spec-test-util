import fs from "node:fs";
import path from "node:path";
import { uncompress } from "snappyjs";
import { describe, expect, it, vi } from "vitest";
import { loadYaml } from "@sila-chain/utils";
export { InputType };
var InputType;
(function (InputType) {
    InputType["SSZ"] = "ssz";
    InputType["SSZ_SNAPPY"] = "ssz_snappy";
    InputType["YAML"] = "yaml";
})(InputType || (InputType = {}));
export function toExpandedInputType(inputType) {
    if (inputType.type !== undefined) {
        return inputType;
    }
    return {
        type: inputType,
        treeBacked: false,
    };
}
const defaultOptions = {
    inputTypes: {},
    inputProcessing: {},
    sszTypes: {},
    getExpected: (testCase) => testCase,
    shouldError: () => false,
    shouldSkip: () => false,
    expectFunc: (_testCase, expected, actual) => expect(actual).toEqual(expected),
    timeout: 1000 * 60 * 15,
};
export function describeDirectorySpecTest(name, testCaseDirectoryPath, testFunction, options) {
    options = { ...defaultOptions, ...options };
    if (!isDirectory(testCaseDirectoryPath)) {
        throw new Error(`${testCaseDirectoryPath} is not directory`);
    }
    describe(name, () => {
        if (options.timeout) {
            vi.setConfig({ testTimeout: options.timeout, hookTimeout: options.timeout });
        }
        for (const testSubDirname of fs.readdirSync(testCaseDirectoryPath)) {
            const testSubDirPath = path.join(testCaseDirectoryPath, testSubDirname);
            if (!isDirectory(testSubDirPath)) {
                continue;
            }
            // Use full path here, not just `testSubDirname` to allow usage of `vitest -t`
            const testName = `${name}/${testSubDirname}`;
            it(testName, async (context) => {
                // some tests require to load meta.yaml first in order to know respective ssz types.
                const metaFilePath = path.join(testSubDirPath, "meta.yaml");
                const meta = fs.existsSync(metaFilePath)
                    ? loadYaml(fs.readFileSync(metaFilePath, "utf8"))
                    : undefined;
                let testCase = loadInputFiles(testSubDirPath, options, meta);
                if (options.mapToTestCase)
                    testCase = options.mapToTestCase(testCase);
                if (options.shouldSkip?.(testCase, testName, 0)) {
                    context.skip();
                    return;
                }
                if (options.shouldError?.(testCase)) {
                    try {
                        await testFunction(testCase, name, testSubDirname);
                    }
                    catch (_e) {
                        return;
                    }
                }
                else {
                    const result = await testFunction(testCase, name, testSubDirname);
                    if (!options.getExpected)
                        throw Error("getExpected is not defined");
                    if (!options.expectFunc)
                        throw Error("expectFunc is not defined");
                    const expected = options.getExpected(testCase);
                    options.expectFunc(testCase, expected, result);
                }
            });
        }
    });
}
export function loadYamlFile(path) {
    return loadYaml(fs.readFileSync(path, "utf8"));
}
function loadInputFiles(directory, options, meta) {
    const testCase = {};
    const files = fs
        .readdirSync(directory)
        .map((name) => path.join(directory, name))
        .filter((file) => {
        if (isDirectory(file)) {
            return false;
        }
        if (!options.inputTypes)
            throw Error("inputTypes is not defined");
        const name = path.parse(file).name;
        const inputType = toExpandedInputType(options.inputTypes[name] ?? InputType.SSZ_SNAPPY);
        // set options.inputTypes[name] with expanded input type
        options.inputTypes[name] = inputType;
        const extension = inputType.type;
        return file.endsWith(extension);
    });
    for (const file of files) {
        const inputName = path.basename(file).replace(".ssz_snappy", "").replace(".ssz", "").replace(".yaml", "");
        const inputType = getInputType(file);
        testCase[inputName] = deserializeInputFile(file, inputName, inputType, options, meta);
        switch (inputType) {
            case InputType.SSZ:
                testCase[`${inputName}_raw`] = fs.readFileSync(file);
                break;
            case InputType.SSZ_SNAPPY:
                testCase[`${inputName}_raw`] = uncompress(fs.readFileSync(file));
                break;
        }
        if (!options.inputProcessing)
            throw Error("inputProcessing is not defined");
        if (options.inputProcessing[inputName] !== undefined) {
            testCase[inputName] = options.inputProcessing[inputName](testCase[inputName]);
        }
    }
    return testCase;
}
function getInputType(filename) {
    if (filename.endsWith(InputType.YAML)) {
        return InputType.YAML;
    }
    if (filename.endsWith(InputType.SSZ_SNAPPY)) {
        return InputType.SSZ_SNAPPY;
    }
    if (filename.endsWith(InputType.SSZ)) {
        return InputType.SSZ;
    }
    throw new Error(`Could not get InputType from ${filename}`);
}
function deserializeInputFile(file, inputName, inputType, options, meta) {
    if (inputType === InputType.YAML) {
        return loadYaml(fs.readFileSync(file, "utf8"));
    }
    if (inputType === InputType.SSZ || inputType === InputType.SSZ_SNAPPY) {
        const sszTypes = options.getSszTypes ? options.getSszTypes(meta) : options.sszTypes;
        if (!sszTypes)
            throw Error("sszTypes is not defined");
        let data = fs.readFileSync(file);
        if (inputType === InputType.SSZ_SNAPPY) {
            data = uncompress(data);
        }
        let sszType;
        for (const key of Object.keys(sszTypes)) {
            // most tests configure with exact match
            // fork_choice tests configure with regex
            if ((key.startsWith("^") && inputName.match(key)) || inputName === key) {
                sszType = sszTypes[key];
                break;
            }
        }
        if (!sszType) {
            throw Error("Cannot find ssz type for inputName " + inputName);
        }
        // TODO: Refactor this to be typesafe
        if (sszType.typeName === "BeaconState") {
            if (!sszType.deserializeToViewDU) {
                throw Error("BeaconState type has no deserializeToViewDU method");
            }
            return sszType.deserializeToViewDU(data);
        }
        return sszType.deserialize(data);
    }
}
function isDirectory(path) {
    return fs.lstatSync(path).isDirectory();
}
//# sourceMappingURL=single.js.map