import { design } from "@/shared/lib/cobogo";

/** O símbolo da marca se repete com as cores do padrão de cobogó. */
export function CobogoWall({ cols = 12, rows = 3 }: { cols?: number; rows?: number }) {
  const cells = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const d = design(c, r);
      const fg = d.alt && d.idx >= 4 ? "#F5B073" : d.fg;
      cells.push(
        <div className={`c feixe-mark${d.alt ? " c-dark" : ""}`} key={`${c}-${r}`} style={{ color: fg }} />,
      );
    }
  return (
    <div className="wall" id="wall" aria-hidden="true">
      {cells}
    </div>
  );
}
