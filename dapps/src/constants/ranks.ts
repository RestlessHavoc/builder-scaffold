/// Contribution rank system for Heralds of Big E.
///
/// Score formula: (Feral Data deposited × 10) + Mummified Clones deposited
///
/// Ranks track how much a player has contributed to the charity pool.
/// Donation-only Feral Data also counts toward score.

export interface Rank {
    tier: number;        // 1–7
    name: string;
    description: string;
    minScore: number;    // inclusive lower bound
    maxScore: number;    // exclusive upper bound (Infinity for max rank)
    color: string;       // accent color for rank badge
}

export const RANKS: Rank[] = [
    {
        tier: 1,
        name: "Initiate",
        description: "New contributor, recently pledged",
        minScore: 0,
        maxScore: 10,
        color: "#7A7A7A",
    },
    {
        tier: 2,
        name: "Neophyte",
        description: "Beginning to serve the Chapter",
        minScore: 10,
        maxScore: 50,
        color: "#8FA8B0",
    },
    {
        tier: 3,
        name: "Battle-Brother",
        description: "Recognized active contributor",
        minScore: 50,
        maxScore: 150,
        color: "#6AA8D4",
    },
    {
        tier: 4,
        name: "Veteran",
        description: "Consistent and reliable donor",
        minScore: 150,
        maxScore: 400,
        color: "#C9A84C",
    },
    {
        tier: 5,
        name: "Sergeant",
        description: "Leader-tier contributor",
        minScore: 400,
        maxScore: 1000,
        color: "#D4894C",
    },
    {
        tier: 6,
        name: "Captain",
        description: "Major pillar of the Chapter",
        minScore: 1000,
        maxScore: 3000,
        color: "#D44C4C",
    },
    {
        tier: 7,
        name: "Chapter Champion",
        description: "Elite contributor, symbolic leader",
        minScore: 3000,
        maxScore: Infinity,
        color: "#C9A84C",
    },
];

export function calculateScore(feralDataDeposited: number, mummifiedClonesDeposited: number): number {
    return (feralDataDeposited * 10) + mummifiedClonesDeposited;
}

export function getRankForScore(score: number): Rank {
    for (let i = RANKS.length - 1; i >= 0; i--) {
        if (score >= RANKS[i].minScore) return RANKS[i];
    }
    return RANKS[0];
}

/// Returns progress 0–1 within the current rank tier (1.0 = at max / at next rank threshold).
export function getRankProgress(score: number, rank: Rank): number {
    if (rank.maxScore === Infinity) return 1;
    const range = rank.maxScore - rank.minScore;
    const progress = (score - rank.minScore) / range;
    return Math.min(1, Math.max(0, progress));
}
