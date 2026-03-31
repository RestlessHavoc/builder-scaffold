/// Player script: deposit Mummified Clones to mint 1 GeneSeed.
///
/// IMPORTANT: Before running this script, physically deposit CLONE_REQUIREMENT Mummified
/// Clones (default 100) into the charity StorageUnit in-game (be within 5km and use the
/// game UI). This script then calls the extension to move the clones into the pool and
/// mint your GeneSeed.
///
/// Prerequisite: must have run register-chapter first.
///
/// Required env vars:
///   PLAYER_A_PRIVATE_KEY, CHAPTER_STORAGE_PACKAGE_ID, CHAPTER_STORAGE_CONFIG_ID
///   CHARITY_STORAGE_ITEM_ID, PLAYER_CHARACTER_ITEM_ID
import "dotenv/config";
import { Transaction } from "@mysten/sui/transactions";
import { deriveObjectId } from "../utils/derive-object-id";
import {
    getEnvConfig,
    handleError,
    hydrateWorldConfig,
    initializeContext,
    requireEnv,
} from "../utils/helper";
import { resolveChapterStorageIdsFromEnv } from "./extension-ids";
import { MODULE } from "./modules";

async function main() {
    console.log("============= Deposit Mummified Clones → Mint Gene Seed ==============\n");
    console.log("NOTE: Ensure you have physically deposited 100 Mummified Clones into the");
    console.log("      charity StorageUnit in-game before running this script.\n");

    try {
        const env = getEnvConfig();
        const playerKey = requireEnv("PLAYER_A_PRIVATE_KEY");
        const ctx = initializeContext(env.network, playerKey);
        const { client, keypair, config } = ctx;
        await hydrateWorldConfig(ctx);

        const { builderPackageId, extensionConfigId } = resolveChapterStorageIdsFromEnv();

        const charityStorageItemId = BigInt(requireEnv("CHARITY_STORAGE_ITEM_ID"));
        const playerCharacterItemId = BigInt(requireEnv("PLAYER_CHARACTER_ITEM_ID"));

        const charityStorageId = deriveObjectId(
            config.objectRegistry,
            charityStorageItemId,
            config.packageId
        );
        const characterId = deriveObjectId(
            config.objectRegistry,
            playerCharacterItemId,
            config.packageId
        );

        console.log(`Charity storage: ${charityStorageId}`);
        console.log(`Character:       ${characterId}`);

        const tx = new Transaction();

        tx.moveCall({
            target: `${builderPackageId}::${MODULE.CHAPTER_STORAGE}::deposit_mummified_clones`,
            arguments: [
                tx.object(extensionConfigId),
                tx.object(charityStorageId),
                tx.object(characterId),
            ],
        });

        const result = await client.signAndExecuteTransaction({
            transaction: tx,
            signer: keypair,
            options: { showEffects: true, showObjectChanges: true, showEvents: true },
        });

        console.log("\nMummified Clones deposited — Gene Seed minted and sent to your address!");
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
