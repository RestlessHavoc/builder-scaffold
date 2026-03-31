import { getChapter } from "../constants/chapters";

// These would be fetched via getOwnedObjectsByType() from @evefrontier/dapp-kit
// once the contract is deployed and the user has tokens.
// For now we show the empty state with proper structure.

interface MockToken {
    id: string;
    chapter: number;
}

interface Props {
    isConnected: boolean;
    packageId?: string;
    // In production: pass actual owned tokens fetched via GraphQL
    coins?: MockToken[];
    seeds?: MockToken[];
}

function EmptyState({ label }: { label: string }) {
    return (
        <div className="token-empty">
            <div className="token-empty-icon">◌</div>
            <div className="token-empty-label">No {label} held</div>
            <div className="token-empty-hint">Earn by depositing items, or receive a gift from a veteran.</div>
        </div>
    );
}

function TokenCard({ token, type }: { token: MockToken; type: "coin" | "seed" }) {
    const chapter = getChapter(token.chapter);
    return (
        <div className="token-card" style={{ borderLeftColor: chapter.color }}>
            <div className="token-card-dot" style={{ background: chapter.color }} />
            <div className="token-card-info">
                <div className="token-card-name">
                    {chapter.name} {type === "coin" ? "Chapter Coin" : "Gene Seed"}
                </div>
                <div className="token-card-id">{token.id.slice(0, 12)}…{token.id.slice(-6)}</div>
            </div>
            <div className="token-card-type">{type === "coin" ? "COIN" : "SEED"}</div>
        </div>
    );
}

export function TokenWallet({ isConnected, coins = [], seeds = [] }: Props) {
    if (!isConnected) {
        return (
            <div className="token-wallet">
                <div className="section-label">YOUR TOKENS</div>
                <div className="token-empty">
                    <div className="token-empty-icon">◌</div>
                    <div className="token-empty-label">Connect wallet to view your tokens</div>
                </div>
            </div>
        );
    }

    return (
        <div className="token-wallet">
            <div className="section-label">YOUR TOKENS</div>

            <div className="token-section">
                <div className="token-section-header">
                    <span className="token-section-title">CHAPTER COINS</span>
                    <span className="token-section-count">{coins.length}</span>
                </div>
                {coins.length === 0 ? (
                    <EmptyState label="Chapter Coins" />
                ) : (
                    <div className="token-list">
                        {coins.map((c) => (
                            <TokenCard key={c.id} token={c} type="coin" />
                        ))}
                    </div>
                )}
            </div>

            <div className="token-divider" />

            <div className="token-section">
                <div className="token-section-header">
                    <span className="token-section-title">GENE SEEDS</span>
                    <span className="token-section-count">{seeds.length}</span>
                </div>
                {seeds.length === 0 ? (
                    <EmptyState label="Gene Seeds" />
                ) : (
                    <div className="token-list">
                        {seeds.map((s) => (
                            <TokenCard key={s.id} token={s} type="seed" />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
