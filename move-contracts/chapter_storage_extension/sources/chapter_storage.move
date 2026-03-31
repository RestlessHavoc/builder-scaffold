/// Adeptus Mechanicus Charity Storage — core extension logic.
///
/// A StorageUnit extension that bridges EVE Frontier items with Warhammer 40K lore
/// to create a community charity bootstrapping system:
///
/// MINTING (veteran → token):
///   deposit_feral_data       — 1 Feral Data    → 1 ChapterCoin  (player's chapter)
///   deposit_mummified_clones — 100 Mum. Clones → 1 GeneSeed     (player's chapter)
///
/// DONATING (community → charity pool):
///   donate_feral_data        — 1 Feral Data    → added to charity pool (no token)
///
/// REDEEMING (newbie burns token → receives item):
///   redeem_chapter_coin      — 1 ChapterCoin   → 1 Feral Data   (admin co-signs)
///   redeem_gene_seed         — 2 GeneSeeds     → 1 Feral Data   (admin co-signs)
///
/// Redemptions require the admin to co-sign (sponsored tx) so the admin's charity
/// StorageUnit can authorize the Feral Data withdrawal.
///
/// Setup order:
///   1. Admin calls `configure_storage_rules` with Feral Data + Clone type IDs.
///   2. Admin authorizes charity StorageUnit for XAuth (`authorize_extension<XAuth>`).
///   3. Players call `register_chapter` once to pick their chapter (0–8).
///   4. Players deposit / donate / redeem.
module chapter_storage_extension::chapter_storage;

use chapter_storage_extension::{
    chapter_coin::{Self, ChapterCoin},
    chapter_registry,
    config::{Self, AdminCap, ExtensionConfig, XAuth},
    gene_seed::{Self, GeneSeed},
};
use world::{access::OwnerCap, character::Character, storage_unit::StorageUnit};

// === Errors ===

#[error(code = 0)]
const ENoStorageRules: vector<u8> =
    b"Storage rules not configured. Admin must call configure_storage_rules first.";
#[error(code = 1)]
const EWrongItemType: vector<u8> =
    b"Deposited item type does not match the configured type ID";

// === Config types ===

/// Key for the storage rules dynamic field on ExtensionConfig.
public struct StorageRulesKey has copy, drop, store {}

/// Holds the admin-configured item type IDs and clone requirement.
public struct StorageRules has drop, store {
    feral_data_type_id: u64,
    mummified_clone_type_id: u64,
    /// How many Mummified Clones are required to mint one GeneSeed (default: 100).
    clone_requirement: u32,
}

// === Admin Functions ===

/// Configure item type IDs and the clone requirement.
/// Must be called once before any player interactions.
public fun configure_storage_rules(
    extension_config: &mut ExtensionConfig,
    admin_cap: &AdminCap,
    feral_data_type_id: u64,
    mummified_clone_type_id: u64,
    clone_requirement: u32,
) {
    extension_config.set_rule<StorageRulesKey, StorageRules>(
        admin_cap,
        StorageRulesKey {},
        StorageRules { feral_data_type_id, mummified_clone_type_id, clone_requirement },
    );
}

// === View Functions ===

public fun feral_data_type_id(extension_config: &ExtensionConfig): u64 {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    extension_config
        .borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {})
        .feral_data_type_id
}

public fun mummified_clone_type_id(extension_config: &ExtensionConfig): u64 {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    extension_config
        .borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {})
        .mummified_clone_type_id
}

public fun clone_requirement(extension_config: &ExtensionConfig): u32 {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    extension_config
        .borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {})
        .clone_requirement
}

// === Player Functions ===

/// Deposit 1 Feral Data to mint 1 ChapterCoin (player's registered chapter).
/// The Feral Data is held in the charity storage for future redemptions.
/// Player must have registered a chapter via `chapter_registry::register_chapter` first.
public fun deposit_feral_data<T: key>(
    extension_config: &ExtensionConfig,
    player_storage: &mut StorageUnit,
    charity_storage: &mut StorageUnit,
    character: &Character,
    owner_cap: &OwnerCap<T>,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    let item = player_storage.withdraw_by_owner<T>(
        character,
        owner_cap,
        feral_data_type_id,
        1,
        ctx,
    );
    assert!(item.type_id() == feral_data_type_id, EWrongItemType);

    charity_storage.deposit_item<XAuth>(character, item, config::x_auth(), ctx);

    let chapter = chapter_registry::get_chapter(extension_config, ctx.sender());
    let coin = chapter_coin::mint(chapter, ctx);
    transfer::public_transfer(coin, ctx.sender());
}

/// Donate 1 Feral Data to the charity pool (no token issued).
/// Use this to top up the pool for newbie redemptions.
public fun donate_feral_data<T: key>(
    extension_config: &ExtensionConfig,
    player_storage: &mut StorageUnit,
    charity_storage: &mut StorageUnit,
    character: &Character,
    owner_cap: &OwnerCap<T>,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    let item = player_storage.withdraw_by_owner<T>(
        character,
        owner_cap,
        feral_data_type_id,
        1,
        ctx,
    );
    assert!(item.type_id() == feral_data_type_id, EWrongItemType);

    charity_storage.deposit_item<XAuth>(character, item, config::x_auth(), ctx);
}

/// Deposit `clone_requirement` Mummified Clones to mint 1 GeneSeed (player's chapter).
/// The clones are held in the charity storage.
/// Player must have registered a chapter first.
public fun deposit_mummified_clones<T: key>(
    extension_config: &ExtensionConfig,
    player_storage: &mut StorageUnit,
    charity_storage: &mut StorageUnit,
    character: &Character,
    owner_cap: &OwnerCap<T>,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    let (clone_type_id, clone_req) = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        (rules.mummified_clone_type_id, rules.clone_requirement)
    };

    let item = player_storage.withdraw_by_owner<T>(
        character,
        owner_cap,
        clone_type_id,
        clone_req,
        ctx,
    );
    assert!(item.type_id() == clone_type_id, EWrongItemType);

    charity_storage.deposit_item<XAuth>(character, item, config::x_auth(), ctx);

    let chapter = chapter_registry::get_chapter(extension_config, ctx.sender());
    let seed = gene_seed::mint(chapter, ctx);
    transfer::public_transfer(seed, ctx.sender());
}

// === Redemption Functions (admin co-signs via sponsored transaction) ===

/// Redeem 1 ChapterCoin for 1 Feral Data from the charity pool.
/// Admin must co-sign this transaction — the coin is burned and Feral Data
/// is withdrawn from the admin's charity storage and sent to ctx.sender() (the newbie).
public fun redeem_chapter_coin<T: key>(
    extension_config: &ExtensionConfig,
    charity_storage: &mut StorageUnit,
    coin: ChapterCoin,
    admin_character: &Character,
    admin_owner_cap: &OwnerCap<T>,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    chapter_coin::burn(coin);

    let feral_data = charity_storage.withdraw_by_owner<T>(
        admin_character,
        admin_owner_cap,
        feral_data_type_id,
        1,
        ctx,
    );
    transfer::public_transfer(feral_data, ctx.sender());
}

/// Redeem 2 GeneSeeds for 1 Feral Data from the charity pool.
/// Both seeds are burned. Admin must co-sign.
public fun redeem_gene_seed<T: key>(
    extension_config: &ExtensionConfig,
    charity_storage: &mut StorageUnit,
    seed1: GeneSeed,
    seed2: GeneSeed,
    admin_character: &Character,
    admin_owner_cap: &OwnerCap<T>,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    gene_seed::burn(seed1);
    gene_seed::burn(seed2);

    let feral_data = charity_storage.withdraw_by_owner<T>(
        admin_character,
        admin_owner_cap,
        feral_data_type_id,
        1,
        ctx,
    );
    transfer::public_transfer(feral_data, ctx.sender());
}
