import type { MeetingSegment, MeetingTodo } from "@quin/shared";
import { Checkbox } from "@/components/ui/checkbox.js";
import { cn } from "@/components/lib/utils.js";

/** 会议待办列表：勾选回写、负责人/截止、[原文] 跳回字幕。 */
export function MeetingTodoList({
  todos,
  saving,
  segments,
  onToggle,
  onSeek,
  onCreateTask,
  label,
}: {
  todos: readonly MeetingTodo[];
  saving: boolean;
  segments: readonly MeetingSegment[];
  onToggle: (todoId: string, done: boolean) => void;
  onSeek: (startMs: number) => void;
  /** 把这条待办发起成当前项目的任务（可选能力）。 */
  onCreateTask?: (text: string) => void;
  label: (id: string, values?: Record<string, string>) => string;
}) {
  if (todos.length === 0) {
    return <p className="m-0 text-ui-sm text-foreground-subtle">{label("meeting.todos.empty")}</p>;
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {todos.map((todo) => (
        <li key={todo.id} className="flex items-start gap-2">
          <Checkbox
            className="mt-1"
            checked={todo.done}
            disabled={saving}
            aria-label={todo.text}
            onCheckedChange={(checked) => onToggle(todo.id, checked === true)}
          />
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "m-0 text-ui-base text-foreground",
                todo.done && "line-through text-foreground-subtle",
              )}
            >
              {todo.text}
            </p>
            <span className="flex flex-wrap items-center gap-2 text-ui-xs text-foreground-subtlest">
              {todo.owner ? (
                <span>{label("meeting.todos.owner", { owner: todo.owner })}</span>
              ) : null}
              {todo.due ? <span>{label("meeting.todos.due", { due: todo.due })}</span> : null}
              {todo.segmentId ? (
                <button
                  type="button"
                  className="underline underline-offset-2 hover:text-foreground"
                  onClick={() => {
                    const segment = segments.find((candidate) => candidate.id === todo.segmentId);
                    if (segment) onSeek(segment.startMs);
                  }}
                >
                  {label("meeting.todos.seek")}
                </button>
              ) : null}
              {onCreateTask ? (
                <button
                  type="button"
                  className="underline underline-offset-2 hover:text-foreground"
                  onClick={() => onCreateTask(todo.text)}
                >
                  {label("meeting.todos.createTask")}
                </button>
              ) : null}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
