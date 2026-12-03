const PATTERN_COLUMNS = 8;
const PATTERN_ROWS = 4;
const WALL_COLUMNS = 12;
const WALL_ROWS = 3;

export function CobogoWall() {
  const tiles = Array.from({ length: WALL_COLUMNS * WALL_ROWS }, (_, index) => {
    const row = Math.floor(index / WALL_COLUMNS);
    const column = index % WALL_COLUMNS;

    // O arquivo do manual tem a composição na vertical. Cada recorte gira 90° no mosaico.
    const sourceColumn = row;
    const sourceRow = PATTERN_COLUMNS - 1 - (column % PATTERN_COLUMNS);
    const x = (sourceColumn / (PATTERN_ROWS - 1)) * 100;
    const y = (sourceRow / (PATTERN_COLUMNS - 1)) * 100;

    return (
      <div className={column < PATTERN_COLUMNS ? "c" : "c c-extended"} key={index}>
        <span className="cobogo-tile" style={{ backgroundPosition: `${x}% ${y}%` }} />
      </div>
    );
  });

  return (
    <div className="wall" id="wall" aria-hidden="true">
      {tiles}
    </div>
  );
}
