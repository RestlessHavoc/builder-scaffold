import { useState } from "react";
import { getChapter } from "../constants/chapters";

interface Props {
    isConnected: boolean;
    isPledged: boolean;
    chapterId: number | null;
    onPledge: () => void;
}

type Tab = "astartes" | "militarum";

/// Lore-flavored offering card — describes an in-game sacrifice with no action button.
/// Used for deposits that must happen physically in-game first.
function OfferingCard({
    title,
    lore,
    cost,
    reward,
}: {
    title: string;
    lore: string;
    cost: string;
    reward: string;
}) {
    return (
        <div className="action-card offering-card">
            <div className="action-card-header">
                <div className="action-card-title">{title}</div>
                <div className="action-card-exchange">
                    <span className="exchange-cost">{cost}</span>
                    <span className="exchange-arrow">→</span>
                    <span className="exchange-reward">{reward}</span>
                </div>
            </div>
            <p className="action-card-desc">{lore}</p>
            <div className="action-status-msg offering-note">
                Deposit in-game at the Charity Storage Unit, then confirm on-chain.
            </div>
        </div>
    );
}

function ActionButton({
    label,
    description,
    cost,
    reward,
    isConnected,
    isPledged,
    requiresPledge = true,
    onClick,
}: {
    label: string;
    description: string;
    cost: string;
    reward: string;
    isConnected: boolean;
    isPledged: boolean;
    requiresPledge?: boolean;
    onClick: () => void;
}) {
    const disabled = !isConnected || (requiresPledge && !isPledged);

    const getStatusMsg = () => {
        if (!isConnected) return "Connect wallet to continue";
        if (requiresPledge && !isPledged) return "Pledge a chapter first";
        return null;
    };

    const statusMsg = getStatusMsg();

    return (
        <div className="action-card">
            <div className="action-card-header">
                <div className="action-card-title">{label}</div>
                <div className="action-card-exchange">
                    <span className="exchange-cost">{cost}</span>
                    <span className="exchange-arrow">→</span>
                    <span className="exchange-reward">{reward}</span>
                </div>
            </div>
            <p className="action-card-desc">{description}</p>
            {statusMsg && <div className="action-status-msg">{statusMsg}</div>}
            <button
                className={`action-btn ${disabled ? "action-btn--disabled" : "action-btn--active"}`}
                disabled={disabled}
                onClick={onClick}
            >
                {label}
            </button>
        </div>
    );
}

function GiftPanel({ isConnected }: { isConnected: boolean }) {
    const [recipient, setRecipient] = useState("");
    const [tokenId, setTokenId] = useState("");

    return (
        <div className="action-card gift-panel">
            <div className="action-card-title">GIFT TOKENS TO THE MILITARUM</div>
            <p className="action-card-desc">
                Send your Chapter Coins or Gene Seeds to a recruit of the Astra Militarum
                so they may claim their Feral Data and begin their service to the Emperor.
            </p>
            <div className="gift-inputs">
                <input
                    className="gift-input"
                    placeholder="Recipient Sui address (0x...)"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    disabled={!isConnected}
                />
                <input
                    className="gift-input"
                    placeholder="Token object ID (0x...)"
                    value={tokenId}
                    onChange={(e) => setTokenId(e.target.value)}
                    disabled={!isConnected}
                />
            </div>
            {!isConnected && <div className="action-status-msg">Connect wallet to continue</div>}
            <button
                className={`action-btn ${!isConnected || !recipient || !tokenId ? "action-btn--disabled" : "action-btn--active"}`}
                disabled={!isConnected || !recipient || !tokenId}
                onClick={() => {
                    // TODO: wire to sui transfer tx
                    alert(`Gifting token ${tokenId} to ${recipient}`);
                }}
            >
                SEND GIFT
            </button>
        </div>
    );
}

export function ActionPanel({ isConnected, isPledged, chapterId, onPledge }: Props) {
    const [tab, setTab] = useState<Tab>("astartes");
    const chapter = chapterId !== null ? getChapter(chapterId) : null;

    const handleAction = (action: string) => {
        // TODO: wire to actual Move calls via useDAppKit().signAndExecuteTransaction
        if (!isConnected) return;
        alert(`[Demo] ${action} — wire to deployed contract to execute on-chain.`);
    };

    return (
        <div className="action-panel">
            <div className="tab-bar">
                <button
                    className={`tab-btn ${tab === "astartes" ? "tab-btn--active" : ""}`}
                    onClick={() => setTab("astartes")}
                >
                    ASTARTES
                </button>
                <button
                    className={`tab-btn ${tab === "militarum" ? "tab-btn--active" : ""}`}
                    onClick={() => setTab("militarum")}
                >
                    MILITARUM
                </button>
            </div>

            {tab === "astartes" && (
                <div className="tab-content">
                    <p className="tab-intro">
                        The Astartes offer sacred sacrifice in the Emperor's name and earn Chapter tokens
                        as their reward. Aid the Astra Militarum by gifting them Chapter tokens and Gene Seeds.
                    </p>

                    {isPledged && chapter && (
                        <div className="chapter-badge" style={{ borderColor: chapter.color }}>
                            <div className="chapter-badge-dot" style={{ background: chapter.color }} />
                            <span>
                                Pledged to the{" "}
                                <strong style={{ color: chapter.color === "#EAEAEA" || chapter.color === "#C9A020" ? "#C9A84C" : chapter.color }}>
                                    {chapter.name}
                                </strong>
                            </span>
                        </div>
                    )}

                    {!isPledged && isConnected && (
                        <div className="pledge-prompt">
                            <p>You must pledge allegiance to a chapter before minting tokens.</p>
                            <button className="action-btn action-btn--active" onClick={onPledge}>
                                PLEDGE NOW
                            </button>
                        </div>
                    )}

                    <OfferingCard
                        title="FERAL DATA OFFERING"
                        lore="Hunt down the heretic ferals and offer the data from their dead souls for Chapter Coins."
                        cost="1 Feral Data"
                        reward="1 Chapter Coin"
                    />

                    <OfferingCard
                        title="CLONE TITHE"
                        lore="Present one hundred Mummified Clones as a tithe to the Chapter. The gene-craft of the fallen earns you a Gene Seed."
                        cost="100 Mummified Clones"
                        reward="1 Gene Seed"
                    />

                    <ActionButton
                        label="DONATE FERAL DATA"
                        description="Pledge Feral Data to the pool for no personal reward — pure devotion to the Emperor and the Militarum who serve him."
                        cost="1 Feral Data"
                        reward="For the Emperor"
                        isConnected={isConnected}
                        isPledged={false}
                        requiresPledge={false}
                        onClick={() => handleAction("Donate Feral Data")}
                    />

                    <GiftPanel isConnected={isConnected} />
                </div>
            )}

            {tab === "militarum" && (
                <div className="tab-content">
                    <p className="tab-intro">
                        Soldiers of the Astra Militarum, the Astartes stand ready to equip you.
                        Redeem your gifted tokens here for Feral Data and begin your service to the Emperor.
                    </p>

                    <div className="redeem-rates">
                        <div className="redeem-rate-card">
                            <div className="redeem-rate-label">CHAPTER COIN</div>
                            <div className="redeem-rate-value">1 Coin → 1 Feral Data</div>
                        </div>
                        <div className="redeem-rate-card">
                            <div className="redeem-rate-label">GENE SEED</div>
                            <div className="redeem-rate-value">2 Seeds → 1 Feral Data</div>
                        </div>
                    </div>

                    <ActionButton
                        label="REDEEM CHAPTER COIN"
                        description="Burn 1 Chapter Coin to receive 1 Feral Data from the charity pool. Any chapter's coin is accepted."
                        cost="1 Chapter Coin"
                        reward="1 Feral Data"
                        isConnected={isConnected}
                        isPledged={false}
                        requiresPledge={false}
                        onClick={() => handleAction("Redeem Chapter Coin")}
                    />

                    <ActionButton
                        label="REDEEM GENE SEEDS"
                        description="Burn 2 Gene Seeds (any chapters) to receive 1 Feral Data from the charity pool."
                        cost="2 Gene Seeds"
                        reward="1 Feral Data"
                        isConnected={isConnected}
                        isPledged={false}
                        requiresPledge={false}
                        onClick={() => handleAction("Redeem Gene Seeds")}
                    />
                </div>
            )}
        </div>
    );
}
