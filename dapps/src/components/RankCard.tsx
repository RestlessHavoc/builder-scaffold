import {
    calculateScore,
    getRankForScore,
    getRankProgress,
    RANKS,
} from "../constants/ranks";
import { getChapter } from "../constants/chapters";

interface Props {
    isConnected: boolean;
    chapterId: number | null;
    isPledged: boolean;
    // Contribution counts — in production fetched from on-chain event history
    feralDataDeposited?: number;
    mummifiedClonesDeposited?: number;
}

export function RankCard({
    isConnected,
    chapterId,
    isPledged,
    feralDataDeposited = 0,
    mummifiedClonesDeposited = 0,
}: Props) {
    if (!isConnected || !isPledged || chapterId === null) return null;

    const chapter = getChapter(chapterId);
    const score = calculateScore(feralDataDeposited, mummifiedClonesDeposited);
    const rank = getRankForScore(score);
    const progress = getRankProgress(score, rank);
    const nextRank = RANKS.find((r) => r.tier === rank.tier + 1);
    const isMaxRank = rank.tier === 7;

    const progressPct = Math.round(progress * 100);

    return (
        <div className="rank-card" style={{ "--rank-color": rank.color } as React.CSSProperties}>
            <div className="rank-card-header">
                <div className="section-label">BATTLE RANK</div>
                <div className="rank-tier-badge" style={{ color: rank.color, borderColor: rank.color }}>
                    TIER {rank.tier}
                </div>
            </div>

            <div className="rank-name">{rank.name}</div>
            <div className="rank-desc">{rank.description}</div>

            <div className="rank-chapter-line">
                <span
                    className="rank-chapter-dot"
                    style={{ background: chapter.color }}
                />
                <span className="rank-chapter-name">{chapter.name}</span>
            </div>

            {/* Progress bar */}
            <div className="rank-progress-wrap">
                <div className="rank-progress-bar">
                    <div
                        className="rank-progress-fill"
                        style={{
                            width: `${isMaxRank ? 100 : progressPct}%`,
                            background: rank.color,
                        }}
                    />
                </div>
                <div className="rank-progress-labels">
                    <span className="rank-score">
                        Score: <strong>{score.toLocaleString()}</strong>
                    </span>
                    {isMaxRank ? (
                        <span className="rank-max-label">MAX RANK</span>
                    ) : (
                        <span className="rank-next-label">
                            Next: {nextRank?.name} @ {nextRank?.minScore.toLocaleString()}
                        </span>
                    )}
                </div>
            </div>

            {/* Score breakdown */}
            <div className="rank-breakdown">
                <div className="rank-breakdown-row">
                    <span className="rank-breakdown-label">Feral Data deposited</span>
                    <span className="rank-breakdown-value">
                        {feralDataDeposited} × 10 = <strong>{feralDataDeposited * 10}</strong>
                    </span>
                </div>
                <div className="rank-breakdown-row">
                    <span className="rank-breakdown-label">Mummified Clones deposited</span>
                    <span className="rank-breakdown-value">
                        {mummifiedClonesDeposited} × 1 = <strong>{mummifiedClonesDeposited}</strong>
                    </span>
                </div>
            </div>
        </div>
    );
}
