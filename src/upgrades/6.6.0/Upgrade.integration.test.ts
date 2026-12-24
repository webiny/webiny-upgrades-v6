import { describe, it, expect } from "vitest";
import path from "node:path";
import { createUpgradeIntegrationHarness } from "../../__tests__/utils/createUpgradeIntegrationHarness.js";

const fixturesDir = path.join(import.meta.dirname, "__tests__", "fixtures");
const fixtureDir = path.join(fixturesDir, "before");

// Not `<Infra.Core.DynamoDb.Pitr />`.
const DYNAMO_DB_LINE = /<Infra\.Core\.DynamoDb \/>/g;

describe("Upgrade 6.6.0 - integration", () => {
    it("moves the project to @webiny/cli-aws, opts it out of PITR and bucket versioning, and pins @webiny/* to 6.6.0", async () => {
        const harness = await createUpgradeIntegrationHarness({
            fixtureDir,
            currentVersion: "6.5.0",
            targetVersion: "6.6.0"
        });

        await harness.run();

        const pkg = harness.readPackageJson();
        expect(pkg.dependencies?.["@webiny/cli"]).toBeUndefined();
        expect(pkg.dependencies?.["@webiny/cli-aws"]).toBe("6.6.0");
        expect(pkg.dependencies?.["@webiny/project-aws"]).toBe("6.6.0");
        expect(pkg.dependencies?.["@webiny/db-dynamodb"]).toBe("6.6.0");
        expect(pkg.dependencies?.webiny).toBe("6.6.0");

        const webinyConfig = harness.readFile("webiny.config.tsx");
        expect(webinyConfig).toContain("<Infra.Core.DynamoDb.Pitr enabled={false} />");
        expect(webinyConfig).toContain("<Infra.Core.S3Bucket.Versioning enabled={false} />");
        expect(webinyConfig).toContain('<Infra.Aws.DefaultRegion name={"eu-central-1"} />');
        expect(webinyConfig).toContain("<Api.Mailer.Smtp />");
        expect(webinyConfig).toContain('import { Api } from "webiny/extensions";');

        expect(harness.upgradeHistory.list()).toContainEqual(
            expect.objectContaining({ version: "6.6.0" })
        );
    });

    it("does not add the components twice when run again", async () => {
        const harness = await createUpgradeIntegrationHarness({
            fixtureDir,
            currentVersion: "6.5.0",
            targetVersion: "6.6.0"
        });

        await harness.run();
        await harness.run();

        const pkg = harness.readPackageJson();
        expect(pkg.dependencies?.["@webiny/cli"]).toBeUndefined();
        expect(pkg.dependencies?.["@webiny/cli-aws"]).toBe("6.6.0");

        const webinyConfig = harness.readFile("webiny.config.tsx");
        expect(webinyConfig.match(DYNAMO_DB_LINE)).toHaveLength(1);
        expect(webinyConfig.match(/<Infra\.Core\.DynamoDb\.Pitr /g)).toHaveLength(1);
        expect(webinyConfig.match(/<Infra\.Core\.S3Bucket\.Versioning /g)).toHaveLength(1);
        expect(webinyConfig.match(/<Api\.Mailer\.Smtp /g)).toHaveLength(1);
    });

    it.each(["before", "with-open-search"])(
        "declares DynamoDB once, with a comment, in the %s project",
        async fixture => {
            const harness = await createUpgradeIntegrationHarness({
                fixtureDir: path.join(fixturesDir, fixture),
                currentVersion: "6.5.0",
                targetVersion: "6.6.0"
            });

            await harness.run();

            const webinyConfig = harness.readFile("webiny.config.tsx");
            expect(webinyConfig.match(DYNAMO_DB_LINE)).toHaveLength(1);
            expect(webinyConfig).toMatch(
                /\{\/\* The project's main storage\..* \*\/\}\n\s*<Infra\.Core\.DynamoDb \/>/
            );
        }
    );

    it("renames the OpenSearch lines of a project and keeps their props and place", async () => {
        const harness = await createUpgradeIntegrationHarness({
            fixtureDir: path.join(fixturesDir, "with-open-search"),
            currentVersion: "6.5.0",
            targetVersion: "6.6.0"
        });

        await harness.run();

        const webinyConfig = harness.readFile("webiny.config.tsx");
        expect(webinyConfig).not.toContain("Infra.OpenSearch");
        expect(webinyConfig).toContain(`<Infra.Aws.DefaultRegion name={"eu-central-1"} />
      <Infra.Core.OpenSearch enabled={true} />
`);
        expect(webinyConfig).toContain(`<Infra.Env.Is env={"dev"}>
        <Infra.Core.OpenSearch enabled={false} />
      </Infra.Env.Is>`);
    });

    it("keeps a project's own <Infra.Core.DynamoDb /> as it is", async () => {
        const harness = await createUpgradeIntegrationHarness({
            fixtureDir: path.join(fixturesDir, "with-dynamo-db"),
            currentVersion: "6.5.0",
            targetVersion: "6.6.0"
        });

        await harness.run();

        const webinyConfig = harness.readFile("webiny.config.tsx");
        expect(webinyConfig.match(DYNAMO_DB_LINE)).toHaveLength(1);
        expect(webinyConfig).not.toContain("main storage");
    });

    it("keeps a project's own <Api.Mailer.Smtp> and its Api import as they are", async () => {
        const harness = await createUpgradeIntegrationHarness({
            fixtureDir: path.join(fixturesDir, "with-smtp"),
            currentVersion: "6.5.0",
            targetVersion: "6.6.0"
        });

        await harness.run();

        const webinyConfig = harness.readFile("webiny.config.tsx");
        expect(webinyConfig.match(/<Api\.Mailer\.Smtp/g)).toHaveLength(1);
        expect(webinyConfig).toContain('host={"smtp.example.com"}');
        expect(
            webinyConfig.match(/import \{[^}]*\bApi\b[^}]*\} from "webiny\/extensions"/g)
        ).toHaveLength(1);
    });
});
