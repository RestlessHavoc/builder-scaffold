import { useState } from "react";
import { abbreviateAddress, useConnection } from "@evefrontier/dapp-kit";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { ChapterSelector } from "./components/ChapterSelector";
import { ActionPanel } from "./components/ActionPanel";
import { TokenWallet } from "./components/TokenWallet";
import { RankCard } from "./components/RankCard";

function App() {
    const { handleConnect, handleDisconnect } = useConnection();
    const account = useCurrentAccount();
    const isConnected = !!account;

    // Chapter pledge state — in production this would be fetched from on-chain
    // via a dev-inspect call to chapter_registry::get_chapter(extensionConfig, sender)
    const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
    const [isPledged, setIsPledged] = useState(false);
    const [showChapterSelector, setShowChapterSelector] = useState(false);

    // Contribution tracking — in production fetched from on-chain event history
    // Score = (feralDataDeposited × 10) + mummifiedClonesDeposited
    const [feralDataDeposited, setFeralDataDeposited] = useState(0);
    const [mummifiedClonesDeposited, setMummifiedClonesDeposited] = useState(0);

    const handlePledge = () => {
        if (selectedChapter === null) return;
        // TODO: call chapter_registry::register_chapter on-chain via useDAppKit()
        setIsPledged(true);
        setShowChapterSelector(false);
    };

    return (
        <div className="app-shell">
            {/* ── HEADER ── */}
            <header className="app-header">
                <div className="header-brand">
                    <div className="header-sigil">⚙</div>
                    <div className="header-titles">
                        <div className="header-title">HERALDS OF BIG E</div>
                        <div className="header-subtitle">CHARITY STORAGE — EVE FRONTIER</div>
                    </div>
                </div>
                <button
                    className="wallet-btn"
                    onClick={() => (isConnected ? handleDisconnect() : handleConnect())}
                >
                    {isConnected ? abbreviateAddress(account.address) : "CONNECT WALLET"}
                </button>
            </header>

            {/* ── HERO BANNER ── */}
            <section className="hero-banner">
                <div className="hero-content">
                    <h1 className="hero-title">FOR THE EMPEROR.<br />AND FOR THE NEWBIES.</h1>
                    <p className="hero-desc">
                        A community-funded charity system built on EVE Frontier smart storage.
                        Veterans deposit <strong>Feral Data</strong> and <strong>Mummified Clones</strong> to earn
                        Space Marine chapter tokens — then gift them to new players who can
                        redeem them for Feral Data to jumpstart their journey.
                    </p>
                    <div className="hero-rates">
                        <div className="hero-rate">
                            <span className="hero-rate-in">1 Feral Data</span>
                            <span className="hero-rate-arrow">→</span>
                            <span className="hero-rate-out">1 Chapter Coin</span>
                        </div>
                        <div className="hero-rate-divider" />
                        <div className="hero-rate">
                            <span className="hero-rate-in">100 Mummified Clones</span>
                            <span className="hero-rate-arrow">→</span>
                            <span className="hero-rate-out">1 Gene Seed</span>
                        </div>
                        <div className="hero-rate-divider" />
                        <div className="hero-rate">
                            <span className="hero-rate-in">2 Gene Seeds</span>
                            <span className="hero-rate-arrow">→</span>
                            <span className="hero-rate-out">1 Feral Data</span>
                        </div>
                    </div>
                </div>
            </section>

            <div className="app-divider" />

            {/* ── MAIN CONTENT ── */}
            <main className="app-main">
                {/* LEFT COLUMN: Chapter pledge + Token wallet */}
                <aside className="app-sidebar">
                    {/* Chapter Selector toggle */}
                    {!isPledged && isConnected && !showChapterSelector && (
                        <div className="pledge-cta">
                            <div className="section-label">PLEDGE YOUR ALLEGIANCE</div>
                            <p>Choose your Space Marine chapter to begin minting tokens.</p>
                            <button
                                className="action-btn action-btn--active"
                                onClick={() => setShowChapterSelector(true)}
                            >
                                SELECT CHAPTER
                            </button>
                        </div>
                    )}

                    {(showChapterSelector || isPledged) && (
                        <>
                            <ChapterSelector
                                selected={selectedChapter}
                                onSelect={setSelectedChapter}
                                locked={isPledged}
                            />
                            {!isPledged && (
                                <button
                                    className={`action-btn pledge-btn ${selectedChapter === null ? "action-btn--disabled" : "action-btn--gold"}`}
                                    disabled={selectedChapter === null}
                                    onClick={handlePledge}
                                >
                                    SWEAR ALLEGIANCE
                                </button>
                            )}
                        </>
                    )}

                    {!isConnected && (
                        <div className="connect-prompt">
                            <div className="section-label">GET STARTED</div>
                            <p>Connect your Sui wallet to pledge a chapter and interact with the charity storage.</p>
                            <button className="action-btn action-btn--active" onClick={handleConnect}>
                                CONNECT WALLET
                            </button>
                        </div>
                    )}

                    <RankCard
                        isConnected={isConnected}
                        chapterId={selectedChapter}
                        isPledged={isPledged}
                        feralDataDeposited={feralDataDeposited}
                        mummifiedClonesDeposited={mummifiedClonesDeposited}
                    />

                    <div className="app-divider" />

                    <TokenWallet isConnected={isConnected} />
                </aside>

                {/* RIGHT COLUMN: Actions */}
                <section className="app-content">
                    <ActionPanel
                        isConnected={isConnected}
                        isPledged={isPledged}
                        chapterId={selectedChapter}
                        onPledge={() => setShowChapterSelector(true)}
                    />
                </section>
            </main>

            {/* ── FOOTER ── */}
            <footer className="app-footer">
                <span>Built on EVE Frontier · Sui blockchain · </span>
                <span className="footer-gold">In the Emperor's name, we serve the community.</span>
            </footer>
        </div>
    );
}

export default App;
