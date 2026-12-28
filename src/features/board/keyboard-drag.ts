import type { Announcements, KeyboardCoordinateGetter, ScreenReaderInstructions } from "@dnd-kit/core";
import { adjacentTaskStatus, isTaskStatus, statusDetails } from "@/lib/domain/tasks";

export const boardKeyboardCoordinates: KeyboardCoordinateGetter = (event, { context, currentCoordinates }) => {
  if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") return;
  event.preventDefault();
  const collision = context.collisionRect;
  const currentStatus = context.over?.id ?? context.active?.data.current?.status;
  if (!collision || !isTaskStatus(currentStatus)) return;
  const nextStatus = adjacentTaskStatus(currentStatus, event.code);
  if (!nextStatus) return;
  const nextColumn = context.droppableRects.get(nextStatus);
  if (!nextColumn) return;

  return {
    x: currentCoordinates.x + nextColumn.left + nextColumn.width / 2 - (collision.left + collision.width / 2),
    y: currentCoordinates.y,
  };
};

export const boardDragInstructions: ScreenReaderInstructions = {
  draggable: "Press Space or Enter to pick up a task. Use the left and right arrow keys to choose a column. Press Space or Enter to drop, or Escape to cancel.",
};

export const boardDragAnnouncements: Announcements = {
  onDragStart({ active }) {
    return `Picked up ${active.data.current?.title ?? "task"}.`;
  },
  onDragOver({ over }) {
    return isTaskStatus(over?.id) ? `Over ${statusDetails[over.id].label}.` : "Outside the board.";
  },
  onDragEnd({ over }) {
    return isTaskStatus(over?.id) ? `Dropped in ${statusDetails[over.id].label}.` : "No column selected.";
  },
  onDragCancel() {
    return "Task move cancelled.";
  },
};
