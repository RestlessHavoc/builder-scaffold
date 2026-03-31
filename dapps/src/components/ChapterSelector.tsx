import { CHAPTERS } from "../constants/chapters";

interface Props {
    selected: number | null;
    onSelect: (id: number) => void;
    locked: boolean; // true once pledged on-chain
}

export function ChapterSelector({ selected, onSelect, locked }: Props) {
    return (
        <div className="chapter-selector">
            <div className="section-label">
                {locked ? "YOUR CHAPTER" : "PLEDGE YOUR ALLEGIANCE"}
            </div>
            <p className="section-subtitle">
                {locked
                    ? "Once sworn, your allegiance is eternal. For the Emperor."
                    : "Choose your Space Marine chapter. This choice is permanent and irrevocable."}
            </p>

            <div className="chapter-grid">
                {CHAPTERS.map((chapter) => {
                    const isSelected = selected === chapter.id;
                    const isDisabled = locked && !isSelected;

                    return (
                        <button
                            key={chapter.id}
                            className={`chapter-card ${isSelected ? "chapter-card--selected" : ""} ${isDisabled ? "chapter-card--disabled" : ""}`}
                            onClick={() => !locked && onSelect(chapter.id)}
                            style={{
                                borderLeftColor: chapter.color,
                                cursor: locked ? "default" : "pointer",
                            }}
                        >
                            <div
                                className="chapter-color-dot"
                                style={{ background: chapter.color }}
                            />
                            <div className="chapter-card-name">{chapter.name}</div>
                            {isSelected && (
                                <div className="chapter-card-motto">"{chapter.motto}"</div>
                            )}
                        </button>
                    );
                })}
            </div>

            {!locked && selected !== null && (
                <div className="pledge-confirm">
                    <span className="pledge-confirm-text">
                        Ready to pledge to the{" "}
                        <span style={{ color: CHAPTERS[selected].color === "#EAEAEA" || CHAPTERS[selected].color === "#C9A020" ? "#C9A84C" : CHAPTERS[selected].color }}>
                            {CHAPTERS[selected].name}
                        </span>
                        ?
                    </span>
                    <span className="pledge-warning">⚠ This cannot be undone.</span>
                </div>
            )}
        </div>
    );
}
