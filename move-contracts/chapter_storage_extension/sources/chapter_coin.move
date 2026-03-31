/// Chapter Coin — a transferable token representing allegiance to a Space Marine chapter.
///
/// Veterans earn these by depositing Feral Data into the charity storage.
/// They can gift them to newbies, who redeem them 1:1 for Feral Data.
///
/// Chapter IDs (First Founding, Loyalist):
///   0: Ultramarines   | 1: Blood Angels    | 2: Dark Angels
///   3: Space Wolves   | 4: Iron Hands      | 5: Salamanders
///   6: Raven Guard    | 7: White Scars     | 8: Imperial Fists
module chapter_storage_extension::chapter_coin;

/// A single-chapter coin. Has `store` so it can be gifted between players.
public struct ChapterCoin has key, store {
    id: UID,
    /// Chapter ID (0–8). Cosmetic — any coin redeems for the same amount of Feral Data.
    chapter: u8,
}

/// Mint a ChapterCoin. Only callable from within this package.
public(package) fun mint(chapter: u8, ctx: &mut TxContext): ChapterCoin {
    ChapterCoin { id: object::new(ctx), chapter }
}

/// Burn a ChapterCoin, returning its chapter ID.
public(package) fun burn(coin: ChapterCoin): u8 {
    let ChapterCoin { id, chapter } = coin;
    object::delete(id);
    chapter
}

/// The chapter this coin belongs to (0–8).
public fun chapter(coin: &ChapterCoin): u8 {
    coin.chapter
}
