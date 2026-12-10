export const EDITOR_STYLES = `
.sb-editor { --sb-accent:#2563eb; --sb-accent-bright:#3b82f6; --sb-accent-soft:#dbeafe; --sb-ink:#0f172a; --sb-muted:#64748b; --sb-line:#dbe3ec; --sb-panel:#f8fafc; --sb-workspace:#e8edf3; --sb-surface-ratio:1; position:relative; box-sizing:border-box; width:100%; height:100%; min-height:480px; container:sb-editor / size; display:flex; flex-direction:column; overflow:hidden; border:1px solid #cbd5e1; border-radius:18px; background:var(--sb-panel); color:var(--sb-ink); box-shadow:0 28px 80px rgba(15,23,42,.24); font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
.sb-editor * { box-sizing:border-box; }
.sb-editor button, .sb-editor input, .sb-editor textarea, .sb-editor select { font:inherit; }
.sb-editor button { cursor:pointer; }
.sb-editor button:focus-visible, .sb-editor input:focus-visible, .sb-editor textarea:focus-visible { outline:3px solid rgba(96,165,250,.45); outline-offset:2px; }
.sb-editor__toolbar { min-height:52px; flex:none; display:flex; align-items:center; gap:10px; padding:7px 12px; border-bottom:1px solid #1e293b; background:#0f172a; color:#fff; }
.sb-editor__surfaces { min-width:0; display:flex; gap:2px; padding:3px; overflow:auto; scrollbar-width:none; border:1px solid #334155; border-radius:11px; background:#172033; }
.sb-editor__surfaces::-webkit-scrollbar { display:none; }
.sb-editor__surface { min-height:30px; border:0; border-radius:7px; padding:5px 12px; background:transparent; color:#94a3b8; font-size:12px; font-weight:750; white-space:nowrap; }
.sb-editor__surface:hover { color:#fff; background:#263449; }
.sb-editor__surface.is-active { background:#fff; color:#1d4ed8; box-shadow:0 2px 9px rgba(0,0,0,.25); }
.sb-editor__actions { display:flex; align-items:center; gap:2px; padding-left:10px; border-left:1px solid #334155; }
.sb-editor__icon-button { width:36px; height:36px; flex:0 0 36px; display:grid; place-items:center; border:0; border-radius:10px; background:transparent; color:#94a3b8; transition:.16s ease; }
.sb-editor__icon-button:hover { background:#253249; color:#fff; }
.sb-editor__icon-button:disabled { cursor:not-allowed; opacity:.35; }
.sb-editor__icon-button svg, .sb-editor__save svg, .sb-editor__mobile-nav svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.sb-editor__toolbar-spacer { flex:1; }
.sb-editor__notes-button { position:relative; min-height:36px; display:inline-flex; align-items:center; gap:7px; border:1px solid #334155; border-radius:10px; background:#172033; padding:6px 11px; color:#cbd5e1; font-size:11px; font-weight:800; transition:.16s ease; }
.sb-editor__notes-button:hover { border-color:#475569; background:#253249; color:#fff; }
.sb-editor__notes-button svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.sb-editor__notes-button i { position:absolute; top:5px; right:5px; width:8px; height:8px; display:none; border:2px solid #172033; border-radius:50%; background:#60a5fa; }
.sb-editor__notes-button[data-has-notes="true"] i { display:block; }
.sb-editor__help-button { border:1px solid #334155; }
.sb-editor__save { min-height:36px; display:inline-flex; align-items:center; gap:8px; border:1px solid #60a5fa; border-radius:10px; background:var(--sb-accent); color:#fff; padding:7px 14px; font-size:12px; font-weight:800; box-shadow:0 7px 20px rgba(37,99,235,.34); transition:.16s ease; }
.sb-editor__save:hover { background:#1d4ed8; transform:translateY(-1px); }
.sb-editor__save { position:relative; }
.sb-editor__save svg { width:17px; height:17px; }
.sb-editor__dirty-dot { position:absolute; top:-4px; right:-4px; width:11px; height:11px; display:none; border:2px solid #0f172a; border-radius:50%; background:#fbbf24; }
.sb-editor[data-dirty] .sb-editor__dirty-dot { display:block; }
.sb-editor__live { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
.sb-editor__preview-button { min-height:36px; display:inline-flex; white-space:nowrap; align-items:center; gap:7px; border:1px solid #f97316; border-radius:10px; background:#f97316; padding:6px 12px; color:#fff; font-size:11px; font-weight:800; box-shadow:0 7px 20px rgba(249,115,22,.3); transition:.16s ease; }
.sb-editor__preview-button:hover { background:#ea580c; }
.sb-editor__preview-button svg { width:15px; height:15px; }
.sb-editor__preview-button[aria-pressed="true"] { background:#172033; border-color:#f97316; color:#fdba74; }
.sb-editor__preview-stop { position:absolute; inset:0; z-index:5; display:flex; align-items:flex-end; justify-content:center; padding:14px; border:0; background:transparent; cursor:pointer; }
.sb-editor__preview-stop[hidden] { display:none; }
.sb-editor__preview-stop span { border-radius:999px; background:rgba(15,23,42,.82); padding:7px 13px; color:#fff; font-size:11px; font-weight:800; box-shadow:0 8px 22px rgba(15,23,42,.3); }
.sb-editor .sb-canvas__viewport-controls .sb-editor__step-play { display:none; }
.sb-editor[data-previewing="true"] .sb-editor__toolbox, .sb-editor[data-previewing="true"] .sb-editor__fields { opacity:.55; pointer-events:none; }
.sb-editor__sequence-header { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; }
.sb-editor__sequence-header .sb-editor__section-title { margin:0 0 0 2px; }
.sb-editor__sequence-play { display:inline-flex; align-items:center; gap:5px; min-height:30px; border:1px solid #fdba74; border-radius:8px; background:#fff7ed; padding:5px 9px; color:#c2410c; font-size:11px; font-weight:800; }
.sb-editor__sequence-play:hover { background:#ffedd5; }
.sb-editor__sequence-play svg, .sb-editor__beat-tools svg { width:12px; height:12px; }
.sb-editor__beats { display:grid; gap:8px; margin:0; padding:0; list-style:none; }
.sb-editor__beat { border:1px solid #d7e0e9; border-radius:11px; background:#fff; padding:7px; transition:.12s ease; }
.sb-editor__beat.is-drop-target, .sb-editor__new-beat.is-drop-target { border-color:#60a5fa; background:#eff6ff; box-shadow:0 0 0 3px rgba(96,165,250,.25); }
.sb-editor__beat header { display:flex; align-items:center; gap:7px; margin-bottom:5px; }
.sb-editor__beat header strong { flex:1; font-size:11px; font-weight:850; color:#0f172a; }
.sb-editor__beat-number { display:grid; place-items:center; width:20px; height:20px; border-radius:50%; background:#0f172a; color:#fff; font-size:10px; font-weight:900; }
.sb-editor__beat-tools { display:flex; gap:2px; }
.sb-editor__beat-tools button { display:grid; place-items:center; width:24px; height:24px; border:0; border-radius:6px; background:transparent; color:#64748b; font-size:12px; font-weight:900; }
.sb-editor__beat-tools button:hover:not(:disabled) { background:#f1f5f9; color:#0f172a; }
.sb-editor__beat-tools button:disabled { opacity:.3; cursor:default; }
.sb-editor__beat ul { display:grid; gap:3px; margin:0; padding:0; list-style:none; }
.sb-editor__beat li[data-action-id] { display:flex; align-items:center; gap:7px; min-height:30px; border:1px solid transparent; border-radius:7px; background:#f8fafc; padding:4px 7px; font-size:11px; font-weight:650; color:#334155; cursor:grab; user-select:none; }
.sb-editor__beat li[data-action-id]:hover { border-color:#cbd5e1; background:#fff; }
.sb-editor__beat li[data-action-id].is-selected { border-color:#60a5fa; background:#eff6ff; color:#1d4ed8; }
.sb-editor__beat li[data-action-id].is-dragging { opacity:.45; }
.sb-editor__beat li[data-action-id] span { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.sb-editor__beat li[data-action-id] b { color:#cbd5e1; font-size:10px; letter-spacing:-2px; }
.sb-editor__action-tools { display:flex; flex:none; gap:1px; }
.sb-editor__action-tools button { display:grid; place-items:center; width:24px; height:24px; border:0; border-radius:6px; background:transparent; color:#64748b; font-size:12px; font-weight:900; cursor:pointer; }
.sb-editor__action-tools button:hover:not(:disabled) { background:#e2e8f0; color:#0f172a; }
.sb-editor__action-tools button:disabled { opacity:.25; cursor:default; }
@media (pointer:coarse) {
  .sb-editor__action-tools button { width:36px; height:36px; font-size:15px; }
  .sb-editor__beat li[data-action-id] { cursor:pointer; }
  .sb-editor__beat li[data-action-id] b { display:none; }
}
.sb-editor__beat li[data-action-id] i { width:14px; height:3px; flex:none; border-radius:2px; background:var(--sb-action-color); }
.sb-editor__beat li[data-action-id] i[data-kind="pass"] { background:repeating-linear-gradient(90deg,var(--sb-action-color) 0 4px,transparent 4px 7px); }
.sb-editor__beat li[data-action-id] i[data-kind="shot"] { height:7px; width:7px; border-radius:50%; border:2px solid var(--sb-action-color); background:#fff; }
.sb-editor__beat li[data-action-id] i[data-kind="screen"] { height:9px; width:14px; background:linear-gradient(var(--sb-action-color),var(--sb-action-color)) left center/11px 3px no-repeat,linear-gradient(var(--sb-action-color),var(--sb-action-color)) right center/3px 9px no-repeat; }
.sb-editor__new-beat { width:100%; min-height:36px; margin-top:8px; border:1px dashed #94a3b8; border-radius:10px; background:transparent; color:#475569; font-size:11px; font-weight:800; }
.sb-editor__new-beat:hover { border-color:#60a5fa; color:#1d4ed8; background:#eff6ff; }
.sb-editor__sequence .sb-editor__secondary-button { margin-top:10px; min-height:34px; }
.sb-editor__body { min-height:0; flex:1; display:grid; grid-template-columns:224px minmax(360px,1fr) 260px; overflow:hidden; background:var(--sb-workspace); }
.sb-editor__toolbox { min-width:0; min-height:0; max-height:100%; overflow:auto; overscroll-behavior:contain; scrollbar-gutter:stable; scrollbar-width:thin; padding:14px 10px 20px 12px; border-right:1px solid var(--sb-line); background:#f8fafc; }
.sb-editor__toolbox::-webkit-scrollbar { width:8px; }
.sb-editor__toolbox::-webkit-scrollbar-thumb { border:2px solid #f8fafc; border-radius:999px; background:#cbd5e1; }
.sb-editor__group + .sb-editor__group { margin-top:14px; }
.sb-editor__group-title { margin:0 0 7px 2px; color:#64748b; font-size:10px; font-weight:900; letter-spacing:.14em; text-transform:uppercase; }
.sb-editor__tool-grid { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:5px; }
.sb-editor__group[data-group="attackers"] .sb-editor__tool-grid, .sb-editor__group[data-group="defenders"] .sb-editor__tool-grid, .sb-editor__group[data-group="players"] .sb-editor__tool-grid { gap:6px; }
.sb-editor__group[data-group="objects"] .sb-editor__tool-grid, .sb-editor__group[data-group="equipment"] .sb-editor__tool-grid, .sb-editor__group[data-group="annotations"] .sb-editor__tool-grid, .sb-editor__group[data-group="generic-equipment"] .sb-editor__tool-grid { grid-template-columns:repeat(4,minmax(0,1fr)); align-items:start; }
.sb-editor__group[data-group="annotations"] .sb-editor__tool-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
.sb-editor__group[data-group="annotations"] .sb-editor__tool-grid .sb-editor__tool { aspect-ratio:auto; min-height:46px; }
.sb-editor__tool-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px; }
/* Six numbered players (volleyball) stay on one row instead of leaving the sixth alone. */
.sb-editor__tool-grid:has(> .sb-editor__tool:nth-child(6):last-child) { grid-template-columns:repeat(6,minmax(0,1fr)); gap:4px; }
.sb-editor__tool { min-width:0; min-height:38px; touch-action:manipulation; border:1px solid #d7e0e9; border-radius:9px; background:#fff; color:#475569; box-shadow:0 1px 2px rgba(15,23,42,.04); transition:.16s ease; }
.sb-editor__tool:hover { z-index:1; border-color:#93c5fd; color:#1d4ed8; box-shadow:0 5px 13px rgba(37,99,235,.1); transform:translateY(-1px); }
.sb-editor__tool:active { transform:scale(.97); }
.sb-editor__tool[draggable="true"] { cursor:grab; }
.sb-editor__tool[draggable="true"]:active { cursor:grabbing; }
.sb-editor__tool.is-dragging { opacity:.48; transform:scale(.95); }
.sb-editor__tool-grid .sb-editor__tool { min-height:30px; aspect-ratio:1; display:grid; place-items:center; padding:2px; }
.sb-editor__tool-list .sb-editor__tool { min-height:32px; display:flex; align-items:center; gap:4px; width:100%; padding:4px 6px; text-align:left; }
/* Long movement names (« Réception », « Screen pass ») wrap instead of being cut. */
.sb-editor__tool-list .sb-editor__tool-icon { min-width:17px; }
.sb-editor__tool-list .sb-editor__tool-label { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; line-height:1.15; white-space:normal; }
.sb-editor__tool-icon { display:grid; place-items:center; min-width:23px; color:var(--sb-accent); font-size:16px; font-weight:900; }
.sb-editor__tool-label { overflow:hidden; font-size:11px; font-weight:750; text-overflow:ellipsis; white-space:nowrap; }
.sb-editor__tool[data-group="attackers"] .sb-editor__tool-icon, .sb-editor__tool[data-group="players"] .sb-editor__tool-icon { width:24px; height:24px; min-width:24px; border-radius:50%; background:var(--sb-accent); color:#fff; font-size:10px; box-shadow:inset 0 0 0 2px rgba(255,255,255,.86),0 2px 6px rgba(37,99,235,.25); }
.sb-editor__tool[data-group="defenders"] .sb-editor__tool-icon { position:relative; width:20px; height:20px; min-width:20px; border-radius:50%; background:#ef3340; color:#fff; font-size:9px; box-shadow:inset 0 0 0 2px rgba(255,255,255,.88); }
.sb-editor__tool[data-group="defenders"] .sb-editor__tool-icon::before, .sb-editor__tool[data-group="defenders"] .sb-editor__tool-icon::after { content:""; position:absolute; top:6px; width:10px; height:6px; border-top:2px solid #ef3340; border-radius:50%; }
.sb-editor__tool[data-group="defenders"] .sb-editor__tool-icon::before { right:15px; transform:rotate(-18deg); }
.sb-editor__tool[data-group="defenders"] .sb-editor__tool-icon::after { left:15px; transform:rotate(18deg); }
.sb-editor__tool[data-group="attackers"] .sb-editor__tool-label, .sb-editor__tool[data-group="defenders"] .sb-editor__tool-label, .sb-editor__tool[data-group="players"] .sb-editor__tool-label { display:none; }
.sb-editor__tool[data-group="objects"] .sb-editor__tool-label, .sb-editor__tool[data-group="equipment"] .sb-editor__tool-label, .sb-editor__tool[data-group="annotations"] .sb-editor__tool-label, .sb-editor__tool[data-group="generic-equipment"] .sb-editor__tool-label { max-width:100%; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; font-size:9px; line-height:1.15; text-align:center; white-space:normal; overflow-wrap:anywhere; }
.sb-editor__tool[data-element-type="basketball.ball"] .sb-editor__tool-icon { position:relative; width:23px; height:23px; min-width:23px; overflow:hidden; border:2px solid #431407; border-radius:50%; background:radial-gradient(circle at 30% 24%,#fed7aa 0 8%,#fb923c 28%,#f97316 62%,#9a3412 100%); box-shadow:0 2px 4px rgba(67,20,7,.28); }
.sb-editor__tool[data-element-type="basketball.ball"] .sb-editor__tool-icon::before { content:""; position:absolute; inset:9px -2px auto; height:2px; border-radius:50%; background:#431407; transform:rotate(7deg); }
.sb-editor__tool[data-element-type="basketball.ball"] .sb-editor__tool-icon::after { content:""; position:absolute; inset:-3px 6px; border-right:2px solid #431407; border-left:2px solid #431407; border-radius:50%; transform:rotate(12deg); }
.sb-editor__tool[data-element-type="football.ball"] .sb-editor__tool-icon { position:relative; width:23px; height:23px; min-width:23px; overflow:hidden; border:2px solid #0f172a; border-radius:50%; background:radial-gradient(circle at 30% 24%,#fff 0 18%,#f8fafc 48%,#cbd5e1 100%); box-shadow:0 2px 4px rgba(15,23,42,.25); }
.sb-editor__tool[data-element-type="football.ball"] .sb-editor__tool-icon::before { content:""; position:absolute; top:6px; left:6px; width:8px; height:8px; background:#111827; clip-path:polygon(50% 0,98% 35%,80% 100%,20% 100%,2% 35%); }
.sb-editor__tool[data-element-type="football.ball"] .sb-editor__tool-icon::after { content:""; position:absolute; inset:2px; border:1px solid rgba(15,23,42,.72); border-radius:38% 55% 42% 56%; transform:rotate(32deg); }
.sb-editor__tool[data-element-type="volleyball.ball"] .sb-editor__tool-icon { position:relative; width:23px; height:23px; min-width:23px; overflow:hidden; border:2px solid #0f172a; border-radius:50%; background:radial-gradient(circle at 30% 24%,#fff 0 18%,#f1f5f9 48%,#cbd5e1 100%); box-shadow:0 2px 4px rgba(15,23,42,.25); }
.sb-editor__tool[data-element-type="volleyball.ball"] .sb-editor__tool-icon::before { content:""; position:absolute; top:5px; left:-3px; right:-3px; height:7px; background:#fbbf24; transform:rotate(-7deg); border-radius:4px; }
.sb-editor__tool[data-element-type="volleyball.ball"] .sb-editor__tool-icon::after { content:""; position:absolute; top:13px; left:-3px; right:-3px; height:8px; background:#2563eb; transform:rotate(-7deg); border-radius:4px; }
.sb-editor__tool[data-element-type="basketball.training-hoop"] .sb-editor__tool-icon { width:25px; height:25px; min-width:25px; border:3px solid #f97316; border-radius:50%; background:transparent; box-shadow:0 0 0 2px #fff,0 2px 5px rgba(15,23,42,.2); }
.sb-editor__tool[data-element-type="basketball.basket"] .sb-editor__tool-icon { position:relative; width:30px; height:25px; min-width:30px; }
.sb-editor__tool[data-element-type="basketball.basket"] .sb-editor__tool-icon::before { content:""; position:absolute; top:5px; left:2px; width:26px; height:5px; border:1px solid #fff; border-radius:999px; background:#475569; box-shadow:0 2px 4px rgba(15,23,42,.2); }
.sb-editor__tool[data-element-type="basketball.basket"] .sb-editor__tool-icon::after { content:""; position:absolute; top:8px; left:9px; width:12px; height:12px; border:3px solid #f97316; border-radius:50%; background:#fff; }
.sb-editor__workspace { min-width:0; min-height:0; container-type:size; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:18px; overflow:auto; overscroll-behavior:contain; background:radial-gradient(circle at 50% 30%,#f8fafc 0,#e8edf3 62%); }
.sb-editor__board-frame { --sb-board-frame-chrome:20px; --sb-board-min-height:220px; position:relative; width:min(100%,920px,calc((100cqh - var(--sb-board-frame-chrome) - var(--sb-board-reserved,0px) - 4px)*var(--sb-surface-ratio) + var(--sb-board-frame-chrome))); min-width:min(100%,calc(var(--sb-board-min-height)*var(--sb-surface-ratio) + var(--sb-board-frame-chrome))); flex:none; padding:9px; overflow:hidden; border:1px solid #d7e0e9; border-radius:15px; background:#fff; box-shadow:0 18px 45px rgba(15,23,42,.17); }
.sb-editor__board-frame.is-drop-target { border-color:#3b82f6; background:#eff6ff; box-shadow:0 0 0 4px rgba(59,130,246,.15),0 18px 45px rgba(15,23,42,.17); }
.sb-editor__board { width:100%; overflow:hidden; border-radius:9px; outline:none; }
.sb-editor__inspector { min-width:0; overflow:auto; overscroll-behavior:contain; padding:20px 16px 26px; border-left:1px solid var(--sb-line); background:#f8fafc; }
.sb-editor__section + .sb-editor__section { margin-top:20px; padding-top:20px; border-top:1px solid var(--sb-line); }
.sb-editor__section-title { margin:0 0 10px 2px; color:#64748b; font-size:10px; font-weight:900; letter-spacing:.14em; text-transform:uppercase; }
.sb-editor__secondary-button { width:100%; min-height:42px; border:1px solid #bfdbfe; border-radius:9px; background:#eff6ff; padding:9px 11px; color:#1d4ed8; font-size:11px; font-weight:800; transition:.15s ease; }
.sb-editor__secondary-button:hover { border-color:#60a5fa; background:#dbeafe; }
.sb-editor__fields { display:grid; gap:10px; margin:0; padding:0; border:0; }
.sb-editor__fields[hidden] { display:none; }
.sb-editor__empty { margin:0; border:1px dashed #cbd5e1; border-radius:10px; padding:14px 12px; color:#64748b; font-size:11px; line-height:1.5; text-align:center; }
.sb-editor__empty[hidden] { display:none; }
.sb-editor__selection { display:flex; align-items:center; gap:8px; margin:-2px 0 12px; }
.sb-editor__selection[hidden] { display:none; }
.sb-editor__selection-name { min-width:0; flex:1; overflow:hidden; color:var(--sb-ink); font-size:14px; font-weight:800; text-overflow:ellipsis; white-space:nowrap; }
.sb-editor__selection-tools { display:flex; gap:4px; }
.sb-editor__selection-tools .sb-editor__icon-button { width:34px; height:34px; flex-basis:34px; border:1px solid #d7e0e9; background:#fff; color:#475569; }
.sb-editor__selection-tools .sb-editor__icon-button:hover { background:#f1f5f9; color:#0f172a; }
.sb-editor__selection-tools [data-action="delete-selection"]:hover { border-color:#fca5a5; background:#fef2f2; color:#b91c1c; }
.sb-editor__fields:disabled { opacity:.42; }
.sb-editor__field span { display:block; margin-bottom:5px; color:#64748b; font-size:10px; font-weight:800; }
.sb-editor__field input, .sb-editor__field select, .sb-editor__field textarea { width:100%; min-height:40px; border:1px solid #d7e0e9; border-radius:9px; background:#fff; padding:9px 10px; color:var(--sb-ink); outline:none; }
.sb-editor__field textarea { min-height:112px; resize:vertical; line-height:1.45; }
.sb-editor__field.is-marker textarea { min-height:40px; resize:none; }
.sb-editor__field input:focus, .sb-editor__field select:focus, .sb-editor__field textarea:focus { border-color:#60a5fa; box-shadow:0 0 0 3px rgba(59,130,246,.12); }
.sb-editor__color-picker { display:grid; gap:10px; padding:10px; border:1px solid #d7e0e9; border-radius:10px; background:#fff; }
.sb-editor__color-section { display:grid; gap:6px; }
.sb-editor__color-section small { color:#94a3b8; font-size:8px; font-weight:900; letter-spacing:.1em; text-transform:uppercase; }
.sb-editor__color-list { display:flex; flex-wrap:wrap; gap:7px; }
.sb-editor__color { position:relative; width:28px; height:28px; flex:0 0 28px; border:2px solid #fff; border-radius:8px; background:var(--sb-color); box-shadow:0 0 0 1px #cbd5e1; transition:.14s ease; }
.sb-editor__color:hover { transform:scale(1.1); box-shadow:0 0 0 2px #93c5fd; }
.sb-editor__color.is-active { box-shadow:0 0 0 2px #2563eb,0 3px 8px rgba(37,99,235,.25); transform:scale(1.05); }
.sb-editor__color.is-active::after { content:"✓"; position:absolute; inset:0; display:grid; place-items:center; color:#fff; font-size:11px; font-weight:1000; text-shadow:0 1px 3px rgba(0,0,0,.8); }
.sb-editor__hint { margin:8px 0 0; color:#94a3b8; font-size:10px; line-height:1.45; }
.sb-editor__mobile-nav { display:none; }
.sb-editor__toast { position:absolute; z-index:12; top:62px; left:50%; max-width:min(90%,420px); transform:translateX(-50%); border:1px solid #cbd5e1; border-radius:999px; background:rgba(255,255,255,.96); padding:9px 14px; color:#334155; box-shadow:0 10px 30px rgba(15,23,42,.22); backdrop-filter:blur(10px); font-size:11px; font-weight:750; text-align:center; }
.sb-editor__toast[data-tone="success"] { border-color:#86efac; color:#166534; }
.sb-editor__toast[data-tone="error"] { border-color:#fca5a5; color:#991b1b; }
.sb-editor__notes-overlay { position:absolute; z-index:18; inset:0; display:flex; justify-content:flex-end; overflow:hidden; }
.sb-editor__notes-overlay[hidden] { display:none; }
.sb-editor__notes-backdrop { position:absolute; inset:0; width:100%; height:100%; border:0; border-radius:0; background:rgba(15,23,42,.44); padding:0; cursor:default; backdrop-filter:blur(2px); }
.sb-editor__notes-drawer { position:relative; width:min(430px,100%); height:100%; display:flex; flex-direction:column; border-left:1px solid #cbd5e1; background:#f8fafc; box-shadow:-22px 0 60px rgba(15,23,42,.25); animation:sb-notes-enter .2s ease-out; }
.sb-editor__notes-drawer > header { min-height:72px; flex:none; display:flex; align-items:center; justify-content:space-between; gap:20px; border-bottom:1px solid #e2e8f0; background:#fff; padding:14px 18px 14px 22px; }
.sb-editor__notes-drawer h2 { margin:0; font-size:21px; letter-spacing:-.03em; }
.sb-editor__notes-drawer header .sb-editor__icon-button { border:1px solid #e2e8f0; color:#64748b; }
.sb-editor__notes-drawer header .sb-editor__icon-button:hover { background:#f1f5f9; color:#0f172a; }
.sb-editor__notes-content { min-height:0; flex:1; display:flex; padding:20px; }
.sb-editor__notes { width:100%; min-height:100%; resize:none; border:1px solid #cbd5e1; border-radius:14px; background:#fff; padding:18px; color:var(--sb-ink); outline:none; box-shadow:0 3px 14px rgba(15,23,42,.05); font-size:15px; line-height:1.7; }
.sb-editor__notes::placeholder { color:#94a3b8; }
.sb-editor__notes:focus { border-color:#60a5fa; box-shadow:0 0 0 4px rgba(59,130,246,.12),0 8px 24px rgba(15,23,42,.08); }
.sb-editor__notes-drawer footer { min-height:52px; flex:none; display:flex; align-items:center; gap:8px; border-top:1px solid #e2e8f0; background:#fff; padding:12px 22px; color:#64748b; font-size:10px; font-weight:700; }
.sb-editor__notes-drawer footer i { width:8px; height:8px; border-radius:50%; background:#22c55e; box-shadow:0 0 0 3px #dcfce7; }
@keyframes sb-notes-enter { from { opacity:0; transform:translateX(24px); } to { opacity:1; transform:translateX(0); } }
.sb-editor__help { width:min(820px,calc(100% - 32px)); max-height:calc(100% - 32px); margin:auto; overflow:auto; border:0; border-radius:20px; padding:0; background:transparent; color:var(--sb-ink); box-shadow:0 30px 90px rgba(15,23,42,.42); }
.sb-editor__help::backdrop { background:rgba(15,23,42,.68); backdrop-filter:blur(4px); }
.sb-editor__help-card { border:1px solid #dbe3ec; border-radius:20px; background:#fff; padding:24px; }
.sb-editor__help-card > header { display:flex; align-items:flex-start; justify-content:space-between; gap:20px; }
.sb-editor__help-card header .sb-editor__icon-button { border:1px solid #e2e8f0; color:#64748b; }
.sb-editor__help-card header .sb-editor__icon-button:hover { background:#f1f5f9; color:#0f172a; }
.sb-editor__help-eyebrow { display:block; margin-bottom:4px; color:#2563eb; font-size:9px; font-weight:900; letter-spacing:.14em; text-transform:uppercase; }
.sb-editor__help h2 { margin:0; font-size:24px; letter-spacing:-.035em; }
.sb-editor__help-intro { margin:9px 0 22px; color:#64748b; font-size:13px; line-height:1.55; }
.sb-editor__help-grid { display:grid; grid-template-columns:minmax(0,.9fr) minmax(320px,1.1fr); gap:24px; }
.sb-editor__help-animate { grid-column:1 / -1; border-top:1px solid #e2e8f0; padding-top:18px; }
.sb-editor__help h3 { margin:0 0 11px; color:#334155; font-size:11px; font-weight:900; letter-spacing:.12em; text-transform:uppercase; }
.sb-editor__help ul { display:grid; gap:10px; margin:0; padding-left:20px; color:#475569; font-size:12px; line-height:1.5; }
.sb-editor__help dl { display:grid; gap:6px; margin:0; }
.sb-editor__help dl > div { min-height:38px; display:flex; align-items:center; justify-content:space-between; gap:16px; border-bottom:1px solid #eef2f7; padding:4px 0; }
.sb-editor__help dt { flex:none; display:flex; align-items:center; gap:4px; }
.sb-editor__help dt b { color:#94a3b8; font-size:9px; }
.sb-editor__help kbd { min-width:25px; min-height:25px; display:inline-grid; place-items:center; border:1px solid #cbd5e1; border-bottom-width:2px; border-radius:6px; background:#f8fafc; padding:3px 6px; color:#334155; font:800 9px/1 ui-monospace,SFMono-Regular,Menlo,monospace; }
.sb-editor__help dd { margin:0; color:#475569; font-size:11px; text-align:right; }
.sb-editor__help [hidden] { display:none; }
/* A finger has no shortcuts: touch screens get the gestures instead. */
@media (pointer:fine) { .sb-editor__help-gestures { display:none; } }
@media (pointer:coarse) { .sb-editor__help-shortcuts { display:none; } }

@container (max-width:1024px) {
  .sb-editor__toolbar { gap:8px; padding:9px 10px; }
  .sb-editor__actions { gap:1px; padding-left:7px; }
  .sb-editor__icon-button { width:42px; height:42px; flex-basis:42px; }
  .sb-editor__body { display:block; position:relative; overflow:hidden; }
  .sb-editor__toolbox, .sb-editor__workspace, .sb-editor__inspector { display:none; width:100%; height:100%; max-height:none; border:0; }
  .sb-editor[data-mobile-panel="tools"] .sb-editor__toolbox { display:block; padding:18px 18px 90px; }
  .sb-editor[data-mobile-panel="board"] .sb-editor__workspace { display:flex; padding:16px 12px 86px; }
  .sb-editor[data-mobile-panel="inspector"] .sb-editor__inspector { display:block; padding:18px 18px 90px; }
  .sb-editor__tool-grid { grid-template-columns:repeat(auto-fill,minmax(44px,50px)); gap:10px; }
  .sb-editor__group[data-group="objects"] .sb-editor__tool-grid, .sb-editor__group[data-group="equipment"] .sb-editor__tool-grid, .sb-editor__group[data-group="annotations"] .sb-editor__tool-grid, .sb-editor__group[data-group="generic-equipment"] .sb-editor__tool-grid { grid-template-columns:repeat(auto-fill,minmax(58px,66px)); }
  .sb-editor__tool-list { grid-template-columns:repeat(auto-fill,minmax(145px,190px)); gap:8px; }
  .sb-editor__tool-grid:has(> .sb-editor__tool:nth-child(6):last-child) { grid-template-columns:repeat(6,minmax(40px,50px)); gap:8px; }
  .sb-editor__tool-grid .sb-editor__tool { min-height:48px; aspect-ratio:auto; }
  .sb-editor__tool-list .sb-editor__tool { min-height:44px; }
  .sb-editor__tool[data-group="objects"] .sb-editor__tool-label, .sb-editor__tool[data-group="equipment"] .sb-editor__tool-label { font-size:11px; }
  .sb-editor__mobile-nav { position:absolute; z-index:10; right:12px; bottom:10px; left:12px; display:grid; grid-template-columns:repeat(3,1fr); gap:4px; border:1px solid rgba(203,213,225,.9); border-radius:16px; background:rgba(255,255,255,.95); padding:5px; box-shadow:0 12px 38px rgba(15,23,42,.25); backdrop-filter:blur(12px); }
  .sb-editor__mobile-nav button { position:relative; min-height:49px; display:flex; align-items:center; justify-content:center; gap:7px; border:0; border-radius:11px; background:transparent; color:#64748b; font-size:11px; font-weight:800; }
  .sb-editor__mobile-nav button.is-active { background:#dbeafe; color:#1d4ed8; }
  .sb-editor__mobile-nav button i { position:absolute; top:7px; right:calc(50% - 30px); width:7px; height:7px; display:none; border:2px solid #fff; border-radius:50%; background:#2563eb; }
  .sb-editor[data-has-selection="true"] .sb-editor__mobile-nav [data-panel="inspector"] i { display:block; }
  /* Above the panel tabs, where it covers neither the step title nor the court's top. */
  .sb-editor__toast { top:auto; bottom:78px; }
  .sb-editor__selection-tools .sb-editor__icon-button { width:42px; height:42px; flex-basis:42px; }
}

@container (max-width:680px) {
  .sb-editor { border-radius:12px; }
  .sb-editor__toolbar { min-height:0; flex-wrap:wrap; align-content:center; }
  .sb-editor__surfaces { order:5; width:100%; }
  .sb-editor__surface { flex:1; }
  .sb-editor__toolbar-spacer { display:none; }
  .sb-editor__notes-button { width:42px; min-width:42px; padding:0; justify-content:center; }
  .sb-editor__notes-button span { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
  .sb-editor__notes-button { margin-left:auto; }
  .sb-editor__workspace { justify-content:flex-start; }
  .sb-editor__board-frame { --sb-board-frame-chrome:12px; padding:5px; border-radius:11px; }
  .sb-editor__board-frame { --sb-board-min-height:190px; }
  .sb-editor__help { width:calc(100% - 16px); max-height:calc(100% - 16px); border-radius:16px; }
  .sb-editor__help-card { padding:18px 15px; border-radius:16px; }
  .sb-editor__help-grid { grid-template-columns:1fr; gap:22px; }
  .sb-editor__help-shortcuts, .sb-editor__help-gestures { order:1; }
  .sb-editor__help-animate { padding-top:0; border-top:0; }
  .sb-editor__help h2 { font-size:21px; }
  .sb-editor__notes-drawer { width:100%; border-left:0; }
  .sb-editor__notes-drawer > header { min-height:64px; padding:11px 12px 11px 18px; }
  .sb-editor__notes-content { padding:12px; }
  .sb-editor__notes { border-radius:12px; padding:15px; font-size:16px; }
  .sb-editor__notes-drawer footer { padding:11px 17px; }
}

@container (max-width:460px) {
  .sb-editor__toolbar { gap:5px; padding:8px; }
  .sb-editor__actions { padding-left:4px; }
  .sb-editor__icon-button { width:38px; height:38px; flex-basis:38px; }
  .sb-editor__notes-button { width:38px; min-width:38px; height:38px; min-height:38px; }
  .sb-editor__save { width:38px; padding:0; justify-content:center; }
  .sb-editor__save span { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
  .sb-editor__mobile-nav { right:8px; bottom:8px; left:8px; }
  .sb-editor__mobile-nav button { gap:5px; font-size:10px; }
  .sb-editor__tool-list { grid-template-columns:repeat(auto-fill,minmax(132px,1fr)); }
  .sb-editor__help dl > div { align-items:flex-start; flex-direction:column; gap:5px; padding:7px 0; }
  .sb-editor__help dd { text-align:left; }
}

@media (pointer:coarse) {
  .sb-editor__tool:hover, .sb-editor__save:hover { transform:none; }
  .sb-editor__color { width:34px; height:34px; flex-basis:34px; }
}
@container (max-width:680px) {
  .sb-editor__preview-button { width:42px; min-width:42px; padding:0; justify-content:center; }
  .sb-editor__preview-button span { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
}
.sb-editor[data-sequence] .sb-editor__workspace { --sb-board-reserved:142px; }
.sb-editor__steps { width:min(100%,920px); flex:none; margin-top:12px; }
.sb-editor__step-bar { display:flex; align-items:center; gap:8px; margin-bottom:8px; }
.sb-editor__step-nav, .sb-editor__step-toggle, .sb-editor__step-heading { display:none; }
.sb-editor__step-position { flex:none; color:#334155; font-size:12px; font-weight:900; font-variant-numeric:tabular-nums; }
.sb-editor__step-caption { min-width:0; flex:1; height:34px; border:1px solid #d7e0e9; border-radius:9px; background:#fff; padding:6px 10px; color:var(--sb-ink); font-size:12px; outline:none; }
.sb-editor__step-caption:focus { border-color:#60a5fa; box-shadow:0 0 0 3px rgba(59,130,246,.12); }
.sb-editor__step-tools { display:flex; gap:1px; }
.sb-editor__step-tools .sb-editor__icon-button { width:34px; height:34px; flex-basis:34px; }
.sb-editor__step-list { display:flex; gap:8px; margin:0; padding:2px 2px 6px; overflow-x:auto; list-style:none; scroll-snap-type:x proximity; }
.sb-editor__step-list > li { flex:none; display:flex; scroll-snap-align:start; }
.sb-editor__step, .sb-editor__step-add { position:relative; width:auto; display:flex; flex-direction:column; overflow:hidden; border:2px solid transparent; border-radius:10px; background:#fff; padding:0; box-shadow:0 0 0 1px #d7e0e9; cursor:pointer; transition:.15s ease; }
.sb-editor__step:hover { box-shadow:0 0 0 1px #93c5fd,0 4px 12px rgba(15,23,42,.12); }
.sb-editor__step.is-active { border-color:#2563eb; box-shadow:0 4px 14px rgba(37,99,235,.25); }
.sb-editor__step.is-playing { border-color:#f97316; }
.sb-editor__step { width:112px; }
.sb-editor__step-image { position:relative; display:block; width:100%; max-height:72px; aspect-ratio:var(--sb-surface-ratio); background:#eef2f6; }
.sb-editor__step-image img { width:100%; height:100%; display:block; object-fit:contain; }
.sb-editor__step-number { position:absolute; top:4px; left:4px; min-width:18px; height:18px; display:grid; place-items:center; border-radius:999px; background:#0f172a; padding:0 5px; color:#fff; font-size:10px; font-weight:900; }
.sb-editor__step.is-active .sb-editor__step-number { background:#2563eb; }
.sb-editor__step-name { position:relative; display:block; width:0; min-width:100%; height:20px; overflow:hidden; padding:3px 6px; color:#334155; font-size:10px; font-weight:750; line-height:14px; text-align:left; text-overflow:ellipsis; white-space:nowrap; }
.sb-editor__step-caption[hidden] { display:none; }
.sb-editor__step-list > li { position:relative; }
.sb-editor__step-list .sb-editor__step-caption { position:absolute; z-index:1; right:2px; bottom:2px; left:2px; width:auto; height:24px; border-color:#60a5fa; border-radius:7px; padding:2px 6px; font-size:11px; box-shadow:0 0 0 3px rgba(59,130,246,.15); }
.sb-editor__step.is-active .sb-editor__step-name { padding-right:20px; cursor:text; }
.sb-editor__step.is-active .sb-editor__step-name::after { content:"✎"; position:absolute; top:2px; right:6px; color:#2563eb; font-size:11px; }
.sb-editor__step-add { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; width:84px; align-self:stretch; padding:6px; border:2px dashed #93c5fd; background:#eff6ff; box-shadow:none; color:#1d4ed8; font-size:11px; font-weight:800; line-height:1.2; text-align:center; }
.sb-editor__step-add span { font-size:11px; }
.sb-editor__step-add svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; }
.sb-editor__step-add:hover { background:#dbeafe; }
.sb-editor__step-add:disabled { opacity:.45; cursor:not-allowed; }
@container sb-editor (max-width:680px) {
  .sb-editor[data-sequence] .sb-editor__workspace { --sb-board-reserved:108px; }
  .sb-editor[data-sequence][data-steps-open] .sb-editor__workspace { --sb-board-reserved:216px; }
  .sb-editor[data-sequence] .sb-editor__step-heading:not([hidden]) { display:block; flex:none; width:100%; height:36px; margin-bottom:8px; border:1px dashed #cbd5e1; border-radius:10px; background:transparent; padding:0 10px; color:var(--sb-ink); font-size:16px; font-weight:650; outline:none; transition:.15s ease; }
  .sb-editor__step.is-active .sb-editor__step-name { padding-right:6px; }
  .sb-editor__step.is-active .sb-editor__step-name::after { display:none; }
  .sb-editor__step-heading::placeholder { color:#94a3b8; font-weight:500; }
  .sb-editor__step-heading:hover { border-color:#94a3b8; }
  .sb-editor__step-heading:focus { border-style:solid; border-color:#60a5fa; background:#fff; box-shadow:0 0 0 3px rgba(59,130,246,.12); }
  .sb-editor:not([data-steps-open]) .sb-editor__step-bar { margin-bottom:0; border:1px solid #d7e0e9; border-radius:12px; background:#fff; padding:4px; }
  .sb-editor:not([data-steps-open]) .sb-editor__step-tools, .sb-editor:not([data-steps-open]) .sb-editor__step-list { display:none; }
  .sb-editor .sb-editor__step-list .sb-editor__step-caption { height:28px; font-size:16px; }
  .sb-editor[data-steps-open] .sb-editor__step-nav { display:none; }
  .sb-editor:not([data-steps-open]) .sb-editor__step-position { flex:1; text-align:center; }
  .sb-editor:not([data-steps-open]) .sb-editor__step-bar { flex-wrap:nowrap; }
  .sb-editor__step-nav, .sb-editor__step-toggle { display:grid; width:40px; height:40px; flex:0 0 40px; color:#334155; }
  .sb-editor__step-nav:hover, .sb-editor__step-toggle:hover { background:#f1f5f9; color:#0f172a; }
  .sb-editor__step-toggle { border:1px solid #d7e0e9; }
  .sb-editor__step-toggle[aria-expanded="true"] { border-color:#2563eb; background:#eff6ff; color:#1d4ed8; }

  .sb-editor__step-bar { flex-wrap:wrap; row-gap:6px; }
  .sb-editor__step-tools { margin-left:auto; }
  .sb-editor__step-caption { order:1; flex:1 0 100%; height:40px; font-size:16px; }
  .sb-editor__step-tools .sb-editor__icon-button { width:40px; height:40px; flex-basis:40px; }
  .sb-editor__step { width:100px; }
  .sb-editor__step-image { max-height:64px; }
  .sb-editor__step-add { width:78px; }
  .sb-editor[data-sequence] .sb-editor__workspace { justify-content:safe center; padding-bottom:78px; }
  .sb-editor__step-list { padding-bottom:4px; }
}
/* Tablets and wider: the steps make a column beside the board, which keeps all the height. */
@container sb-editor (min-width:681px) {
  .sb-editor[data-sequence] .sb-editor__workspace { --sb-board-reserved:0px; display:grid; grid-template-columns:188px minmax(0,1fr); grid-template-rows:minmax(0,1fr); gap:16px; align-items:center; justify-items:center; padding:14px 18px 14px 14px; overflow:hidden; }
  .sb-editor[data-sequence] .sb-editor__board-frame { grid-column:2; grid-row:1; }
  .sb-editor__steps { grid-column:1; grid-row:1; align-self:stretch; justify-self:stretch; width:auto; min-height:0; display:flex; flex-direction:column; margin:0; border:1px solid var(--sb-line); border-radius:13px; background:rgba(248,250,252,.82); padding:9px; box-shadow:0 6px 18px rgba(15,23,42,.06); }
  .sb-editor__steps[hidden] { display:none; }
  .sb-editor__step-bar { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:7px 4px; margin-bottom:9px; }
  .sb-editor__step-position { align-self:center; padding-left:2px; overflow:hidden; color:#64748b; font-size:10px; font-weight:900; letter-spacing:.04em; text-overflow:ellipsis; text-transform:uppercase; white-space:nowrap; }
  .sb-editor__step-tools .sb-editor__icon-button { width:24px; height:24px; flex-basis:24px; border-radius:6px; color:#64748b; }
  .sb-editor__step-tools .sb-editor__icon-button:hover { background:#e2e8f0; color:#0f172a; }
  .sb-editor__step-tools .sb-editor__icon-button svg { width:16px; height:16px; }
  .sb-editor__step-tools [data-step-action="earlier"] svg, .sb-editor__step-tools [data-step-action="later"] svg { transform:rotate(90deg); }
  .sb-editor__step-caption { grid-column:1 / -1; height:32px; padding:5px 8px; font-size:11px; }
  .sb-editor__step-list { min-height:0; flex:1; flex-direction:column; gap:7px; margin:0 -4px; padding:2px 4px 4px; overflow:hidden auto; scroll-snap-type:y proximity; scrollbar-width:thin; }
  .sb-editor__step { width:100%; }
  .sb-editor__step-image { max-height:118px; }
  .sb-editor__step-add { width:100%; height:auto; min-height:40px; flex-direction:row; gap:6px; }
  .sb-editor__step-add svg { width:16px; height:16px; }
}
/* Phones and tablets: playing one step from the inspector would hide the board, so it is played from beside the zoom. */
@container sb-editor (max-width:1024px) {
  .sb-editor .sb-canvas__viewport-controls .sb-editor__step-play:not([hidden]) { display:grid; margin-right:3px; border-radius:6px; background:#f97316; color:#fff; }
  .sb-editor .sb-canvas__viewport-controls .sb-editor__step-play:hover { background:#ea580c; color:#fff; }
  .sb-editor__step-play svg { width:16px; height:16px; fill:none; stroke:currentColor; }
  .sb-editor[data-previewing="true"] .sb-canvas__viewport-controls .sb-editor__step-play { display:none; }
}
/* Tablets: the board panel is one of three, and the bottom navigation needs room. */
@container sb-editor (min-width:681px) and (max-width:1024px) {
  .sb-editor[data-sequence]:not([data-mobile-panel="board"]) .sb-editor__workspace { display:none; }
  .sb-editor[data-sequence] .sb-editor__workspace { grid-template-columns:168px minmax(0,1fr); gap:14px; padding:14px 14px 86px 12px; }
  .sb-editor__step-position, .sb-editor__step-tools { grid-column:1 / -1; }
  .sb-editor__step-tools { justify-content:space-between; }
  .sb-editor__step-tools .sb-editor__icon-button { width:34px; height:34px; flex-basis:34px; }
  .sb-editor__step-list .sb-editor__step-caption { height:28px; font-size:16px; }
}
`;

export function mountEditorStyles(): void {
  if (document.getElementById('sportsboard-editor-styles')) return;
  const style = document.createElement('style');
  style.id = 'sportsboard-editor-styles';
  style.textContent = EDITOR_STYLES;
  document.head.append(style);
}
