import { rectIntersection, type CollisionDetection } from "@dnd-kit/core";
import { findColumnAtPoint } from "@/lib/domain/column-target";

export const columnCollision: CollisionDetection = (args) => {
  const column = args.pointerCoordinates && findColumnAtPoint(args.droppableRects, args.pointerCoordinates);
  return column ? [{ id: column }] : rectIntersection(args);
};
