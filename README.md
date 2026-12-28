# Taskvim

Taskvim is a focused task-management workspace built with Next.js, TypeScript, Tailwind CSS and Supabase.

## Local development

Use Node.js 24 LTS and npm. The unit tests use Node.js native TypeScript support.

1. Install dependencies: `npm ci`.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` using a dedicated Supabase project. A legacy public anon key can also be set as `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Enable anonymous sign-ins in Supabase Auth.
5. Apply SQL migrations in `supabase/migrations/` in filename order.
6. Run `npm run dev` and open the local URL.

The public frontend key is not the service role key. Never add service role credentials to frontend configuration or commit environment files.

## Checks

- `npm run lint`
- `npm run typecheck`
- `npm run test:unit`
- `npm run build`
- `npm run verify:rls` after configuring the dedicated Supabase project and applying migrations. This creates two disposable guest accounts, tests direct API access and database constraints, and removes the test records afterwards. Empty anonymous auth accounts may remain in the Supabase Auth dashboard. A network failure is not a passing security check.

## Project status

Taskvim supports guest authentication, task creation, editing and confirmed deletion, four Kanban columns with pointer, touch and keyboard drag-and-drop status changes, due-date indicators, team members, colored labels, multiple assignees and labels per task, comments, and database-generated activity history. Drag a card from anywhere on it, or use its handle with the keyboard. An empty board can be filled with sample tasks, team members and labels. Team members and labels can be renamed, recolored and deleted; deleting one removes it from its tasks and keeps the tasks. The interface has light and dark themes: it follows the system until you choose one with the header button. Search by title and combine priority, assignee, and label filters. Task properties are saved with Save changes; assignments and labels save immediately in the task details drawer, and closing it with unsaved text asks first. Delete a task from its details drawer. Confirmation is required; related comments, assignment and label links, and activity are removed by database cascades, while team members and labels remain available. Task data, team members, labels, comments, and activity are stored in Supabase and protected by row-level ownership policies. The optional guest profile (display name, avatar color, and resized photo) is stored only in the current browser under the guest ID; it does not change the authenticated identity or upload photos to Supabase. Run the database and browser checks against your configured project before deployment.
