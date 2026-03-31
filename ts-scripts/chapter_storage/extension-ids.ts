import { SuiJsonRpcClient } from "@mysten/sui/jsonRpc";
import { requireEnv } from "../utils/helper";
import { MODULE } from "./modules";

export type ChapterStorageExtensionIds = {
    builderPackageId: string;
    adminCapId: string;
    extensionConfigId: string;
};

export function requireBuilderPackageId(): string {
    return requireEnv("CHAPTER_STORAGE_PACKAGE_ID");
}

/**
 * Resolve IDs from env only (no AdminCap lookup).
 * Use for player-facing entry points like register, deposit, redeem.
 */
export function resolveChapterStorageIdsFromEnv(): {
    builderPackageId: string;
    extensionConfigId: string;
} {
    return {
        builderPackageId: requireBuilderPackageId(),
        extensionConfigId: requireEnv("CHAPTER_STORAGE_CONFIG_ID"),
    };
}

/**
 * Resolve IDs including AdminCap for the given owner address.
 * Use for admin-only operations like configure-rules and authorise.
 */
export async function resolveChapterStorageIds(
    client: SuiJsonRpcClient,
    ownerAddress: string
): Promise<ChapterStorageExtensionIds> {
    const { builderPackageId, extensionConfigId } = resolveChapterStorageIdsFromEnv();
    const adminCapType = `${builderPackageId}::${MODULE.CONFIG}::AdminCap`;
    const result = await client.getOwnedObjects({
        owner: ownerAddress,
        filter: { StructType: adminCapType },
        limit: 1,
    });

    const adminCapId = result.data[0]?.data?.objectId;
    if (!adminCapId) {
        throw new Error(
            `AdminCap not found for ${ownerAddress}. ` +
                `Make sure this address published the chapter_storage_extension package.`
        );
    }

    return { builderPackageId, adminCapId, extensionConfigId };
}
