import { orderedCycleEvents, cycleHostSequence } from '../shared/history-order';
import type { JournalMutationReader } from './useBookClubData';
import { NativeDialog } from './NativeDialog';
import { PaginationControls } from './PaginationControls';
import { catalogIndex } from '../shared/catalog-index';
import { HistoryEvidence } from './HistoryEvidence';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpDown, ArrowRight, History, Pencil, Trash2 } from 'lucide-react';
import { api } from './api';
import { formatCount } from '../shared/format';
import type { JournalMutationResult, Session, HistoryAudit, Catalog, Cycle, Movie, Viewer } from '../shared/types';
import { Action, dateLabel, eventDateLabel, Empty, SessionCard } from './components';
export const HISTORY_CYCLES_PER_PAGE = 10;
export function HistoryScreen({catalog,viewer,onChanged,readJournalMutation = operation=>operation(),oldestFirst = false,onSortChange,active = true}: {oldestFirst?: boolean; onSortChange?: (value: boolean) => void; catalog: Catalog; viewer: Viewer | null; onChanged: (result: JournalMutationResult) => void;readJournalMutation?:JournalMutationReader; active?: boolean}) {
  const [host,setHost] = useState('all');
  const [query,setQuery] = useState('');
  const [page,setPage] = useState(1), [jump,setJump] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const titleQuery = query.toLowerCase();
  const matchesFilm = (movie: Movie) => movie.title.toLowerCase().includes(titleQuery);
  const visible = catalog.sessions.filter(s => !s.deleted_at && (host === 'all' || (host === 'classics' ? s.kind === 'classics' : s.host_member_id === host)) && (!titleQuery || s.movies.some(matchesFilm)));
  const cycles = catalog.cycles.filter(c => visible.some(s => s.cycle_id === c.id)).sort((a,b) => (b.ordinal-a.ordinal || a.id.localeCompare(b.id)) * (oldestFirst ? -1 : 1));
  const pageCount = Math.max(1,Math.ceil(cycles.length / HISTORY_CYCLES_PER_PAGE));
  const currentPage = Math.min(page,pageCount);
  const [firstCycle,...laterCycles] = cycles.slice((currentPage-1)*HISTORY_CYCLES_PER_PAGE,currentPage*HISTORY_CYCLES_PER_PAGE);
  const ungrouped = currentPage === pageCount ? visible.filter(s=>!s.cycle_id) : [];
  if (oldestFirst) ungrouped.reverse();
  const resetPage = () => { setPage(1); setJump(null); };
  const preserveSearchOnClick = (event: MouseEvent<HTMLDivElement>) => {
    // Keep filtered pages navigable and result links under the pointer until their click runs.
    if (event.button === 0 && titleQuery && document.activeElement === search.current && event.target instanceof Element && event.target.closest('.history-pagination button, .history-event a')) event.preventDefault();
  };
  useEffect(() => {
    if (jump) { document.getElementById(`cycle-${jump}`)?.scrollIntoView(); setJump(null); }
  },[jump,currentPage]);
  useEffect(() => {
    // Hiding History during film inspection can move focus without a React blur event.
    if (!active && query) { setQuery(''); setPage(1); setJump(null); }
  },[active,query]);
  const pagination = cycles.length > 0 && <div className="button-set history-pagination pagination-controls" role="group" aria-label="History pagination"><PaginationControls page={currentPage} pages={pageCount} onPage={setPage}>
    {titleQuery ? <>Page {formatCount(currentPage)} of {formatCount(pageCount)} · {formatCount(cycles.length)} {cycles.length === 1 ? 'cycle' : 'cycles'}</> : undefined}
  </PaginationControls></div>;
  const eventGrid = (sessions: Session[]) => <div className="history-grid">{sessions.map(session => <HistoryEvent key={session.id} session={session} viewer={viewer} catalog={catalog} onChanged={onChanged} readJournalMutation={readJournalMutation} showFilm={titleQuery ? matchesFilm : undefined} />)}</div>;
  const cycleContent = (cycle: Cycle) => {
    const turns = cycleHostSequence(catalog,cycle.id);
    return <><p className="meta history-cycle-context"><span>Cycle starting: {dateLabel(cycle.rough_date)}</span><span className="history-cycle-order" aria-label={`Recorded turn order: ${turns.map(turn=>turn.label).join(', ')}`}>{turns.map((turn,i) => <span className="history-cycle-turn" key={turn.id}>{i > 0 && <ArrowRight size={14} aria-hidden="true" />}{turn.label}{!turn.positionKnown && ' (position unknown)'}</span>)}</span></p>
    {eventGrid(orderedCycleEvents(visible.filter(s=>s.cycle_id===cycle.id),oldestFirst))}</>;
  };
  const empty = titleQuery ? <div role="status"><Empty title="No matching films">Try another title.</Empty></div>
    : catalog.sessions.length ? <Empty title="No events for this host">Choose another host or All hosts.</Empty>
    : <Empty title="No events yet">Create an event to begin your journal.</Empty>;
  return <div className="stack history-archive" onMouseDown={preserveSearchOnClick}>
    <div className="archive-tools"><label className="input-label">Cycle<select className="field__input" defaultValue="" onChange={e => { const index = cycles.findIndex(c => c.id === e.target.value); if (index >= 0) { setPage(Math.floor(index / HISTORY_CYCLES_PER_PAGE) + 1); setJump(e.target.value); } e.target.value = ''; }}><option value="">Choose cycle</option>{cycles.map(c => <option key={c.id} value={c.id}>{c.title || `Cycle ${c.ordinal}`}</option>)}</select></label><label className="input-label">Host<select className="field__input" value={host} onChange={e => { setHost(e.target.value); resetPage(); }}><option value="all">All hosts</option>{catalog.members.map(m => <option key={m.id} value={m.id}>{m.display_name.toUpperCase()}</option>)}<option value="classics">CLSC</option></select></label></div>
    {pagination}
    <section className="stack" id={firstCycle ? `cycle-${firstCycle.id}` : undefined}>
      <div className="section-title history-cycle-heading">
        {firstCycle ? <h2>{firstCycle.title || `Cycle ${firstCycle.ordinal}`}</h2> : ungrouped.length > 0 && <h2>Ungrouped events</h2>}
        <div className="history-title-tools">
          <input ref={search} className="field__input" type="search" aria-label="Filter History by film title" placeholder="Film title" value={query}
            onFocus={resetPage} onChange={event=>{setQuery(event.target.value);resetPage();}} onBlur={()=>{if (query) {setQuery('');resetPage();}}} />
          <Action icon={ArrowUpDown} aria-label={`Re-sort History ${oldestFirst ? 'newest' : 'oldest'} first`} title={`Re-sort History ${oldestFirst ? 'newest' : 'oldest'} first`} onClick={()=>{onSortChange?.(!oldestFirst);resetPage();}}>Re-sort</Action>
        </div>
      </div>
      {firstCycle ? cycleContent(firstCycle) : ungrouped.length > 0 ? eventGrid(ungrouped) : empty}
    </section>
    {laterCycles.map(cycle=><section className="stack" key={cycle.id} id={`cycle-${cycle.id}`}><div className="section-title"><h2>{cycle.title || `Cycle ${cycle.ordinal}`}</h2></div>{cycleContent(cycle)}</section>)}
    {pagination}
    {firstCycle && ungrouped.length > 0 && <section className="stack"><div className="section-title"><h2>Ungrouped events</h2></div>{eventGrid(ungrouped)}</section>}
  </div>;
}

function HistoryEvent({session,catalog,viewer,onChanged,showFilm,readJournalMutation = operation=>operation()}: {session: Session; catalog: Catalog; viewer: Viewer | null; onChanged: (result: JournalMutationResult) => void;showFilm?: (movie: Movie) => boolean;readJournalMutation?:JournalMutationReader}) {
  const admin = viewer?.role === 'admin';
  const canEdit = admin || Boolean(viewer && session.kind === 'hosted' && session.host_member_id === viewer.id);
  const canAudit = admin && session.has_audit === true;
  const [deleting,setDeleting] = useState(false);
  const active = useRef(false);
  const [auditOpen,setAuditOpen] = useState(false);
  const [audit,setAudit] = useState<HistoryAudit[] | null>(null), [error,setError] = useState(''), [busy,setBusy] = useState(false);
  const run = async (work: () => Promise<void>) => { if (active.current) return; active.current=true; setBusy(true); setError(''); try { await work(); } catch(e) { setError(e instanceof Error ? e.message : 'Action failed.'); } finally { active.current=false; setBusy(false); } };
  return <div className="stack history-event"><SessionCard variant="history" session={session} members={catalog.members} showFilm={showFilm} actions={<>{canEdit && <a className="button button--icon" data-variant="secondary" href={`#/event/${session.id}`} aria-label="Edit event" title="Edit event"><Pencil size={18} aria-hidden="true" /></a>}{canAudit && <Action aria-label="Audit event" title="Audit event" icon={History} variant="tertiary" aria-expanded={auditOpen} aria-controls={`audit-${session.id}`} disabled={busy && !auditOpen} onClick={() => { setAuditOpen(!auditOpen); if (!auditOpen && !audit) void run(async () => setAudit(await api.audit(session.id))); }} />}{admin && <Action aria-label="Delete event" title="Delete event" icon={Trash2} variant="danger" disabled={busy} onClick={() => setDeleting(true)} />}</>} />
    {deleting && <NativeDialog heading="Remove event from History" id={`delete-${session.id}`} busy={busy} onClose={()=>setDeleting(false)}>
      <p>{session.kind === 'classics' ? 'Classics week' : 'Hosted event'} · {eventDateLabel(session)} · {session.movies.map(movie=>movie.title).join(', ')}</p>
      <p>Remove this event from History? An administrator can restore it. Rotation will remain unchanged.</p>
      {error && <p role="alert" className="error-message">{error}</p>}
      <div className="button-set"><Action disabled={busy} onClick={()=>setDeleting(false)}>Cancel</Action><Action icon={Trash2} variant="danger" disabled={busy} onClick={()=>void run(async()=>{const result=await readJournalMutation(()=>api.deleteSession(session.id));setDeleting(false);onChanged(result);})}>{busy ? 'Removing…' : 'Remove event'}</Action></div>
    </NativeDialog>}
    {canAudit && auditOpen && <section id={`audit-${session.id}`} className="audit-inline stack" aria-label="Event audit"><h3>Changes to this event</h3>{audit && !audit.length && <p className="meta">No application changes recorded. Legacy imports predate this audit trail.</p>}{audit?.map(row => {
      return <div className="source-record" key={row.id}><p>{row.action.replaceAll('_',' ')} · {catalogIndex(catalog).memberById.get(row.actor_member_id ?? '')?.display_name.toUpperCase() ?? 'LOCAL DEMO'}</p><p className="meta">{new Date(row.occurred_at).toLocaleString('en-AU')}</p><HistoryEvidence json={row.changes_json} catalog={catalog} /></div>;
    })}</section>}{!deleting && error && <p className="error-message" role="alert">{error}</p>}</div>;
}
