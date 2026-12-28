type Point = { x: number; y: number };
type Bounds = { left: number; right: number; top: number };

export function findColumnAtPoint<Id>(columns: Iterable<readonly [Id, Bounds]>, point: Point): Id | null {
  for (const [id, bounds] of columns) {
    if (point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top) return id;
  }
  return null;
}
