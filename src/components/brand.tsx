export function Brand() {
  return (
    <a href="#workspace-top" aria-label="Taskvim home" className="group -ml-2 flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-accent/5">
      <span aria-hidden="true" className="flex h-8 w-8 items-start justify-center gap-[3px] rounded-lg bg-accent-fill px-1.5 pt-[7px] shadow-sm transition-[transform,background-color,box-shadow] group-hover:bg-accent-hover group-hover:shadow-md motion-safe:group-hover:-rotate-3 motion-safe:group-hover:scale-105">
        <span className="h-[18px] w-[4px] rounded-sm bg-white transition-transform motion-safe:group-hover:translate-y-0.5" />
        <span className="h-[13px] w-[4px] rounded-sm bg-white/85 transition-transform motion-safe:group-hover:translate-y-1" />
        <span className="h-[9px] w-[4px] rounded-sm bg-white/65 transition-transform motion-safe:group-hover:translate-y-1.5" />
      </span>
      <span className="text-[18px] font-semibold tracking-[-0.065em] transition-colors group-hover:text-accent">taskvim.</span>
    </a>
  );
}
