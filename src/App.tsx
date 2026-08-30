import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Route, Switch, useLocation } from 'wouter';
import {
  ArrowLeft, ArrowRight, BarChart3, BookOpen, Brain, CalendarDays, Check, ChevronDown,
  ChevronRight, CircleHelp, Clock3, LayoutDashboard, LibraryBig, Menu, Plus,
  Search, Settings2, Sparkles, Trash2, X, Zap,
} from 'lucide-react';

type Subject = { id: string; title: string; color: string; createdAt: string };
type Chapter = { id: string; subjectId: string; title: string };
type Topic = { id: string; chapterId: string; title: string; confidence: number | null; nextReview: string | null; lastReviewed: string | null };
type StudyData = { subjects: Subject[]; chapters: Chapter[]; topics: Topic[] };
type ModalState = { kind: 'subject' | 'chapter' | 'topic'; parentId?: string } | null;

const intervals = [1, 2, 3, 5, 7, 10, 14, 21, 30, 60];
const confidenceGuide = [
  ['1', 'No idea', 'No idea'],
  ['2', 'Recognize, cannot explain', 'I recognize the topic but can’t explain it'],
  ['3', 'A few things', 'I remember a few things'],
  ['4', 'Understand when reading', 'I understand it when reading but struggle to recall'],
  ['5', 'Explain the basics', 'I can explain the basics but make many mistakes'],
  ['6', 'Mostly explainable', 'I can explain most of it, with some gaps'],
  ['7', 'Fairly strong recall', 'I can recall and explain it fairly well'],
  ['8', 'Confident recall', 'I can recall it confidently with minor mistakes'],
  ['9', 'Accurate recall', 'I can recall it accurately without notes'],
  ['10', 'Teach and apply', 'I can teach it and apply it to problems'],
];
const colors = ['#2f716b', '#e6785c', '#d59c38', '#6676a4', '#8d668f', '#527b80'];

const localDateKey = (date: Date) => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0'),
].join('-');
const isoToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return localDateKey(d);
};
const datePlus = (days: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return localDateKey(d);
};
const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`)) : 'Not scheduled';
const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const seedData: StudyData = {
  subjects: [
    { id: 'biology', title: 'Biology', color: '#2f716b', createdAt: '2025-01-11' },
    { id: 'world-history', title: 'World History', color: '#e6785c', createdAt: '2025-01-12' },
    { id: 'statistics', title: 'Statistics', color: '#6676a4', createdAt: '2025-01-14' },
  ],
  chapters: [
    { id: 'bio-cell', subjectId: 'biology', title: 'Cellular foundations' },
    { id: 'bio-genetics', subjectId: 'biology', title: 'Genetics & inheritance' },
    { id: 'hist-renaissance', subjectId: 'world-history', title: 'The Renaissance' },
    { id: 'stats-probability', subjectId: 'statistics', title: 'Probability' },
  ],
  topics: [
    { id: 't-membranes', chapterId: 'bio-cell', title: 'Cell membrane transport', confidence: 4, nextReview: isoToday(), lastReviewed: datePlus(-3) },
    { id: 't-mito', chapterId: 'bio-cell', title: 'Mitochondria & ATP', confidence: 7, nextReview: datePlus(2), lastReviewed: datePlus(-5) },
    { id: 't-dna', chapterId: 'bio-genetics', title: 'DNA replication', confidence: 6, nextReview: datePlus(1), lastReviewed: datePlus(-4) },
    { id: 't-punnett', chapterId: 'bio-genetics', title: 'Punnett squares', confidence: 3, nextReview: datePlus(4), lastReviewed: datePlus(-2) },
    { id: 't-perspective', chapterId: 'hist-renaissance', title: 'Renaissance humanism', confidence: 8, nextReview: datePlus(7), lastReviewed: datePlus(-7) },
    { id: 't-medici', chapterId: 'hist-renaissance', title: 'The Medici network', confidence: null, nextReview: null, lastReviewed: null },
    { id: 't-bayes', chapterId: 'stats-probability', title: 'Bayes theorem', confidence: 5, nextReview: isoToday(), lastReviewed: datePlus(-6) },
    { id: 't-distributions', chapterId: 'stats-probability', title: 'Probability distributions', confidence: 9, nextReview: datePlus(14), lastReviewed: datePlus(-1) },
  ],
};

function useStudyData() {
  const [data, setData] = useState<StudyData>(() => {
    try {
      const saved = localStorage.getItem('quietly-study-data');
      return saved ? JSON.parse(saved) : seedData;
    } catch { return seedData; }
  });
  useEffect(() => localStorage.setItem('quietly-study-data', JSON.stringify(data)), [data]);
  const updateTopic = (id: string, patch: Partial<Topic>) => setData((current) => ({ ...current, topics: current.topics.map((t) => t.id === id ? { ...t, ...patch } : t) }));
  const addSubject = (title: string) => setData((current) => ({ ...current, subjects: [...current.subjects, { id: uid('subject'), title, color: colors[current.subjects.length % colors.length], createdAt: isoToday() }] }));
  const addChapter = (subjectId: string, title: string) => setData((current) => ({ ...current, chapters: [...current.chapters, { id: uid('chapter'), subjectId, title }] }));
  const addTopic = (chapterId: string, title: string) => setData((current) => ({ ...current, topics: [...current.topics, { id: uid('topic'), chapterId, title, confidence: null, nextReview: null, lastReviewed: null }] }));
  const deleteSubject = (id: string) => setData((current) => {
    const chapterIds = current.chapters.filter((c) => c.subjectId === id).map((c) => c.id);
    return { subjects: current.subjects.filter((s) => s.id !== id), chapters: current.chapters.filter((c) => c.subjectId !== id), topics: current.topics.filter((t) => !chapterIds.includes(t.chapterId)) };
  });
  const deleteChapter = (id: string) => setData((current) => ({ ...current, chapters: current.chapters.filter((c) => c.id !== id), topics: current.topics.filter((t) => t.chapterId !== id) }));
  const deleteTopic = (id: string) => setData((current) => ({ ...current, topics: current.topics.filter((t) => t.id !== id) }));
  return { data, updateTopic, addSubject, addChapter, addTopic, deleteSubject, deleteChapter, deleteTopic };
}

function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = [
    { href: '/', label: 'Today', icon: LayoutDashboard },
    { href: '/library', label: 'Library', icon: LibraryBig },
     { href: '/calendar', label: 'Calendar', icon: CalendarDays },
     { href: '/statistics', label: 'Statistics', icon: BarChart3 },
    { href: '/guide', label: 'The method', icon: CircleHelp },
  ];
  return <div className="min-h-[100dvh] md:flex">
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-[260px] flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--card)/.94)] px-5 py-6 backdrop-blur transition-transform md:static md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between px-2">
        <Link href="/" className="flex items-center gap-3" data-testid="link-brand">
          <span className="grid h-9 w-9 place-items-center rounded-[13px] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"><Brain size={19} strokeWidth={2.2} /></span>
          <span><span className="block font-display text-[20px] leading-none">Recall</span><span className="mt-1 block font-mono-app text-[9px] uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]">a gentle study loop</span></span>
        </Link>
        <button className="rounded-lg p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu" data-testid="button-close-menu"><X size={18} /></button>
      </div>
      <div className="mt-12 px-2 font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--muted-foreground))]">Your desk</div>
      <nav className="mt-3 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-[14px] font-semibold transition-colors ${location === href ? 'bg-[hsl(var(--primary)/.11)] text-[hsl(var(--primary))]' : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]'}`} data-testid={`link-nav-${label.toLowerCase().replaceAll(' ', '-')}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{href === '/' && <span className="ml-auto h-2 w-2 rounded-full bg-[hsl(var(--accent))]" />}</Link>)}
      </nav>
      <div className="mt-auto rounded-2xl bg-[hsl(var(--secondary)/.7)] p-4">
        <Sparkles size={17} className="text-[hsl(var(--accent))]" />
        <p className="mt-3 font-display text-[17px] leading-tight">Small returns, held over time.</p>
        <p className="mt-2 text-[11px] leading-relaxed text-[hsl(var(--muted-foreground))]">A little recall today makes tomorrow lighter.</p>
      </div>
      <div className="mt-5 flex items-center gap-2 px-2 text-[11px] text-[hsl(var(--muted-foreground))]"><Settings2 size={14} /><span>Saved on this device</span><span className="ml-auto h-2 w-2 rounded-full bg-[#5b9b78]" /></div>
    </aside>
    {mobileOpen && <button className="fixed inset-0 z-20 bg-[hsl(var(--foreground)/.2)] md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation" data-testid="button-overlay" />}
    <main className="min-w-0 flex-1">
      <header className="flex h-[72px] items-center justify-between border-b border-[hsl(var(--border)/.75)] px-5 md:px-10">
        <button className="rounded-xl p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu" data-testid="button-open-menu"><Menu size={20} /></button>
        <div className="hidden items-center gap-2 text-[11px] text-[hsl(var(--muted-foreground))] md:flex"><span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))]" />Local-first · private by design</div>
        <div className="ml-auto flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card)/.7)] px-3 py-2 text-[11px] text-[hsl(var(--muted-foreground))]"><Clock3 size={14} /><span>{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span></div>
      </header>
      <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">{children}</div>
    </main>
  </div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-9 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
    <div className="fade-up"><div className="font-mono-app text-[10px] uppercase tracking-[.22em] text-[hsl(var(--primary))]">{eyebrow}</div><h1 className="mt-3 font-display text-[42px] leading-[.98] tracking-[-.04em] text-balance md:text-[56px]">{title}</h1><p className="mt-4 max-w-[560px] text-[14px] leading-6 text-[hsl(var(--muted-foreground))]">{description}</p></div>
    {action && <div className="fade-up-delay">{action}</div>}
  </div>;
}

function PrimaryButton({ children, onClick, testId, type = 'button' }: { children: ReactNode; onClick?: () => void; testId: string; type?: 'button' | 'submit' }) {
  return <button type={type} onClick={onClick} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-[13px] font-semibold text-[hsl(var(--primary-foreground))] shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0" data-testid={testId}>{children}</button>;
}

function ModalForm({ modal, close, subjects, chapters, addSubject, addChapter, addTopic }: { modal: ModalState; close: () => void; subjects: Subject[]; chapters: Chapter[]; addSubject: (t: string) => void; addChapter: (s: string, t: string) => void; addTopic: (c: string, t: string) => void }) {
  const [title, setTitle] = useState('');
  const [parentId, setParentId] = useState('');
  useEffect(() => {
    setTitle('');
    setParentId(modal?.parentId ?? (modal?.kind === 'chapter' ? subjects[0]?.id : chapters[0]?.id) ?? '');
  }, [modal, subjects, chapters]);
  if (!modal) return null;
  const heading = modal.kind === 'subject' ? 'New subject' : modal.kind === 'chapter' ? 'New chapter' : 'New topic';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (modal.kind === 'subject') addSubject(title.trim());
    if (modal.kind === 'chapter' && parentId) addChapter(parentId, title.trim());
    if (modal.kind === 'topic' && parentId) addTopic(parentId, title.trim());
    close();
  };
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[hsl(var(--foreground)/.28)] p-5 backdrop-blur-sm"><form onSubmit={submit} className="paper-card w-full max-w-[450px] rounded-2xl border border-[hsl(var(--border))] p-6 fade-up" data-testid={`form-add-${modal.kind}`}><div className="flex items-start justify-between"><div><div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--primary))]">Add to library</div><h2 className="mt-2 font-display text-[29px]">{heading}</h2></div><button type="button" onClick={close} className="rounded-lg p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]" aria-label="Close form" data-testid="button-close-form"><X size={18} /></button></div><label className="mt-7 block text-[12px] font-semibold">Name<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background)/.6)] px-3.5 py-3 text-[14px] outline-none transition-colors focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary)/.13)]" placeholder={modal.kind === 'subject' ? 'e.g. Organic Chemistry' : modal.kind === 'chapter' ? 'e.g. Reaction mechanisms' : 'e.g. Nucleophilic substitution'} data-testid={`input-${modal.kind}-title`} /></label>{modal.kind !== 'subject' && <label className="mt-4 block text-[12px] font-semibold">{modal.kind === 'chapter' ? 'Subject' : 'Chapter'}<select value={parentId} onChange={(e) => setParentId(e.target.value)} className="mt-2 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background)/.6)] px-3.5 py-3 text-[14px] outline-none focus:border-[hsl(var(--primary))]" data-testid={`select-${modal.kind}-parent`}>{(modal.kind === 'chapter' ? subjects : chapters).map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>}<div className="mt-7 flex justify-end gap-2"><button type="button" onClick={close} className="rounded-xl px-4 py-2.5 text-[13px] font-semibold text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]" data-testid="button-cancel-form">Cancel</button><PrimaryButton type="submit" testId={`button-submit-${modal.kind}`}>Create <ArrowRight size={15} /></PrimaryButton></div></form></div>;
}

function ConfidenceDots({ confidence, onSelect, compact = false, topicId }: { confidence: number | null; onSelect?: (n: number) => void; compact?: boolean; topicId: string }) {
  return <div className={`flex ${compact ? 'gap-1' : 'gap-1.5'}`} role="radiogroup" aria-label="Confidence from 1 to 10">{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <button key={n} type="button" onClick={() => onSelect?.(n)} className={`${compact ? 'h-5 w-5 text-[9px]' : 'h-7 w-7 text-[10px]'} rounded-full font-mono-app transition-transform hover:-translate-y-0.5 ${confidence === n ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]' : n <= (confidence ?? 0) ? 'bg-[hsl(var(--primary)/.18)] text-[hsl(var(--primary))]' : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'}`} aria-label={`Confidence ${n}`} data-testid={`button-confidence-${topicId}-${n}`}>{n}</button>)}</div>;
}

function Today({ study }: { study: ReturnType<typeof useStudyData> }) {
  const { data, updateTopic } = study;
  const today = isoToday();
  const due = data.topics.filter((t) => t.nextReview && t.nextReview <= today);
  const scheduled = data.topics.filter((t) => t.nextReview);
  const studied = data.topics.filter((t) => t.lastReviewed === today).length;
  const progress = data.topics.length ? Math.round((data.topics.filter((t) => t.confidence !== null).length / data.topics.length) * 100) : 0;
  const lookup = (topic: Topic) => { const chapter = data.chapters.find((c) => c.id === topic.chapterId); return { chapter, subject: data.subjects.find((s) => s.id === chapter?.subjectId) }; };
  const complete = (topic: Topic) => { const confidence = topic.confidence ?? 4; updateTopic(topic.id, { lastReviewed: today, nextReview: datePlus(intervals[Math.max(0, Math.min(9, confidence - 1))]) }); };
  return <><PageHeading eyebrow="Today, your daily loop" title={due.length ? 'A little recall, then on with your day.' : 'Your desk is clear for now.'} description={due.length ? `${due.length} ${due.length === 1 ? 'topic is' : 'topics are'} ready for a gentle check-in. Start with the one that feels most useful.` : 'No reviews are due today. A quiet win — you can explore what is coming next.'} action={<Link href="/library" className="inline-flex items-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.6)] px-4 py-2.5 text-[13px] font-semibold hover:bg-[hsl(var(--muted))]" data-testid="link-open-library"><LibraryBig size={16} /> Browse library</Link>} />
    <div className="grid gap-4 md:grid-cols-[1.15fr_.85fr]">
      <section className="paper-card relative overflow-hidden rounded-2xl border border-[hsl(var(--border))] p-6 md:p-8 fade-up-delay"><div className="absolute -right-16 -top-20 h-52 w-52 rounded-full border-[26px] border-[hsl(var(--accent)/.13)]" /><div className="relative"><div className="flex items-center justify-between"><div><div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--muted-foreground))]">Today’s practice</div><div className="mt-2 flex items-end gap-2"><span className="font-display text-[56px] leading-none">{due.length}</span><span className="mb-1 text-[13px] text-[hsl(var(--muted-foreground))]">to revisit</span></div></div><div className="grid h-14 w-14 place-items-center rounded-full border-[5px] border-[hsl(var(--accent)/.25)] text-[hsl(var(--accent))]"><Zap size={23} /></div></div><div className="mt-8 h-2 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className="h-full rounded-full bg-[hsl(var(--accent))] transition-all" style={{ width: `${due.length ? Math.max(8, Math.min(100, (studied / due.length) * 100)) : 100}%` }} /></div><div className="mt-2 flex justify-between text-[11px] text-[hsl(var(--muted-foreground))]"><span>{studied ? `${studied} completed today` : 'No topics completed yet'}</span><span>{due.length ? `${Math.round((studied / due.length) * 100)}%` : '100%'}</span></div></div></section>
      <section className="rounded-2xl bg-[hsl(var(--primary))] p-6 text-[hsl(var(--primary-foreground))] md:p-8 fade-up-delay-2"><div className="flex items-center gap-2 text-[hsl(var(--primary-foreground)/.7)]"><BookOpen size={16} /><span className="font-mono-app text-[10px] uppercase tracking-[.2em]">The bigger picture</span></div><div className="mt-7 font-display text-[30px] leading-[1.05]">{progress}% of your library has a review rhythm.</div><p className="mt-4 text-[13px] leading-6 text-[hsl(var(--primary-foreground)/.7)]">{scheduled.length} scheduled topics are building a trail through your syllabus.</p><Link href="/calendar" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold underline decoration-[hsl(var(--accent))] decoration-2 underline-offset-4" data-testid="link-see-calendar">See the trail <ArrowRight size={14} /></Link></section>
    </div>
    <div className="mt-12 flex items-end justify-between"><div><div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--primary))]">Queue</div><h2 className="mt-2 font-display text-[30px]">Ready when you are</h2></div><span className="text-[12px] text-[hsl(var(--muted-foreground))]">{due.length ? 'Sorted by what is due first' : 'Nothing is waiting'}</span></div>
    <div className="mt-5 space-y-3">{due.length ? due.map((topic, index) => { const { chapter, subject } = lookup(topic); return <div key={topic.id} className="paper-card flex flex-col gap-4 rounded-2xl border border-[hsl(var(--border))] p-4 transition-transform hover:-translate-y-0.5 md:flex-row md:items-center md:justify-between md:p-5" data-testid={`card-due-topic-${topic.id}`}><div className="flex min-w-0 items-center gap-4"><span className="font-mono-app text-[11px] text-[hsl(var(--muted-foreground))]">0{index + 1}</span><span className="h-9 w-1 rounded-full" style={{ backgroundColor: subject?.color }} /><div className="min-w-0"><div className="truncate text-[15px] font-semibold">{topic.title}</div><div className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">{subject?.title} <span className="mx-1">·</span> {chapter?.title}</div></div></div><div className="flex items-center justify-between gap-4 md:justify-end"><div className="hidden sm:block"><div className="mb-1 text-right text-[9px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Confidence</div><ConfidenceDots confidence={topic.confidence} onSelect={(n) => updateTopic(topic.id, { confidence: n, nextReview: datePlus(intervals[n - 1]) })} compact topicId={topic.id} /></div><button onClick={() => complete(topic)} className="inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--secondary))] px-3.5 py-2.5 text-[12px] font-semibold hover:bg-[hsl(var(--accent)/.22)]" data-testid={`button-complete-topic-${topic.id}`}><Check size={15} /> Complete</button></div></div>; }) : <div className="rounded-2xl border border-dashed border-[hsl(var(--border))] px-5 py-12 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]"><Sparkles size={20} /></div><h3 className="mt-4 font-display text-[22px]">A clear little horizon</h3><p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-[hsl(var(--muted-foreground))]">Add a topic or look ahead in your calendar to keep the loop moving.</p></div>}</div>
  </>;
}

function Library({ study, openModal }: { study: ReturnType<typeof useStudyData>; openModal: (modal: ModalState) => void }) {
  const { data, updateTopic, deleteSubject, deleteChapter, deleteTopic } = study;
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string[]>(data.subjects.map((s) => s.id));
  const [filter, setFilter] = useState<'all' | 'needs' | 'scheduled'>('all');
  const matches = (value: string) => value.toLowerCase().includes(query.toLowerCase());
  const visibleTopic = (t: Topic) => matches(t.title) && (filter === 'all' || (filter === 'needs' ? t.confidence === null || (t.confidence ?? 0) <= 4 : !!t.nextReview));
  return <><PageHeading eyebrow="The syllabus, made visible" title="Your study library." description="Keep the whole shape of a subject in view, then zoom in to practice one topic at a time." action={<PrimaryButton onClick={() => openModal({ kind: 'subject' })} testId="button-add-subject"><Plus size={16} /> Add subject</PrimaryButton>} /><div className="mb-7 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div className="relative w-full max-w-[390px]"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search subjects, chapters, topics" className="w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.7)] py-3 pl-10 pr-4 text-[13px] outline-none focus:border-[hsl(var(--primary))]" data-testid="input-search-library" /></div><div className="flex gap-1 rounded-xl bg-[hsl(var(--muted)/.7)] p-1">{[['all', 'Everything'], ['needs', 'Needs attention'], ['scheduled', 'On the trail']].map(([value, label]) => <button key={value} onClick={() => setFilter(value as typeof filter)} className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${filter === value ? 'bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-sm' : 'text-[hsl(var(--muted-foreground))]'}`} data-testid={`button-filter-${value}`}>{label}</button>)}</div></div><div className="space-y-4">{data.subjects.filter((s) => matches(s.title) || data.chapters.some((c) => c.subjectId === s.id && (matches(c.title) || data.topics.some((t) => t.chapterId === c.id && matches(t.title))))).map((subject) => { const isOpen = expanded.includes(subject.id); const subjectChapters = data.chapters.filter((c) => c.subjectId === subject.id); return <section key={subject.id} className="paper-card overflow-hidden rounded-2xl border border-[hsl(var(--border))] fade-up-delay" data-testid={`section-subject-${subject.id}`}><div className="flex items-center gap-3 p-4 md:p-5"><button onClick={() => setExpanded((current) => current.includes(subject.id) ? current.filter((id) => id !== subject.id) : [...current, subject.id])} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-[hsl(var(--muted))]" aria-label={`Toggle ${subject.title}`} data-testid={`button-toggle-subject-${subject.id}`}>{isOpen ? <ChevronDown size={17} /> : <ChevronRight size={17} />}</button><span className="h-10 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} /><div className="min-w-0 flex-1"><h2 className="font-display text-[25px]">{subject.title}</h2><p className="text-[11px] text-[hsl(var(--muted-foreground))]">{subjectChapters.length} chapters <span className="mx-1">·</span> {subjectChapters.reduce((n, c) => n + data.topics.filter((t) => t.chapterId === c.id).length, 0)} topics</p></div><button onClick={() => openModal({ kind: 'chapter', parentId: subject.id })} className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary)/.1)] sm:inline-flex" data-testid={`button-add-chapter-${subject.id}`}><Plus size={14} /> Chapter</button><button onClick={() => { if (window.confirm(`Delete ${subject.title} and everything inside it?`)) deleteSubject(subject.id); }} className="rounded-lg p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--destructive)/.1)] hover:text-[hsl(var(--destructive))]" aria-label={`Delete ${subject.title}`} data-testid={`button-delete-subject-${subject.id}`}><Trash2 size={15} /></button></div>{isOpen && <div className="border-t border-[hsl(var(--border)/.7)] px-4 pb-4 md:px-14 md:pb-5">{subjectChapters.map((chapter) => { const topics = data.topics.filter((t) => t.chapterId === chapter.id && visibleTopic(t)); if (query && !matches(chapter.title) && !topics.length) return null; return <div key={chapter.id} className="border-b border-[hsl(var(--border)/.65)] py-4 last:border-0" data-testid={`section-chapter-${chapter.id}`}><div className="flex items-center gap-2"><ChevronRight size={14} className="text-[hsl(var(--muted-foreground))]" /><h3 className="text-[12px] font-bold uppercase tracking-[.1em] text-[hsl(var(--muted-foreground))]">{chapter.title}</h3><span className="ml-auto text-[10px] text-[hsl(var(--muted-foreground))]">{topics.length} topics</span><button onClick={() => openModal({ kind: 'topic', parentId: chapter.id })} className="rounded-lg p-1.5 text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary)/.1)]" aria-label="Add topic" data-testid={`button-add-topic-${chapter.id}`}><Plus size={15} /></button><button onClick={() => { if (window.confirm(`Delete ${chapter.title} and its topics?`)) deleteChapter(chapter.id); }} className="rounded-lg p-1.5 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--destructive))]" aria-label="Delete chapter" data-testid={`button-delete-chapter-${chapter.id}`}><Trash2 size={14} /></button></div><div className="mt-3 space-y-2">{topics.map((topic) => <div key={topic.id} className="flex flex-col gap-3 rounded-xl bg-[hsl(var(--background)/.65)] px-3 py-3 sm:flex-row sm:items-center" data-testid={`row-topic-${topic.id}`}><div className="min-w-0 flex-1"><div className="truncate text-[13px] font-semibold">{topic.title}</div><div className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">{topic.nextReview ? `Next review ${formatDate(topic.nextReview)}` : 'Not scheduled — choose a confidence'}</div></div><ConfidenceDots confidence={topic.confidence} onSelect={(n) => updateTopic(topic.id, { confidence: n, nextReview: datePlus(intervals[n - 1]), lastReviewed: topic.lastReviewed ?? isoToday() })} topicId={topic.id} /><button onClick={() => { if (window.confirm(`Delete ${topic.title}?`)) deleteTopic(topic.id); }} className="self-end rounded-lg p-1.5 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--destructive))] sm:self-auto" aria-label={`Delete ${topic.title}`} data-testid={`button-delete-topic-${topic.id}`}><Trash2 size={14} /></button></div>)}</div></div>; })}<button onClick={() => openModal({ kind: 'chapter', parentId: subject.id })} className="mt-3 flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] font-semibold text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary)/.08)] sm:hidden" data-testid={`button-add-chapter-mobile-${subject.id}`}><Plus size={14} /> Add chapter</button></div>}</section>; })}</div>{!data.subjects.length && <div className="rounded-2xl border border-dashed p-12 text-center"><BookOpen className="mx-auto text-[hsl(var(--primary))]" /><p className="mt-3 font-display text-[22px]">Your first subject starts here.</p></div>}</>;
}

function CalendarPage({ study }: { study: ReturnType<typeof useStudyData> }) {
  const { data } = study;
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(isoToday());
  const year = month.getFullYear(); const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay(); const days = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array.from({ length: firstDay + days }, (_, i) => i < firstDay ? null : i - firstDay + 1);
  const dateKey = (day: number) => `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const dayTopics = data.topics.filter((t) => t.nextReview === selected);
  const topicMeta = (t: Topic) => { const ch = data.chapters.find((c) => c.id === t.chapterId); return { subject: data.subjects.find((s) => s.id === ch?.subjectId) }; };
  return <><PageHeading eyebrow="The rhythm, at a glance" title="A month of returns." description="Spaced repetition is a trail, not a treadmill. See what is coming, and make room for the right kind of remembering." /><div className="grid gap-6 lg:grid-cols-[1fr_340px]"><section className="paper-card rounded-2xl border border-[hsl(var(--border))] p-5 md:p-7 fade-up-delay"><div className="flex items-center justify-between"><div><div className="font-display text-[27px]">{new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(month)}</div><div className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">Tap a day to see its practice</div></div><div className="flex gap-1"><button onClick={() => setMonth(new Date(year, monthIndex - 1, 1))} className="grid h-9 w-9 place-items-center rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]" aria-label="Previous month" data-testid="button-previous-month"><ArrowLeft size={15} /></button><button onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setSelected(isoToday()); }} className="rounded-lg border border-[hsl(var(--border))] px-3 text-[11px] font-semibold hover:bg-[hsl(var(--muted))]" data-testid="button-today-calendar">Today</button><button onClick={() => setMonth(new Date(year, monthIndex + 1, 1))} className="grid h-9 w-9 place-items-center rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]" aria-label="Next month" data-testid="button-next-month"><ArrowRight size={15} /></button></div></div><div className="mt-7 grid grid-cols-7 gap-1 text-center">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="pb-2 font-mono-app text-[9px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">{day}</div>)}{cells.map((day, index) => { const key = day ? dateKey(day) : `blank-${index}`; const topics = day ? data.topics.filter((t) => t.nextReview === key) : []; return <button key={key} disabled={!day} onClick={() => day && setSelected(key)} className={`relative min-h-[72px] rounded-xl p-2 text-left transition-colors ${!day ? 'cursor-default' : selected === key ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]' : 'hover:bg-[hsl(var(--muted))]'} ${key === isoToday() && selected !== key ? 'ring-1 ring-inset ring-[hsl(var(--accent))]' : ''}`} data-testid={day ? `button-calendar-day-${key}` : `calendar-blank-${index}`}><span className="font-mono-app text-[11px]">{day}</span>{topics.length > 0 && <span className={`absolute bottom-2 left-2 right-2 flex gap-1 ${selected === key ? 'text-[hsl(var(--accent))]' : ''}`}>{topics.slice(0, 4).map((t) => <i key={t.id} className="h-1.5 flex-1 rounded-full bg-current opacity-70" />)}</span>}</button>; })}</div><div className="mt-5 flex items-center gap-4 border-t border-[hsl(var(--border))] pt-4 text-[10px] text-[hsl(var(--muted-foreground))]"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[hsl(var(--accent))]" />Today</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[hsl(var(--primary))]" />Review scheduled</span></div></section><aside className="rounded-2xl bg-[hsl(var(--secondary)/.72)] p-6 fade-up-delay-2"><div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--primary))]">{formatDate(selected)}</div><h2 className="mt-3 font-display text-[29px]">{dayTopics.length ? `${dayTopics.length} ${dayTopics.length === 1 ? 'return' : 'returns'}` : 'An open page'}</h2><p className="mt-2 text-[12px] leading-5 text-[hsl(var(--muted-foreground))]">{dayTopics.length ? 'These topics have a small appointment with your memory.' : 'No topics are scheduled for this day.'}</p><div className="mt-7 space-y-2">{dayTopics.map((topic) => { const { subject } = topicMeta(topic); return <div key={topic.id} className="rounded-xl bg-[hsl(var(--card)/.65)] p-3" data-testid={`calendar-topic-${topic.id}`}><div className="flex items-start gap-2"><span className="mt-1 h-2 w-2 rounded-full" style={{ backgroundColor: subject?.color }} /><div><div className="text-[12px] font-semibold">{topic.title}</div><div className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">{subject?.title}</div></div></div></div>; })}</div></aside></div></>;
}

/* function Statistics({ study }: { study: ReturnType<typeof useStudyData> }) {
  const { data } = study;
  const completedTopics = data.topics.filter((topic) => topic.confidence !== null).length;
  const neededTopics = data.topics.length - completedTopics;
  const overallPercent = data.topics.length ? Math.round((completedTopics / data.topics.length) * 100) : 0;
  const subjectStats = data.subjects.map((subject) => {
    const chapters = data.chapters.filter((chapter) => chapter.subjectId === subject.id);
    const chapterStats = chapters.map((chapter) => {
      const topics = data.topics.filter((topic) => topic.chapterId === chapter.id);
      const completed = topics.filter((topic) => topic.confidence !== null).length;
      return {
        chapter,
        total: topics.length,
        completed,
        needed: topics.length - completed,
        percent: topics.length ? Math.round((completed / topics.length) * 100) : 0,
      };
    });
    const topics = data.topics.filter((topic) => chapters.some((chapter) => chapter.id === topic.chapterId));
    const completed = topics.filter((topic) => topic.confidence !== null).length;
    return {
      subject,
      topics,
      completed,
      needed: topics.length - completed,
      percent: topics.length ? Math.round((completed / topics.length) * 100) : 0,
      chapterStats,
    };
  });
  return <><PageHeading eyebrow="The shape of your progress" title="See the work add up." description="Track each chapter, subject, and your whole study library so you always know what is complete and what still needs a first look." /><div className="grid gap-4 md:grid-cols-[1.1fr_.9fr]"><section className="rounded-2xl bg-[hsl(var(--primary))] p-6 text-[hsl(var(--primary-foreground))] md:p-8 fade-up-delay"><div className="flex items-center gap-2 text-[hsl(var(--primary-foreground)/.7)]"><BarChart3 size={16} /><span className="font-mono-app text-[10px] uppercase tracking-[.2em]">Overall website</span></div><div className="mt-6 flex items-end gap-3"><span className="font-display text-[72px] leading-none">{overallPercent}%</span><span className="mb-2 text-[12px] text-[hsl(var(--primary-foreground)/.7)]">complete</span></div><div className="mt-7 h-2 overflow-hidden rounded-full bg-[hsl(var(--primary-foreground)/.15)]"><div className="h-full rounded-full bg-[hsl(var(--accent))] transition-all" style={{ width: `${overallPercent}%` }} /></div><div className="mt-3 flex justify-between text-[11px] text-[hsl(var(--primary-foreground)/.65)]"><span>{completedTopics} of {data.topics.length} topics complete</span><span>{neededTopics} needed</span></div></section><section className="paper-card rounded-2xl border border-[hsl(var(--border))] p-6 md:p-8 fade-up-delay-2"><div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--primary))]">What this measures</div><h2 className="mt-4 font-display text-[29px] leading-tight">A topic is complete when you have rated it.</h2><p className="mt-3 text-[13px] leading-6 text-[hsl(var(--muted-foreground))]">Every confidence rating gives that topic its next review date. Keep rating honestly and this picture will become your map.</p><Link href="/library" className="mt-6 inline-flex items-center gap-2 text-[12px] font-semibold text-[hsl(var(--primary))] underline decoration-[hsl(var(--accent))] decoration-2 underline-offset-4" data-testid="link-statistics-library">Continue in library <ArrowRight size={14} /></Link></section></div><section className="mt-10"><div className="flex items-end justify-between"><div><div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--primary))]">By subject</div><h2 className="mt-2 font-display text-[30px]">Your syllabus, in percentages.</h2></div><span className="text-[12px] text-[hsl(var(--muted-foreground))]">{data.subjects.length} subjects</span></div><div className="mt-5 grid gap-4 md:grid-cols-2">{subjectStats.map(({ subject, topics, completed, needed, percent, chapterStats }) => <div key={subject.id} className="paper-card rounded-2xl border border-[hsl(var(--border))] p-5 transition-transform hover:-translate-y-0.5" data-testid={`card-statistics-subject-${subject.id}`}><div className="flex items-center gap-3"><span className="h-9 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} /><div className="min-w-0 flex-1"><h3 className="truncate text-[15px] font-semibold">{subject.title}</h3><p className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">{completed} complete <span className="mx-1">·</span> {needed} needed <span className="mx-1">·</span> {chapterStats.length} chapters</p></div><span className="font-display text-[28px] text-[hsl(var(--primary))]">{percent}%</span></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: subject.color }} /></div><div className="mt-5 border-t border-[hsl(var(--border)/.75)] pt-4"><div className="mb-3 flex items-center justify-between"><span className="font-mono-app text-[10px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">Chapter breakdown</span><span className="text-[10px] text-[hsl(var(--muted-foreground))]">complete / needed</span></div><div className="space-y-2">{chapterStats.length ? chapterStats.map(({ chapter, total, completed: chapterCompleted, needed: chapterNeeded, percent: chapterPercent }) => <div key={chapter.id} className="rounded-xl bg-[hsl(var(--background)/.62)] px-3 py-3" data-testid={`row-statistics-chapter-${chapter.id}`}><div className="flex items-center gap-3"><div className="min-w-0 flex-1"><div className="truncate text-[12px] font-semibold">{chapter.title}</div><div className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">{chapterCompleted} complete <span className="mx-1">·</span> {chapterNeeded} needed</div></div><span className="font-mono-app text-[11px] text-[hsl(var(--primary))]">{chapterPercent}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className="h-full rounded-full transition-all" style={{ width: `${chapterPercent}%`, backgroundColor: subject.color }} /></div><span className="sr-only">{chapterCompleted} of {total} topics complete</span></div>) : <p className="py-2 text-[11px] text-[hsl(var(--muted-foreground))]">No chapters yet.</p>}</div></div>)}</div>{!data.subjects.length && <div className="mt-5 rounded-2xl border border-dashed border-[hsl(var(--border))] px-5 py-12 text-center"><BookOpen className="mx-auto text-[hsl(var(--primary))]" /><p className="mt-3 font-display text-[22px]">Your first subject starts here.</p><Link href="/library" className="mt-3 inline-block text-[12px] font-semibold text-[hsl(var(--primary))]">Open library</Link></div>}</section></>;
}

} */

function Statistics({ study }: { study: ReturnType<typeof useStudyData> }) {
  const { data } = study;
  const completedTopics = data.topics.filter((topic) => topic.confidence !== null).length;
  const neededTopics = data.topics.length - completedTopics;
  const overallPercent = data.topics.length ? Math.round((completedTopics / data.topics.length) * 100) : 0;
  const subjectStats = data.subjects.map((subject) => {
    const chapters = data.chapters.filter((chapter) => chapter.subjectId === subject.id);
    const chapterStats = chapters.map((chapter) => {
      const topics = data.topics.filter((topic) => topic.chapterId === chapter.id);
      const completed = topics.filter((topic) => topic.confidence !== null).length;
      return { chapter, total: topics.length, completed, needed: topics.length - completed, percent: topics.length ? Math.round((completed / topics.length) * 100) : 0 };
    });
    const topics = data.topics.filter((topic) => chapters.some((chapter) => chapter.id === topic.chapterId));
    const completed = topics.filter((topic) => topic.confidence !== null).length;
    return { subject, topics, completed, needed: topics.length - completed, percent: topics.length ? Math.round((completed / topics.length) * 100) : 0, chapterStats };
  });

  return (
    <>
      <PageHeading eyebrow="The shape of your progress" title="See the work add up." description="Track each chapter, subject, and your whole study library so you always know what is complete and what still needs a first look." />
      <div className="grid gap-4 md:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-2xl bg-[hsl(var(--primary))] p-6 text-[hsl(var(--primary-foreground))] md:p-8 fade-up-delay">
          <div className="flex items-center gap-2 text-[hsl(var(--primary-foreground)/.7)]"><BarChart3 size={16} /><span className="font-mono-app text-[10px] uppercase tracking-[.2em]">Overall website</span></div>
          <div className="mt-6 flex items-end gap-3"><span className="font-display text-[72px] leading-none">{overallPercent}%</span><span className="mb-2 text-[12px] text-[hsl(var(--primary-foreground)/.7)]">complete</span></div>
          <div className="mt-7 h-2 overflow-hidden rounded-full bg-[hsl(var(--primary-foreground)/.15)]"><div className="h-full rounded-full bg-[hsl(var(--accent))] transition-all" style={{ width: `${overallPercent}%` }} /></div>
          <div className="mt-3 flex justify-between text-[11px] text-[hsl(var(--primary-foreground)/.65)]"><span>{completedTopics} of {data.topics.length} topics complete</span><span>{neededTopics} needed</span></div>
        </section>
        <section className="paper-card rounded-2xl border border-[hsl(var(--border))] p-6 md:p-8 fade-up-delay-2">
          <div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--primary))]">What this measures</div>
          <h2 className="mt-4 font-display text-[29px] leading-tight">A topic is complete when you have rated it.</h2>
          <p className="mt-3 text-[13px] leading-6 text-[hsl(var(--muted-foreground))]">Every confidence rating gives that topic its next review date. Keep rating honestly and this picture will become your map.</p>
          <Link href="/library" className="mt-6 inline-flex items-center gap-2 text-[12px] font-semibold text-[hsl(var(--primary))] underline decoration-[hsl(var(--accent))] decoration-2 underline-offset-4" data-testid="link-statistics-library">Continue in library <ArrowRight size={14} /></Link>
        </section>
      </div>

      <section className="mt-10">
        <div className="flex items-end justify-between">
          <div><div className="font-mono-app text-[10px] uppercase tracking-[.2em] text-[hsl(var(--primary))]">By subject</div><h2 className="mt-2 font-display text-[30px]">Your syllabus, in percentages.</h2></div>
          <span className="text-[12px] text-[hsl(var(--muted-foreground))]">{data.subjects.length} subjects</span>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {subjectStats.map(({ subject, topics, completed, needed, percent, chapterStats }) => (
            <div key={subject.id} className="paper-card rounded-2xl border border-[hsl(var(--border))] p-5 transition-transform hover:-translate-y-0.5" data-testid={`card-statistics-subject-${subject.id}`}>
              <div className="flex items-center gap-3">
                <span className="h-9 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
                <div className="min-w-0 flex-1"><h3 className="truncate text-[15px] font-semibold">{subject.title}</h3><p className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">{completed} complete <span className="mx-1">·</span> {needed} needed <span className="mx-1">·</span> {chapterStats.length} chapters</p></div>
                <span className="font-display text-[28px] text-[hsl(var(--primary))]">{percent}%</span>
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: subject.color }} /></div>
              <div className="mt-5 border-t border-[hsl(var(--border)/.75)] pt-4">
                <div className="mb-3 flex items-center justify-between"><span className="font-mono-app text-[10px] uppercase tracking-[.16em] text-[hsl(var(--muted-foreground))]">Chapter breakdown</span><span className="text-[10px] text-[hsl(var(--muted-foreground))]">complete / needed</span></div>
                <div className="space-y-2">
                  {chapterStats.length ? chapterStats.map(({ chapter, total, completed: chapterCompleted, needed: chapterNeeded, percent: chapterPercent }) => (
                    <div key={chapter.id} className="rounded-xl bg-[hsl(var(--background)/.62)] px-3 py-3" data-testid={`row-statistics-chapter-${chapter.id}`}>
                      <div className="flex items-center gap-3"><div className="min-w-0 flex-1"><div className="truncate text-[12px] font-semibold">{chapter.title}</div><div className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">{chapterCompleted} complete <span className="mx-1">·</span> {chapterNeeded} needed</div></div><span className="font-mono-app text-[11px] text-[hsl(var(--primary))]">{chapterPercent}%</span></div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className="h-full rounded-full transition-all" style={{ width: `${chapterPercent}%`, backgroundColor: subject.color }} /></div>
                      <span className="sr-only">{chapterCompleted} of {total} topics complete</span>
                    </div>
                  )) : <p className="py-2 text-[11px] text-[hsl(var(--muted-foreground))]">No chapters yet.</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
        {!data.subjects.length && <div className="mt-5 rounded-2xl border border-dashed border-[hsl(var(--border))] px-5 py-12 text-center"><BookOpen className="mx-auto text-[hsl(var(--primary))]" /><p className="mt-3 font-display text-[22px]">Your first subject starts here.</p><Link href="/library" className="mt-3 inline-block text-[12px] font-semibold text-[hsl(var(--primary))]">Open library</Link></div>}
      </section>
    </>
  );
}

function Guide() {
  return <><PageHeading eyebrow="A short field guide" title="Make memory a practice, not a mood." description="Recall works best when it is frequent, specific, and kind to your future self. Here is the little system underneath Recall." /><div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]"><section className="paper-card rounded-2xl border border-[hsl(var(--border))] p-6 md:p-8 fade-up-delay"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[hsl(var(--accent)/.17)] text-[hsl(var(--accent))]"><Brain size={19} /></span><div><h2 className="font-display text-[27px]">The confidence scale</h2><p className="text-[11px] text-[hsl(var(--muted-foreground))]">Choose the number that feels true today.</p></div></div><div className="mt-7 divide-y divide-[hsl(var(--border)/.7)]">{confidenceGuide.map(([number, label, text]) => <div className="flex items-center gap-4 py-3 first:pt-0 last:pb-0" key={number} data-testid={`guide-confidence-${number}`}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[hsl(var(--primary)/.12)] font-mono-app text-[11px] font-medium text-[hsl(var(--primary))]">{number}</span><div className="flex-1"><div className="text-[12px] font-bold">{label}</div><div className="mt-0.5 text-[11px] text-[hsl(var(--muted-foreground))]">{text}</div></div><div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-[hsl(var(--muted))] sm:block"><div className="h-full rounded-full bg-[hsl(var(--primary))]" style={{ width: `${Number(number) * 10}%` }} /></div></div>)}</div></section><section className="space-y-6"><div className="rounded-2xl bg-[hsl(var(--primary))] p-6 text-[hsl(var(--primary-foreground))] fade-up-delay-2"><div className="flex items-center gap-2 text-[hsl(var(--primary-foreground)/.7)]"><Sparkles size={16} /><span className="font-mono-app text-[10px] uppercase tracking-[.2em]">The interval ladder</span></div><h2 className="mt-5 font-display text-[29px] leading-tight">Confidence chooses the distance.</h2><p className="mt-3 text-[12px] leading-5 text-[hsl(var(--primary-foreground)/.72)]">A lower score brings the topic back sooner. A higher score gives it more room to settle.</p><div className="mt-7 grid grid-cols-5 gap-2">{intervals.map((interval, i) => <div key={interval} className="rounded-xl bg-[hsl(var(--primary-foreground)/.1)] p-2 text-center"><div className="font-mono-app text-[13px]">{interval}</div><div className="mt-1 text-[9px] text-[hsl(var(--primary-foreground)/.65)]">{i + 1}</div></div>)}</div><p className="mt-4 text-[10px] text-[hsl(var(--primary-foreground)/.6)]">Intervals in days · 1, 2, 3, 5, 7, 10, 14, 21, 30, 60</p></div><div className="paper-card rounded-2xl border border-[hsl(var(--border))] p-6 fade-up-delay-3"><div className="flex items-center gap-3"><CalendarDays size={18} className="text-[hsl(var(--primary))]" /><h2 className="font-display text-[23px]">A useful loop</h2></div><ol className="mt-5 space-y-4">{[['01', 'Meet the topic', 'Add the smallest useful unit to your library.'], ['02', 'Name the feeling', 'Rate confidence honestly, not aspirationally.'], ['03', 'Return briefly', 'When it comes back, retrieve before you reread.']].map(([num, title, copy]) => <li className="flex gap-3" key={num}><span className="font-mono-app text-[10px] text-[hsl(var(--accent))]">{num}</span><div><div className="text-[12px] font-bold">{title}</div><div className="mt-1 text-[11px] leading-5 text-[hsl(var(--muted-foreground))]">{copy}</div></div></li>)}</ol></div></section></div></>;
}

function App() {
  const study = useStudyData();
  const [modal, setModal] = useState<ModalState>(null);
  const openModal = (next: ModalState) => setModal(next);
  return <Shell><Switch><Route path="/"><Today study={study} /></Route><Route path="/library"><Library study={study} openModal={openModal} /></Route><Route path="/calendar"><CalendarPage study={study} /></Route><Route path="/statistics"><Statistics study={study} /></Route><Route path="/guide"><Guide /></Route><Route><div className="py-20 text-center"><h1 className="font-display text-4xl">Page not found</h1><Link href="/" className="mt-4 inline-block text-[hsl(var(--primary))]" data-testid="link-not-found-home">Back to Today</Link></div></Route></Switch><ModalForm modal={modal} close={() => setModal(null)} subjects={study.data.subjects} chapters={study.data.chapters} addSubject={study.addSubject} addChapter={study.addChapter} addTopic={study.addTopic} /></Shell>;
}

export default App;