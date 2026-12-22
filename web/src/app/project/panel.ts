/** Side panel width while dragging: leaves room for the code and the tree, never below the minimum. */
export const panelWidth = (wanted: number, windowWidth: number): number => Math.max(220, Math.min(wanted, windowWidth - 600));
