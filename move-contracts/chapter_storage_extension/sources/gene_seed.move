/// Gene Seed — a rarer transferable token earned by depositing Mummified Clones.
///
/// Named after the genetic material used to create Space Marines.
/// Requires 100 Mummified Clones to mint. Redeems at 2:1 (two Gene Seeds per Feral Data).
/// Veterans collect and gift these to newbies as a community charity.
///
/// Chapter IDs (First Founding, Loyalist):
///   0: Ultramarines   | 1: Blood Angels    | 2: Dark Angels
///   3: Space Wolves   | 4: Iron Hands      | 5: Salamanders
///   6: Raven Guard    | 7: White Scars     | 8: Imperial Fists
module chapter_storage_extension::gene_seed;

/// A chapter-branded Gene Seed token. Has `store` so it can be gifted between players.
public struct GeneSeed has key, store {
    id: UID,
    /// Chapter ID (0–8). Two Gene Seeds of ANY chapter combine to redeem 1 Feral Data.
    chapter: u8,
}

/// Mint a GeneSeed. Only callable from within this package.
public(package) fun mint(chapter: u8, ctx: &mut TxContext): GeneSeed {
    GeneSeed { id: object::new(ctx), chapter }
}

/// Burn a GeneSeed, returning its chapter ID.
public(package) fun burn(seed: GeneSeed): u8 {
    let GeneSeed { id, chapter } = seed;
    object::delete(id);
    chapter
}

/// The chapter this gene seed belongs to (0–8).
public fun chapter(seed: &GeneSeed): u8 {
    seed.chapter
}
