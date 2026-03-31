/// Newbie script: redeem 2 GeneSeeds for 1 Feral Data from the charity pool.
/// Admin co-signs this transaction (sponsored) to authorize the Feral Data withdrawal.
/// Both Gene Seeds are burned and Feral Data is sent to the newbie's address.
///
/// Required env vars:
///   PLAYER_B_PRIVATE_KEY (newbie), ADMIN_PRIVATE_KEY (co-signer)
///   CHAPTER_STORAGE_PACKAGE_ID, CHAPTER_STORAGE_CONFIG_ID
///   GENE_SEED_1_ID, GENE_SEED_2_ID  — object IDs of the two GeneSeeds to burn
///   CHARITY_STORAGE_ITEM_ID         — game item ID of the admin's charity storage
///   ADMIN_CHARACTER_ITEM_ID         — game item ID of the admin's character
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
import { executeSponsoredTransaction } from "../utils/transaction";

async function main() {
    console.log("============= Redeem 2 Gene Seeds → Feral Data ==============\n");

    try {
        const env = getEnvConfig();

        // Admin context (co-signer, provides charity storage access)
        const adminCtx = initializeContext(env.network, env.adminExportedKey);
        await hydrateWorldConfig(adminCtx);
        const adminKeypair = adminCtx.keypair;
        const adminAddress = adminKeypair.getPublicKey().toSuiAddress();

        // Newbie context (sender, holds the gene seeds)
        const newbieKey = requireEnv("PLAYER_B_PRIVATE_KEY");
        const newbieCtx = initializeContext(env.network, newbieKey);
        newbieCtx.config = adminCtx.config;
        const { client, keypair: newbieKeypair, config, address: newbieAddress } = newbieCtx;

        const { builderPackageId, extensionConfigId } = resolveChapterStorageIdsFromEnv();

        const geneSeed1Id = requireEnv("GENE_SEED_1_ID");
        const geneSeed2Id = requireEnv("GENE_SEED_2_ID");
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

        const adminOwnerCapId = await getCharacterOwnerCap(
            adminCharacterId,
            client,
            config,
            adminAddress
        );
        if (!adminOwnerCapId) {
            throw new Error(`Admin character OwnerCap not found for ${adminCharacterId}`);
        }

        console.log(`Newbie:           ${newbieAddress}`);
        console.log(`Gene Seed 1:      ${geneSeed1Id}`);
        console.log(`Gene Seed 2:      ${geneSeed2Id}`);
        console.log(`Charity storage:  ${charityStorageId}`);

        const tx = new Transaction();
        tx.setSender(newbieAddress);
        tx.setGasOwner(adminAddress);

        // Admin borrows their Character OwnerCap to authorize withdrawal
        const [adminOwnerCap, adminReturnReceipt] = tx.moveCall({
            target: `${config.packageId}::${MODULES.CHARACTER}::borrow_owner_cap`,
            typeArguments: [`${config.packageId}::${MODULES.CHARACTER}::Character`],
            arguments: [tx.object(adminCharacterId), tx.object(adminOwnerCapId)],
        });

        tx.moveCall({
            target: `${builderPackageId}::${MODULE.CHAPTER_STORAGE}::redeem_gene_seed`,
            typeArguments: [`${config.packageId}::${MODULES.CHARACTER}::Character`],
            arguments: [
                tx.object(extensionConfigId),
                tx.object(charityStorageId),
                tx.object(geneSeed1Id),
                tx.object(geneSeed2Id),
                tx.object(adminCharacterId),
                adminOwnerCap,
            ],
        });

        tx.moveCall({
            target: `${config.packageId}::${MODULES.CHARACTER}::return_owner_cap`,
            typeArguments: [`${config.packageId}::${MODULES.CHARACTER}::Character`],
            arguments: [tx.object(adminCharacterId), adminOwnerCap, adminReturnReceipt],
        });

        const result = await executeSponsoredTransaction(
            tx,
            client,
            newbieKeypair,
            adminKeypair,
            newbieAddress,
            adminAddress,
            { showEffects: true, showObjectChanges: true, showEvents: true }
        );

        console.log("\nGene Seeds burned — Feral Data sent to newbie!");
        console.log("Transaction digest:", result.digest);
    } catch (error) {
        handleError(error);
    }
}

main();
