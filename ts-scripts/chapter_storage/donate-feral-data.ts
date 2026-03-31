/// Player script: donate 1 Feral Data to the charity pool (no token issued).
/// This tops up the pool so newbies can redeem more Feral Data.
/// Any player can donate — no chapter registration required.
///
/// Required env vars:
///   PLAYER_A_PRIVATE_KEY, CHAPTER_STORAGE_PACKAGE_ID, CHAPTER_STORAGE_CONFIG_ID
///   CHARITY_STORAGE_ITEM_ID, PLAYER_STORAGE_ITEM_ID, PLAYER_CHARACTER_ITEM_ID
import "dotenv/config";
import { Transaction } from "@mysten/sui/transactions";
import { MODULES } from "../utils/config";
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
import { getCharacterOwnerCap } from "../helpers/character";

async function main() {
    console.log("============= Donate Feral Data to Charity Pool ==============\n");

    try {
        const env = getEnvConfig();
        const playerKey = requireEnv("PLAYER_A_PRIVATE_KEY");
        const ctx = initializeContext(env.network, playerKey);
        const { client, keypair, config, address } = ctx;
        await hydrateWorldConfig(ctx);

        const { builderPackageId, extensionConfigId } = resolveChapterStorageIdsFromEnv();

        const charityStorageItemId = BigInt(requireEnv("CHARITY_STORAGE_ITEM_ID"));
        const playerStorageItemId = BigInt(requireEnv("PLAYER_STORAGE_ITEM_ID"));
        const playerCharacterItemId = BigInt(requireEnv("PLAYER_CHARACTER_ITEM_ID"));

        const charityStorageId = deriveObjectId(
            config.objectRegistry,
            charityStorageItemId,
            config.packageId
        );
        const playerStorageId = deriveObjectId(
            config.objectRegistry,
            playerStorageItemId,
            config.packageId
        );
        const characterId = deriveObjectId(
            config.objectRegistry,
            playerCharacterItemId,
            config.packageId
        );

        const ownerCapId = await getCharacterOwnerCap(characterId, client, config, address);
        if (!ownerCapId) {
            throw new Error(`Character OwnerCap not found for ${characterId}`);
        }

        const tx = new Transaction();

        const [ownerCap, returnReceipt] = tx.moveCall({
            target: `${config.packageId}::${MODULES.CHARACTER}::borrow_owner_cap`,
            typeArguments: [`${config.packageId}::${MODULES.CHARACTER}::Character`],
            arguments: [tx.object(characterId), tx.object(ownerCapId)],
        });

        tx.moveCall({
            target: `${builderPackageId}::${MODULE.CHAPTER_STORAGE}::donate_feral_data`,
            typeArguments: [`${config.packageId}::${MODULES.CHARACTER}::Character`],
            arguments: [
                tx.object(extensionConfigId),
                tx.object(playerStorageId),
                tx.object(charityStorageId),
                tx.object(characterId),
                ownerCap,
            ],
        });

        tx.moveCall({
            target: `${config.packageId}::${MODULES.CHARACTER}::return_owner_cap`,
            typeArguments: [`${config.packageId}::${MODULES.CHARACTER}::Character`],
            arguments: [tx.object(characterId), ownerCap, returnReceipt],
        });

        const result = await client.signAndExecuteTransaction({
            transaction: tx,
            signer: keypair,
            options: { showEffects: true, showObjectChanges: true, showEvents: true },
        });

        console.log("Feral Data donated to the charity pool. For the newbies!");
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
