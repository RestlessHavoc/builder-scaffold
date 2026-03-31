/// Builder extension shared configuration for the Chapter Storage system.
///
/// Publishes a single shared `ExtensionConfig` object at package publish time.
/// Other modules attach typed config structs using Sui dynamic fields.
/// Package-internal helpers (`add_entry`, `has_entry`, `borrow_entry`) allow
/// in-package modules to store per-player or per-key data without AdminCap.
module chapter_storage_extension::config;

use sui::dynamic_field as df;

public struct ExtensionConfig has key {
    id: UID,
}

public struct AdminCap has key, store {
    id: UID,
}

/// Witness type used to authorize deposits into StorageUnits and other
/// extension-gated operations. Mint via `x_auth()` (package-only).
public struct XAuth has drop {}

fun init(ctx: &mut TxContext) {
    let admin_cap = AdminCap { id: object::new(ctx) };
    transfer::transfer(admin_cap, ctx.sender());

    let config = ExtensionConfig { id: object::new(ctx) };
    transfer::share_object(config);
}

// === Admin-gated dynamic field helpers ===

public fun has_rule<K: copy + drop + store>(config: &ExtensionConfig, key: K): bool {
    df::exists_(&config.id, key)
}

public fun borrow_rule<K: copy + drop + store, V: store>(config: &ExtensionConfig, key: K): &V {
    df::borrow(&config.id, key)
}

public fun borrow_rule_mut<K: copy + drop + store, V: store>(
    config: &mut ExtensionConfig,
    _: &AdminCap,
    key: K,
): &mut V {
    df::borrow_mut(&mut config.id, key)
}

public fun add_rule<K: copy + drop + store, V: store>(
    config: &mut ExtensionConfig,
    _: &AdminCap,
    key: K,
    value: V,
) {
    df::add(&mut config.id, key, value);
}

/// Insert-or-overwrite a rule (drops existing value if present).
public fun set_rule<K: copy + drop + store, V: store + drop>(
    config: &mut ExtensionConfig,
    _: &AdminCap,
    key: K,
    value: V,
) {
    if (df::exists_(&config.id, copy key)) {
        let _old: V = df::remove(&mut config.id, copy key);
    };
    df::add(&mut config.id, key, value);
}

public fun remove_rule<K: copy + drop + store, V: store>(
    config: &mut ExtensionConfig,
    _: &AdminCap,
    key: K,
): V {
    df::remove(&mut config.id, key)
}

// === Package-internal helpers (no AdminCap required) ===
//
// Used by chapter_registry to store per-player chapter assignments.
// Safe because `public(package)` restricts callers to this package only.

public(package) fun has_entry<K: copy + drop + store>(config: &ExtensionConfig, key: K): bool {
    df::exists_(&config.id, key)
}

public(package) fun add_entry<K: copy + drop + store, V: store>(
    config: &mut ExtensionConfig,
    key: K,
    value: V,
) {
    df::add(&mut config.id, key, value);
}

public(package) fun borrow_entry<K: copy + drop + store, V: store>(
    config: &ExtensionConfig,
    key: K,
): &V {
    df::borrow(&config.id, key)
}

/// Mint an `XAuth` witness. Restricted to this package to prevent unauthorized use.
public(package) fun x_auth(): XAuth {
    XAuth {}
}
