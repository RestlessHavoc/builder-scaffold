/// One-time Space Marine chapter registration for EVE Frontier players.
///
/// Each Sui address can pledge allegiance to exactly one First Founding chapter.
/// The chapter is stored permanently and determines which Chapter Coin or Gene Seed
/// a player receives when they deposit into the charity storage.
///
/// Chapter IDs (First Founding, Loyalist):
///   0: Ultramarines   | 1: Blood Angels    | 2: Dark Angels
///   3: Space Wolves   | 4: Iron Hands      | 5: Salamanders
///   6: Raven Guard    | 7: White Scars     | 8: Imperial Fists
module chapter_storage_extension::chapter_registry;

use chapter_storage_extension::config::{Self, ExtensionConfig};

// === Constants ===

const MAX_CHAPTER: u8 = 8;

// === Errors ===

#[error(code = 0)]
const EInvalidChapter: vector<u8> =
    b"Chapter ID must be between 0 (Ultramarines) and 8 (Imperial Fists)";
#[error(code = 1)]
const EAlreadyRegistered: vector<u8> = b"This address already has a chapter registered — for the Emperor, there is no going back";
#[error(code = 2)]
const ENoChapterRegistered: vector<u8> =
    b"No chapter registered for this address — call register_chapter first";

// === Types ===

/// Dynamic-field key mapping a player address to their chapter.
public struct ChapterRegistryKey has copy, drop, store {
    player: address,
}

// === Public Functions ===

/// Pledge allegiance to a Space Marine chapter. One-time, irrevocable.
/// Call this once before depositing any items.
public fun register_chapter(
    extension_config: &mut ExtensionConfig,
    chapter_id: u8,
    ctx: &TxContext,
) {
    assert!(chapter_id <= MAX_CHAPTER, EInvalidChapter);
    let key = ChapterRegistryKey { player: ctx.sender() };
    assert!(!config::has_entry(extension_config, key), EAlreadyRegistered);
    config::add_entry(extension_config, key, chapter_id);
}

/// Get the chapter ID for a given player address.
/// Aborts if the player has not registered.
public fun get_chapter(extension_config: &ExtensionConfig, player: address): u8 {
    let key = ChapterRegistryKey { player };
    assert!(config::has_entry(extension_config, key), ENoChapterRegistered);
    *config::borrow_entry<ChapterRegistryKey, u8>(extension_config, key)
}

/// Returns true if the player has already registered a chapter.
public fun is_registered(extension_config: &ExtensionConfig, player: address): bool {
    config::has_entry(extension_config, ChapterRegistryKey { player })
}
