import { describe, it, expect } from "vitest";
import path from "node:path";
import { createUpgradeIntegrationHarness } from "../../__tests__/utils/createUpgradeIntegrationHarness.js";

const fixtureDir = path.join(import.meta.dirname, "__tests__", "fixtures", "before");

describe("Upgrade 6.5.6 - integration", () => {
    it("sets @types/node and @types/react devDependencies and pins @webiny/* to 6.5.6", async () => {
        const harness = await createUpgradeIntegrationHarness({
            fixtureDir,
            currentVersion: "6.5.0",
            targetVersion: "6.5.6"
        });

        await harness.run();

        const pkg = harness.readPackageJson();

        expect(pkg.devDependencies?.["@types/node"]).toBe("^24.19.5");
        expect(pkg.devDependencies?.["@types/react"]).toBe("18.3.33");
        expect((pkg as Record<string, unknown>).engines).toEqual({ node: ">=24.0.0" });
        expect(pkg.dependencies?.["@webiny/cli"]).toBe("6.5.6");
        expect(pkg.dependencies?.webiny).toBe("6.5.6");
        expect(pkg.dependencies?.["@webiny/mcp"]).toBe("6.5.6");

        expect(harness.upgradeHistory.list()).toContainEqual(
            expect.objectContaining({ version: "6.5.6" })
        );
    });
});
