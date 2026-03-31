/// Player script: pledge allegiance to a Space Marine chapter (one-time, irrevocable).
/// Call this once before depositing any items. Your address is permanently mapped to the chapter.
///
/// Required env vars:
///   PLAYER_A_PRIVATE_KEY (or ADMIN_PRIVATE_KEY),
///   CHAPTER_STORAGE_PACKAGE_ID, CHAPTER_STORAGE_CONFIG_ID
///
/// Set CHAPTER_ID to the desired chapter (0–8):
///   0: Ultramarines  | 1: Blood Angels  | 2: Dark Angels
///   3: Space Wolves  | 4: Iron Hands    | 5: Salamanders
///   6: Raven Guard   | 7: White Scars   | 8: Imperial Fists
import "dotenv/config";
import { Transaction } from "@mysten/sui/transactions";
import {
    getEnvConfig,
    handleError,
    hydrateWorldConfig,
    initializeContext,
    requireEnv,
} from "../utils/helper";
import { resolveChapterStorageIdsFromEnv } from "./extension-ids";
import { MODULE } from "./modules";
import { chapterName } from "./chapters";

async function main() {
    console.log("============= Register Chapter Allegiance ==============\n");

    try {
        const env = getEnvConfig();
        const playerKey = process.env.PLAYER_A_PRIVATE_KEY ?? env.adminExportedKey;
        const ctx = initializeContext(env.network, playerKey);
        const { client, keypair } = ctx;
        await hydrateWorldConfig(ctx);

        const { builderPackageId, extensionConfigId } = resolveChapterStorageIdsFromEnv();
        const chapterId = parseInt(requireEnv("CHAPTER_ID"), 10);

        if (chapterId < 0 || chapterId > 8) {
            throw new Error("CHAPTER_ID must be between 0 and 8");
        }

        console.log(`Registering as: ${chapterName(chapterId)} (ID: ${chapterId})`);
        console.log(`Player address: ${ctx.address}`);

        const tx = new Transaction();

        tx.moveCall({
            target: `${builderPackageId}::${MODULE.CHAPTER_REGISTRY}::register_chapter`,
            arguments: [tx.object(extensionConfigId), tx.pure.u8(chapterId)],
        });

        const result = await client.signAndExecuteTransaction({
            transaction: tx,
            signer: keypair,
            options: { showEffects: true, showObjectChanges: true },
        });

        if (result.$kind === "FailedTransaction") {
            throw new Error(
                result.FailedTransaction.status.error?.message ?? "Chapter registration failed",
            );
        }

        console.log(`\nFor the Emperor and the ${chapterName(chapterId)}!`);
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
