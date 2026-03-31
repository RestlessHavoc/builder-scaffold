/// Heralds of Big E — Charity Storage core extension logic.
///
/// A StorageUnit extension that bridges EVE Frontier items with Warhammer 40K lore
/// to create a community charity bootstrapping system:
///
/// SETUP:
///   1. Admin calls `configure_storage_rules` with Feral Data + Clone type IDs.
///   2. Admin authorizes charity StorageUnit for XAuth (`authorize_extension<XAuth>`).
///   3. Players call `register_chapter` once to pick their chapter (0–8).
///
/// MINTING (veteran deposits in-game first, then calls extension on-chain):
///   deposit_feral_data       — 1 Feral Data    → 1 ChapterCoin  (player's chapter)
///   deposit_mummified_clones — 100 Mum. Clones → 1 GeneSeed     (player's chapter)
///
/// DONATING (community → charity pool, no token):
///   donate_feral_data        — 1 Feral Data    → added to open inventory pool
///
/// REDEEMING (newbie burns token → receives Feral Data from pool):
///   redeem_chapter_coin      — 1 ChapterCoin   → 1 Feral Data  (deposit_to_owned)
///   redeem_gene_seed         — 2 GeneSeeds     → 1 Feral Data  (deposit_to_owned)
///
/// IMPORTANT: Players must physically deposit items into the charity StorageUnit
/// in-game (within 5km) BEFORE calling deposit_* functions. The extension pulls
/// items from the main inventory into the extension-controlled open inventory pool.
/// No admin co-sign is required for redemptions — XAuth handles authorization.
module chapter_storage_extension::chapter_storage;

use chapter_storage_extension::{
    chapter_coin::{Self, ChapterCoin},
    chapter_registry,
    config::{Self, AdminCap, ExtensionConfig, XAuth},
    gene_seed::{Self, GeneSeed},
};
use world::{character::Character, inventory::Item, storage_unit::StorageUnit};

// === Errors ===

#[error(code = 0)]
const ENoStorageRules: vector<u8> =
    b"Storage rules not configured. Admin must call configure_storage_rules first.";
#[error(code = 1)]
const EWrongItemType: vector<u8> =
    b"Item type does not match the configured type ID. Ensure the correct item was deposited in-game.";
#[error(code = 2)]
const ENotRegistered: vector<u8> =
    b"Player has not registered a chapter. Call register_chapter first.";

// === Config types ===

/// Key for the storage rules dynamic field on ExtensionConfig.
public struct StorageRulesKey has copy, drop, store {}

/// Admin-configured item type IDs and clone requirement.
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

// === Player Functions (deposit) ===

/// Called AFTER physically depositing 1 Feral Data into the charity storage in-game.
///
/// Pulls the item from the main inventory into the extension-controlled open pool,
/// then mints 1 ChapterCoin for the caller's registered chapter.
///
/// Aborts if:
///   - Storage rules not configured
///   - Player has not registered a chapter
///   - Item in main inventory is not Feral Data
public fun deposit_feral_data(
    extension_config: &ExtensionConfig,
    charity_storage: &mut StorageUnit,
    character: &Character,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    assert!(chapter_registry::is_registered(extension_config, ctx.sender()), ENotRegistered);

    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    let item: Item = charity_storage.withdraw_item<XAuth>(
        character,
        config::x_auth(),
        feral_data_type_id,
        1,
        ctx,
    );
    assert!(item.type_id() == feral_data_type_id, EWrongItemType);
    charity_storage.deposit_to_open_inventory<XAuth>(character, item, config::x_auth(), ctx);

    let chapter = chapter_registry::get_chapter(extension_config, ctx.sender());
    let coin = chapter_coin::mint(chapter, ctx);
    transfer::public_transfer(coin, ctx.sender());
}

/// Called AFTER physically depositing 1 Feral Data into the charity storage in-game.
///
/// Adds the item to the open pool without minting any token — pure donation.
/// Anyone can donate regardless of chapter registration.
public fun donate_feral_data(
    extension_config: &ExtensionConfig,
    charity_storage: &mut StorageUnit,
    character: &Character,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);

    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    let item: Item = charity_storage.withdraw_item<XAuth>(
        character,
        config::x_auth(),
        feral_data_type_id,
        1,
        ctx,
    );
    assert!(item.type_id() == feral_data_type_id, EWrongItemType);
    charity_storage.deposit_to_open_inventory<XAuth>(character, item, config::x_auth(), ctx);
}

/// Called AFTER physically depositing `clone_requirement` Mummified Clones into the charity
/// storage in-game.
///
/// Pulls the clones from the main inventory into the open pool,
/// then mints 1 GeneSeed for the caller's registered chapter.
///
/// Aborts if:
///   - Storage rules not configured
///   - Player has not registered a chapter
///   - Item in main inventory is not Mummified Clones
public fun deposit_mummified_clones(
    extension_config: &ExtensionConfig,
    charity_storage: &mut StorageUnit,
    character: &Character,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);
    assert!(chapter_registry::is_registered(extension_config, ctx.sender()), ENotRegistered);

    let (clone_type_id, clone_req) = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        (rules.mummified_clone_type_id, rules.clone_requirement)
    };

    let item: Item = charity_storage.withdraw_item<XAuth>(
        character,
        config::x_auth(),
        clone_type_id,
        clone_req,
        ctx,
    );
    assert!(item.type_id() == clone_type_id, EWrongItemType);
    charity_storage.deposit_to_open_inventory<XAuth>(character, item, config::x_auth(), ctx);

    let chapter = chapter_registry::get_chapter(extension_config, ctx.sender());
    let seed = gene_seed::mint(chapter, ctx);
    transfer::public_transfer(seed, ctx.sender());
}

// === Redemption Functions ===

/// Burn 1 ChapterCoin to receive 1 Feral Data from the charity pool.
///
/// No admin co-sign required — XAuth handles all authorization.
/// `recipient_character` is the newbie's Character object (identifies their owned inventory).
/// The Feral Data is deposited directly into the recipient's owned inventory on the charity
/// StorageUnit.
///
/// Aborts if:
///   - Storage rules not configured
///   - No Feral Data remains in the open pool (EOpenStorageNotInitialized or quantity too low)
public fun redeem_chapter_coin(
    extension_config: &ExtensionConfig,
    charity_storage: &mut StorageUnit,
    coin: ChapterCoin,
    recipient_character: &Character,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);

    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    chapter_coin::burn(coin);

    let feral_data: Item = charity_storage.withdraw_from_open_inventory<XAuth>(
        recipient_character,
        config::x_auth(),
        feral_data_type_id,
        1,
        ctx,
    );
    charity_storage.deposit_to_owned<XAuth>(recipient_character, feral_data, config::x_auth(), ctx);
}

/// Burn 2 GeneSeeds to receive 1 Feral Data from the charity pool.
///
/// No admin co-sign required. Both seeds are consumed regardless of chapter.
/// The Feral Data is deposited directly into the recipient's owned inventory.
///
/// Aborts if:
///   - Storage rules not configured
///   - No Feral Data remains in the open pool
public fun redeem_gene_seed(
    extension_config: &ExtensionConfig,
    charity_storage: &mut StorageUnit,
    seed1: GeneSeed,
    seed2: GeneSeed,
    recipient_character: &Character,
    ctx: &mut TxContext,
) {
    assert!(extension_config.has_rule<StorageRulesKey>(StorageRulesKey {}), ENoStorageRules);

    let feral_data_type_id = {
        let rules = extension_config.borrow_rule<StorageRulesKey, StorageRules>(StorageRulesKey {});
        rules.feral_data_type_id
    };

    gene_seed::burn(seed1);
    gene_seed::burn(seed2);

    let feral_data: Item = charity_storage.withdraw_from_open_inventory<XAuth>(
        recipient_character,
        config::x_auth(),
        feral_data_type_id,
        1,
        ctx,
    );
    charity_storage.deposit_to_owned<XAuth>(recipient_character, feral_data, config::x_auth(), ctx);
}
