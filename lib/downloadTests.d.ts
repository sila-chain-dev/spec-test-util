export declare const defaultSpecTestsRepoUrl = "https://github.com/sila-chain/consensus-specs";
export type DownloadTestsOptions = {
    specVersion: string;
    outputDir: string;
    /** Root Github URL `https://github.com/sila-chain/consensus-specs` */
    specTestsRepoUrl: string;
    /** Release files names to download without prefix `["general", "mainnet", "minimal"]` */
    testsToDownload: string[];
};
export interface DownloadGenericTestsOptions<TestNames extends string> {
    specVersion: string;
    outputDir: string;
    specTestsRepoUrl: string;
    testsToDownload: TestNames[];
    testUrls?: Record<string, string>;
    fetchInit?: RequestInit;
}
/**
 * Download spec tests
 */
export declare function downloadTests(opts: DownloadTestsOptions, log?: (msg: string) => void): Promise<void>;
/**
 * Generic Github release downloader.
 * Used by spec tests and SlashingProtectionInterchangeTest
 */
export declare function downloadGenericSpecTests<TestNames extends string>({ specVersion, specTestsRepoUrl, outputDir, testsToDownload, testUrls, fetchInit }: DownloadGenericTestsOptions<TestNames>, log?: (msg: string) => void): Promise<void>;
//# sourceMappingURL=downloadTests.d.ts.map