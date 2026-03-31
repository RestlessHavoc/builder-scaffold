/// First Founding Loyalist Space Marine Chapters.
/// Chapter ID matches the on-chain u8 value stored in ChapterCoin / GeneSeed.

export const CHAPTERS: Record<number, string> = {
    0: "Ultramarines",
    1: "Blood Angels",
    2: "Dark Angels",
    3: "Space Wolves",
    4: "Iron Hands",
    5: "Salamanders",
    6: "Raven Guard",
    7: "White Scars",
    8: "Imperial Fists",
};

export const CHAPTER_COUNT = 9;

export function chapterName(id: number): string {
    return CHAPTERS[id] ?? `Unknown Chapter (${id})`;
}
