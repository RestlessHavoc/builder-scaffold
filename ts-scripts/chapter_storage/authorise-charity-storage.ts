/// Admin script: authorize the charity StorageUnit for the XAuth extension.
/// Run this once on the charity storage before accepting any deposits.
///
/// Required env vars:
///   ADMIN_PRIVATE_KEY, CHAPTER_STORAGE_PACKAGE_ID
///   CHARITY_STORAGE_ITEM_ID, ADMIN_CHARACTER_ITEM_ID (game item IDs)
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
import { requireBuilderPackageId } from "./extension-ids";
import { getOwnerCap as getStorageUnitOwnerCap } from "../helpers/storage-unit-extension";
import { MODULE } from "./modules";

async function main() {
    console.log("============= Authorise Charity Storage Unit ==============\n");

    try {
        const env = getEnvConfig();
        const ctx = initializeContext(env.network, env.adminExportedKey);
        const { client, keypair, config, address } = ctx;
        await hydrateWorldConfig(ctx);

        const builderPackageId = requireBuilderPackageId();
        const charityStorageItemId = BigInt(requireEnv("CHARITY_STORAGE_ITEM_ID"));
        const adminCharacterItemId = BigInt(requireEnv("ADMIN_CHARACTER_ITEM_ID"));

        const charityStorageId = deriveObjectId(
            config.objectRegistry,
            charityStorageItemId,
            config.packageId
        );
        const adminCharacterId = deriveObjectId(
            config.objectRegistry,
            adminCharacterItemId,
            config.packageId
        );

        const storageOwnerCapId = await getStorageUnitOwnerCap(
            charityStorageId,
            client,
            config,
            address
        );
        if (!storageOwnerCapId) {
            throw new Error(`StorageUnit OwnerCap not found for ${charityStorageId}`);
        }

        const authType = `${builderPackageId}::${MODULE.CONFIG}::XAuth`;
        console.log(`Charity storage:  ${charityStorageId}`);
        console.log(`Auth type:        ${authType}`);

        const tx = new Transaction();

        const [storageOwnerCap, returnReceipt] = tx.moveCall({
            target: `${config.packageId}::${MODULES.CHARACTER}::borrow_owner_cap`,
            typeArguments: [`${config.packageId}::${MODULES.STORAGE_UNIT}::StorageUnit`],
            arguments: [tx.object(adminCharacterId), tx.object(storageOwnerCapId)],
        });

        tx.moveCall({
            target: `${config.packageId}::${MODULES.STORAGE_UNIT}::authorize_extension`,
            typeArguments: [authType],
            arguments: [tx.object(charityStorageId), storageOwnerCap],
        });

        tx.moveCall({
            target: `${config.packageId}::${MODULES.CHARACTER}::return_owner_cap`,
            typeArguments: [`${config.packageId}::${MODULES.STORAGE_UNIT}::StorageUnit`],
            arguments: [tx.object(adminCharacterId), storageOwnerCap, returnReceipt],
        });

        const result = await client.signAndExecuteTransaction({
            transaction: tx,
            signer: keypair,
            options: { showEffects: true, showObjectChanges: true, showEvents: true },
        });

        console.log("\nCharity storage authorized for XAuth!");
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
