/// Player script: deposit Mummified Clones to mint 1 GeneSeed.
/// Requires CLONE_REQUIREMENT clones (default 100) in your storage.
/// The clones are deposited into the charity storage. A GeneSeed for your chapter is sent to you.
/// Prerequisite: must have run register-chapter first.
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
    console.log("============= Deposit Mummified Clones → Mint Gene Seed ==============\n");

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
            target: `${builderPackageId}::${MODULE.CHAPTER_STORAGE}::deposit_mummified_clones`,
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

        console.log("Mummified Clones deposited — Gene Seed minted and sent to your address!");
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
