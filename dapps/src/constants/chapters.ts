export interface Chapter {
    id: number;
    name: string;
    color: string;       // canonical chapter colour
    textColor: string;   // readable text on top of color
    motto: string;
}

export const CHAPTERS: Chapter[] = [
    { id: 0, name: "Ultramarines",  color: "#1A3D8A", textColor: "#FAFAE5", motto: "We are the Ultramarines, the Sons of Guilliman." },
    { id: 1, name: "Blood Angels",  color: "#8B0000", textColor: "#FAFAE5", motto: "For the Emperor and Sanguinius!" },
    { id: 2, name: "Dark Angels",   color: "#1B4D1B", textColor: "#FAFAE5", motto: "Repent! For tomorrow you die!" },
    { id: 3, name: "Space Wolves",  color: "#4A6D85", textColor: "#FAFAE5", motto: "For Russ and the Allfather!" },
    { id: 4, name: "Iron Hands",    color: "#2A2A2A", textColor: "#FAFAE5", motto: "The Flesh is Weak." },
    { id: 5, name: "Salamanders",   color: "#1A5C1A", textColor: "#FAFAE5", motto: "Into the fires of battle, unto the anvil of war!" },
    { id: 6, name: "Raven Guard",   color: "#111111", textColor: "#FAFAE5", motto: "Victorus aut Mortis." },
    { id: 7, name: "White Scars",   color: "#EAEAEA", textColor: "#111111", motto: "For the Khan and the Emperor!" },
    { id: 8, name: "Imperial Fists",color: "#C9A020", textColor: "#111111", motto: "An open mind is like a fortress with its gates unbarred." },
];

export function getChapter(id: number): Chapter {
    return CHAPTERS[id] ?? CHAPTERS[0];
}
