/// Newbie script: redeem 1 ChapterCoin for 1 Feral Data from the charity pool.
///
/// The coin is burned and Feral Data is deposited directly into the newbie's owned
/// inventory on the charity StorageUnit. No admin co-sign required.
///
/// Required env vars:
///   PLAYER_B_PRIVATE_KEY (newbie), CHAPTER_STORAGE_PACKAGE_ID, CHAPTER_STORAGE_CONFIG_ID
///   CHAPTER_COIN_ID          — Sui object ID of the ChapterCoin to redeem
///   CHARITY_STORAGE_ITEM_ID  — game item ID of the charity StorageUnit
///   PLAYER_CHARACTER_ITEM_ID — game item ID of the newbie's character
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
    console.log("============= Redeem Chapter Coin → Feral Data ==============\n");

    try {
        const env = getEnvConfig();
        const newbieKey = requireEnv("PLAYER_B_PRIVATE_KEY");
        const ctx = initializeContext(env.network, newbieKey);
        const { client, keypair, config, address } = ctx;
        await hydrateWorldConfig(ctx);

        const { builderPackageId, extensionConfigId } = resolveChapterStorageIdsFromEnv();

        const chapterCoinId = requireEnv("CHAPTER_COIN_ID");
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

        console.log(`Newbie:          ${address}`);
        console.log(`Coin to burn:    ${chapterCoinId}`);
        console.log(`Charity storage: ${charityStorageId}`);
        console.log(`Character:       ${characterId}`);

        const tx = new Transaction();

        tx.moveCall({
            target: `${builderPackageId}::${MODULE.CHAPTER_STORAGE}::redeem_chapter_coin`,
            arguments: [
                tx.object(extensionConfigId),
                tx.object(charityStorageId),
                tx.object(chapterCoinId),
                tx.object(characterId),
            ],
        });

        const result = await client.signAndExecuteTransaction({
            transaction: tx,
            signer: keypair,
            options: { showEffects: true, showObjectChanges: true, showEvents: true },
        });

        console.log("\nChapter Coin redeemed — Feral Data sent to your owned inventory!");
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
