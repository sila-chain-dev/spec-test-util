export type ValidTestCaseData = {
    root: string;
    serialized: Uint8Array;
    jsonValue: unknown;
};
export declare function parseSszValidTestcase(dirpath: string, metaFilename: string): ValidTestCaseData;
/**
 * ssz_generic
 * | basic_vector
 *   | invalid
 *     | vec_bool_0
 *       | serialized.ssz_snappy
 *
 * Docs: https://github.com/sila-chain/consensus-specs/blob/v1.6.1/tests/formats/ssz_generic/README.md
 */
export declare function parseSszGenericInvalidTestcase(dirpath: string): {
    serialized: NonSharedBuffer;
};
export declare function readYamlNumbersAsStrings(yamlStr: string): unknown;
//# sourceMappingURL=sszGeneric.d.ts.map