import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import { rimraf } from "rimraf";
import { fetch, retry } from "@sila-chain/utils";
export const defaultSpecTestsRepoUrl = "https://github.com/sila-chain/consensus-specs";
const logEmpty = () => { };
/**
 * Download spec tests
 */
export async function downloadTests(opts, log = logEmpty) {
    await downloadGenericSpecTests(opts, log);
}
/**
 * Generic Github release downloader.
 * Used by spec tests and SlashingProtectionInterchangeTest
 */
export async function downloadGenericSpecTests({ specVersion, specTestsRepoUrl, outputDir, testsToDownload, testUrls, fetchInit, }, log = logEmpty) {
    log(`outputDir = ${outputDir}`);
    // Use version.txt as a flag to prevent re-downloading the tests
    const versionFile = path.join(outputDir, "version.txt");
    const existingVersion = fs.existsSync(versionFile) && fs.readFileSync(versionFile, "utf8").trim();
    if (existingVersion === specVersion) {
        return log(`version ${specVersion} already downloaded`);
    }
    log(`Downloading new version ${specVersion}`);
    if (fs.existsSync(outputDir)) {
        log(`Cleaning existing version ${existingVersion} at ${outputDir}`);
        rimraf.sync(outputDir);
    }
    fs.mkdirSync(outputDir, { recursive: true });
    await Promise.all(testsToDownload.map(async (test) => {
        const defaultUrl = `${specTestsRepoUrl ?? defaultSpecTestsRepoUrl}/releases/download/${specVersion}/${test}.tar.gz`;
        const tarball = path.join(outputDir, `${test}.tar.gz`);
        await retry(async () => {
            const url = testUrls?.[test] ?? defaultUrl;
            const res = await fetch(url, { signal: AbortSignal.timeout(30 * 60 * 1000), ...fetchInit });
            if (!res.ok) {
                throw new Error(`Failed to download file from ${url}: ${res.status} ${res.statusText}`);
            }
            if (!res.body) {
                throw new Error("Response body is null");
            }
            const totalSize = res.headers.get("content-length");
            log(`Downloading ${url} - ${totalSize} bytes`);
            // stream download to local .tar.gz file
            await pipeline(res.body, fs.createWriteStream(tarball));
            log(`Downloaded ${url} - ${fs.statSync(tarball).size} bytes`);
            // extract tar into output directory
            await promisify(execFile)("tar", ["-xzf", tarball, "-C", outputDir, "--exclude=._*", "--exclude=*/._*"], {
                maxBuffer: 1000 * 1024 * 1024, // 1 GB
            });
            log(`Extracted ${tarball} to ${outputDir}`);
            fs.unlinkSync(tarball);
        }, {
            retries: 3,
            onRetry: (e, attempt) => {
                log(`Download attempt ${attempt} for ${test} failed: ${e.message}`);
            },
        });
        // download tar
    }));
    fs.writeFileSync(versionFile, specVersion);
}
//# sourceMappingURL=downloadTests.js.map