/// Admin script: set Feral Data type ID, Mummified Clone type ID, and clone requirement.
/// Must be run once after publishing the package, before any player interactions.
///
/// Required env vars:
///   ADMIN_PRIVATE_KEY, CHAPTER_STORAGE_PACKAGE_ID, CHAPTER_STORAGE_CONFIG_ID
///   FERAL_DATA_TYPE_ID, MUMMIFIED_CLONE_TYPE_ID
///   CLONE_REQUIREMENT (optional, defaults to 100)
import "dotenv/config";
import { Transaction } from "@mysten/sui/transactions";
import { getEnvConfig, handleError, hydrateWorldConfig, initializeContext, requireEnv } from "../utils/helper";
import { resolveChapterStorageIds } from "./extension-ids";
import { MODULE } from "./modules";

async function main() {
    console.log("============= Configure Chapter Storage Rules ==============\n");

    try {
        const env = getEnvConfig();
        const ctx = initializeContext(env.network, env.adminExportedKey);
        const { client, keypair, address } = ctx;
        await hydrateWorldConfig(ctx);

        const { builderPackageId, adminCapId, extensionConfigId } =
            await resolveChapterStorageIds(client, address);

        const feralDataTypeId = BigInt(requireEnv("FERAL_DATA_TYPE_ID"));
        const mummifiedCloneTypeId = BigInt(requireEnv("MUMMIFIED_CLONE_TYPE_ID"));
        const cloneRequirement = parseInt(process.env.CLONE_REQUIREMENT ?? "100", 10);

        console.log(`Feral Data type ID:     ${feralDataTypeId}`);
        console.log(`Mummified Clone type ID: ${mummifiedCloneTypeId}`);
        console.log(`Clone requirement:       ${cloneRequirement}`);

        const tx = new Transaction();

        tx.moveCall({
            target: `${builderPackageId}::${MODULE.CHAPTER_STORAGE}::configure_storage_rules`,
            arguments: [
                tx.object(extensionConfigId),
                tx.object(adminCapId),
                tx.pure.u64(feralDataTypeId),
                tx.pure.u64(mummifiedCloneTypeId),
                tx.pure.u32(cloneRequirement),
            ],
        });

        const result = await client.signAndExecuteTransaction({
            transaction: tx,
            signer: keypair,
            options: { showEffects: true, showObjectChanges: true },
        });

        console.log("\nStorage rules configured!");
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
