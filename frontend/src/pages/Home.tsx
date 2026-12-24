import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectsApi, statsApi, profileApi, organizationsApi, certificationsApi, awardsApi } from '../api';
import { useScrollAnimation } from '../hooks/useScrollAnimation';
import { useLang } from '../context/LanguageContext';
import type { Project, VisitorStats, Profile, Organization, Certification, Award } from '../types';
import { normalizeSkill } from '../types';

function FadeUp({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, visible } = useScrollAnimation();
  return (
    <div ref={ref} className={className} style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(40px)',
      transition: `opacity 0.8s ease ${delay}s, transform 0.8s ease ${delay}s`,
    }}>
      {children}
    </div>
  );
}

function SlideIn({ children, delay = 0, from = 'left', className = '' }: { children: React.ReactNode; delay?: number; from?: 'left' | 'right'; className?: string }) {
  const { ref, visible } = useScrollAnimation();
  return (
    <div ref={ref} className={className} style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateX(0)' : `translateX(${from === 'left' ? '-60px' : '60px'})`,
      transition: `opacity 0.9s ease ${delay}s, transform 0.9s ease ${delay}s`,
    }}>
      {children}
    </div>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" onClick={onClose}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div className="relative bg-[#111] border border-white/10 max-w-lg w-full p-10 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-5 right-5 text-white/20 hover:text-white transition-colors text-lg">✕</button>
        {children}
      </div>
    </div>
  );
}

type TimelineItem = { key: string; sort: string; label: string; kind: 'Project' | 'Award' | 'Activity'; title: string; sub?: string; to?: string };

/** "2026.03 ~ 2026.06", "2026-03-01", "2026.3" → "2026-03" (정렬용). 못 읽으면 '' */
function toSortKey(text?: string | null): string {
  const m = /(\d{4})\s*[.\-/년]\s*(\d{1,2})?/.exec(text || '');
  if (!m) return '';
  return `${m[1]}-${String(m[2] ?? '01').padStart(2, '0')}`;
}

function buildTimeline(projects: Project[], awards: Award[], orgs: Organization[]): TimelineItem[] {
  const items: TimelineItem[] = [];
  for (const p of projects) {
    const sort = toSortKey(p.period) || p.created_at.slice(0, 7);
    items.push({ key: `p${p.id}`, sort, label: p.period || sort.replace('-', '.'), kind: 'Project', title: p.title, sub: p.role || p.category || undefined, to: `/projects/${p.id}` });
  }
  for (const a of awards) {
    const sort = toSortKey(a.awarded_date);
    if (!sort) continue;
    items.push({ key: `a${a.id}`, sort, label: sort.replace('-', '.'), kind: 'Award', title: `${a.title} · ${a.competition}`, sub: a.organizer || undefined, to: a.project_id ? `/projects/${a.project_id}` : undefined });
  }
  for (const o of orgs) {
    const sort = toSortKey(o.period);
    if (!sort) continue;
    items.push({ key: `o${o.id}`, sort, label: o.period, kind: 'Activity', title: o.name, sub: o.role || undefined });
  }
  return items.sort((x, y) => y.sort.localeCompare(x.sort));
}

function GoalsSection({ goals }: { goals: import('../types').YearlyGoal[] }) {
  const { t } = useLang();
  const years = [...new Set(goals.map(g => g.year ?? 2026))].sort((a, b) => a - b);
  const currentYear = new Date().getFullYear();
  const [activeYear, setActiveYear] = useState(() => {
    return years.includes(currentYear) ? currentYear : years[years.length - 1];
  });

  const yearGoals = goals.filter(g => (g.year ?? 2026) === activeYear);
  const done = yearGoals.filter(g => g.done).length;
  const pct = yearGoals.length > 0 ? Math.round((done / yearGoals.length) * 100) : 0;

  return (
    <section className="border-t border-white/10 py-20 md:py-40">
      <div className="px-6 md:px-16 max-w-7xl mx-auto">
        <FadeUp>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">{t('goalsYear')}</span>
              <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-2">{t('goals')}</h2>
            </div>
            <div className="flex gap-2 flex-wrap">
              {years.map(year => (
                <button
                  key={year}
                  onClick={() => setActiveYear(year)}
                  className={`text-sm font-black tracking-tight px-5 py-2 border transition-colors ${
                    activeYear === year
                      ? 'border-white text-white'
                      : 'border-white/10 text-white/30 hover:border-white/30 hover:text-white/60'
                  }`}
                >
                  {year}
                  {year === currentYear && <span className="ml-2 text-[9px] text-white/30 uppercase tracking-widest">Now</span>}
                </button>
              ))}
            </div>
          </div>
        </FadeUp>

        <FadeUp>
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold tracking-widest text-white/20 uppercase">{done}/{yearGoals.length} 완료</span>
              <span className="text-[11px] font-black text-white/30">{pct}%</span>
            </div>
            <div className="h-px bg-white/10 w-full overflow-hidden">
              <div className="h-full bg-white/50 transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/5">
            {yearGoals.map((goal, gi) => (
              <div key={gi} className={`flex items-start gap-4 bg-[#0a0a0a] px-6 py-5 ${goal.done ? 'opacity-40' : ''}`}>
                <span className={`mt-1 w-4 h-4 shrink-0 border flex items-center justify-center ${goal.done ? 'border-white/30 bg-white/10' : 'border-white/15'}`}>
                  {goal.done && <span className="text-white text-[10px]">✓</span>}
                </span>
                <span className={`text-sm leading-relaxed ${goal.done ? 'line-through text-white/30' : 'text-white/70'}`}>{goal.text}</span>
              </div>
            ))}
          </div>
        </FadeUp>
      </div>
    </section>
  );
}

export default function Home() {
  const [featured, setFeatured] = useState<Project[]>([]);
  const [stats, setStats] = useState<VisitorStats | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [certs, setCerts] = useState<Certification[]>([]);
  const [awards, setAwards] = useState<Award[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const [count, setCount] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);

  // 모달 상태
  const [selectedSkillGroup, setSelectedSkillGroup] = useState<import('../types').SkillGroup | null>(null);
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);

  useEffect(() => {
    profileApi.get().then(setProfile).catch(() => {});
    organizationsApi.list().then(setOrgs).catch(() => {});
    certificationsApi.list().then(setCerts).catch(() => {});
    awardsApi.list().then(setAwards).catch(() => {});
    projectsApi.list().then(p => { setAllProjects(p); setFeatured(p.filter(x => x.is_featured).slice(0, 4)); }).catch(() => {});
    if (!localStorage.getItem('visited')) {
      statsApi.visit();
      localStorage.setItem('visited', '1');
    }
    statsApi.get().then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => setMousePos({ x: e.clientX, y: e.clientY });
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!stats) return;
    const target = stats.total;
    const duration = 2000;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      setCount(prev => {
        if (prev >= target) { clearInterval(timer); return target; }
        return prev + step;
      });
    }, 16);
    return () => clearInterval(timer);
  }, [stats]);

  const timeline = buildTimeline(allProjects, awards, orgs);

  return (
    <main className="bg-[#0a0a0a] text-white overflow-x-hidden">

      {/* ── HERO ── */}
      <section ref={heroRef} className="relative min-h-screen flex flex-col justify-between px-6 md:px-16 pt-20 md:pt-24 pb-8 md:pb-12 overflow-hidden">
        <div className="pointer-events-none fixed w-[800px] h-[800px] rounded-full opacity-[0.06] blur-3xl z-0"
          style={{
            background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)',
            left: mousePos.x - 400, top: mousePos.y - 400,
            transition: 'left 0.4s ease, top 0.4s ease',
          }} />
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
            backgroundSize: '80px 80px',
            transform: `translateY(${scrollY * 0.2}px)`,
          }} />

        <div className="relative flex justify-between items-start max-w-7xl mx-auto w-full gap-4">
          <span className="text-[11px] font-semibold tracking-[0.25em] text-white/30 uppercase shrink-0">Portfolio 2026</span>
          {profile?.tagline && (
            <span className="text-[11px] md:text-sm font-semibold tracking-widest text-white/50 uppercase text-right line-clamp-2">{profile.tagline}</span>
          )}
        </div>

        <div className="relative max-w-7xl mx-auto w-full">
          <div className="flex items-start justify-between gap-6">
            <h1 className="font-black leading-[0.85] tracking-tighter uppercase"
              style={{ fontSize: 'clamp(80px, 14vw, 200px)', transform: `translateY(${scrollY * 0.15}px)` }}>
              {profile?.name
                ? profile.name.split(' ').map((w, i) => <span key={i} className="block">{w}</span>)
                : <><span className="block">Im</span><span className="block text-white/10">Jemin</span></>}
            </h1>
            {profile?.avatar_url && (
              <div className="shrink-0 mt-2" style={{ transform: `translateY(${scrollY * 0.15}px)` }}>
                <img
                  src={profile.avatar_url}
                  alt="profile"
                  className="rounded-full object-cover ring-1 ring-white/10"
                  style={{ width: 'clamp(100px, 14vw, 220px)', height: 'clamp(100px, 14vw, 220px)' }}
                />
              </div>
            )}
          </div>
          <div className="mt-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <p className="text-white/50 text-base md:text-lg max-w-sm leading-relaxed">
              {profile?.bio || '개발자이자 디자이너로서\n창의적인 디지털 경험을 만듭니다.'}
            </p>
            <div className="flex gap-6 items-center flex-wrap">
              <Link to="/projects"
                className="group flex items-center gap-3 text-xs font-black uppercase tracking-[0.2em] text-white border border-white/20 px-7 py-4 hover:bg-white hover:text-black transition-all duration-300">
                Projects <span className="group-hover:translate-x-1 transition-transform">→</span>
              </Link>
              <Link to="/contact"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-white/40 hover:text-white transition-colors">Contact</Link>
            </div>
          </div>
        </div>

        <div className="relative flex justify-between items-end text-[11px] text-white/20 tracking-widest uppercase max-w-7xl mx-auto w-full">
          {stats && <span>Visitors — {count.toLocaleString()}</span>}
          <div className="flex flex-col items-center gap-2">
            <div className="w-px h-12 bg-white/20 animate-pulse" />
            <span>Scroll</span>
          </div>
        </div>
      </section>

      {/* ── MARQUEE ── */}
      <div className="border-y border-white/10 py-5 overflow-hidden">
        <div className="flex gap-12 animate-[marquee_20s_linear_infinite] whitespace-nowrap">
          {Array(3).fill(
            (profile?.marquee_items?.length ? profile.marquee_items : ['Development', 'Design', 'React', 'FastAPI', 'Docker', 'Portfolio', 'Creative'])
          ).flat().map((t, i) => (
            <span key={i} className="text-xs font-black uppercase tracking-[0.3em] text-white/25 shrink-0">
              {t} <span className="text-white/10 mx-4">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── ABOUT ── */}
      <section className="px-6 md:px-16 py-20 md:py-40 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-24 items-center">
          <SlideIn from="left">
            <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">About</span>
            <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-4 leading-none">
              Who<br /><span className="text-white/20">I Am</span>
            </h2>
          </SlideIn>
          <SlideIn from="right" delay={0.15}>
            <p className="text-white/60 text-lg leading-relaxed mb-8">
              {profile?.bio || '안녕하세요! 저는 임제민입니다. 개발과 디자인을 모두 아우르는 풀스택 개발자로서, 사용자 경험을 최우선으로 생각합니다.'}
            </p>
            <div className="grid grid-cols-2 gap-6">
              {[
                { label: 'Projects', value: `${featured.length}+` },
                { label: 'Visitors', value: `${stats?.total ?? 0}+` },
              ].map(({ label, value }) => (
                <div key={label} className="border border-white/10 p-6">
                  <p className="font-black text-4xl">{value}</p>
                  <p className="text-xs font-semibold uppercase tracking-widest text-white/30 mt-1">{label}</p>
                </div>
              ))}
            </div>
          </SlideIn>
        </div>
      </section>

      {/* ── FEATURED PROJECTS ── */}
      {featured.length > 0 && (
        <section className="px-6 md:px-16 pb-20 md:pb-40 max-w-7xl mx-auto">
          <FadeUp>
            <div className="flex items-end justify-between mb-16 border-t border-white/10 pt-12">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">Selected Projects</span>
                <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-2">Projects</h2>
              </div>
              <Link to="/projects" className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/40 hover:text-white transition-colors">
                All Projects →
              </Link>
            </div>
          </FadeUp>

          <div className="space-y-px bg-white/5">
            {featured.map((project, i) => (
              <FadeUp key={project.id} delay={i * 0.1}>
                <div className="group bg-[#0a0a0a] grid grid-cols-1 md:grid-cols-[2fr_3fr] overflow-hidden">
                  <div className="flex items-center justify-center p-6 md:p-8 bg-white/[0.02] h-64 md:h-80">
                    {project.thumbnail_url ? (
                      <div className="w-full rounded-lg overflow-hidden shadow-2xl ring-1 ring-white/10 transition-all duration-500 group-hover:shadow-white/10 group-hover:ring-white/20 group-hover:-translate-y-1">
                        <div className="flex items-center gap-1.5 px-3 h-7 bg-[#1a1a1a] border-b border-white/10 shrink-0">
                          <span className="w-2 h-2 rounded-full bg-[#ff5f57]" />
                          <span className="w-2 h-2 rounded-full bg-[#febc2e]" />
                          <span className="w-2 h-2 rounded-full bg-[#28c840]" />
                          <div className="flex-1 mx-2 h-3.5 rounded bg-white/5 text-[9px] text-white/20 flex items-center px-2 truncate">
                            {project.demo_url || 'imjemin.co.kr'}
                          </div>
                        </div>
                        <img src={project.thumbnail_url} alt={project.title}
                          className="w-full object-cover transition-all duration-500 grayscale brightness-75 group-hover:grayscale-0 group-hover:brightness-100" />
                      </div>
                    ) : (
                      <div className="w-full h-full bg-white/[0.03] flex items-center justify-center rounded-lg ring-1 ring-white/10">
                        <span className="font-black text-[100px] text-white/5">{String(i + 1).padStart(2, '0')}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-8 md:p-12 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between mb-6">
                        <span className="text-[11px] font-semibold tracking-widest text-white/30">{String(i + 1).padStart(2, '0')}</span>
                        {project.is_featured && <span className="text-[11px] font-semibold tracking-widest text-white/30 uppercase border border-white/10 px-3 py-1">Featured</span>}
                      </div>
                      <h3 className="font-black text-3xl md:text-4xl tracking-tight mb-4 group-hover:text-white/80 transition-colors">
                        {project.title}
                      </h3>
                      <p className="text-white/50 leading-relaxed mb-8 line-clamp-3">{project.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {project.tech_stack.slice(0, 5).map(tech => (
                          <span key={tech} className="text-[11px] px-3 py-1 border border-white/10 text-white/40">{tech}</span>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-6 mt-8 pt-6 border-t border-white/10">
                      {project.github_url && (
                        <a href={project.github_url} target="_blank" rel="noreferrer"
                          className="text-[11px] font-semibold uppercase tracking-widest text-white/40 hover:text-white transition-colors">GitHub ↗</a>
                      )}
                      {project.demo_url && (
                        <a href={project.demo_url} target="_blank" rel="noreferrer"
                          className="text-[11px] font-semibold uppercase tracking-widest text-white hover:text-white/50 transition-colors">Live ↗</a>
                      )}
                    </div>
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </section>
      )}

      {/* ── SKILLS ── */}
      {profile?.skill_groups && profile.skill_groups.length > 0 && (
        <section className="border-t border-white/10 px-6 md:px-16 py-20 md:py-40 max-w-7xl mx-auto">
          <FadeUp>
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">Expertise</span>
                <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-2">Skills</h2>
              </div>
            </div>
            <p className="text-white/30 text-sm mb-16">카테고리를 클릭하면 자세한 내용을 볼 수 있어요.</p>
          </FadeUp>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-white/5">
            {profile.skill_groups.map(({ category, skills }, i) => (
              <FadeUp key={category} delay={i * 0.1}>
                <button
                  onClick={() => setSelectedSkillGroup({ category, skills })}
                  className="bg-[#0a0a0a] p-10 h-full w-full text-left hover:bg-white/[0.05] transition-colors group cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-8">
                    <h3 className="text-sm font-black tracking-[0.15em] text-white/50 uppercase group-hover:text-white/80 transition-colors">{category}</h3>
                    <span className="text-white/20 group-hover:text-white/60 transition-colors text-xs mt-0.5">↗</span>
                  </div>
                  <ul className="space-y-3">
                    {skills.slice(0, 5).map((s, j) => {
                      const item = normalizeSkill(s);
                      return (
                        <li key={j} className="flex items-center gap-3 text-sm text-white/60 font-medium">
                          <span className="w-1 h-1 bg-white/30 rounded-full shrink-0" />
                          {item.name}
                        </li>
                      );
                    })}
                    {skills.length > 5 && (
                      <li className="text-[11px] text-white/25 uppercase tracking-widest pl-4">+{skills.length - 5}개 더보기</li>
                    )}
                  </ul>
                </button>
              </FadeUp>
            ))}
          </div>
        </section>
      )}

      {/* ── AWARDS ── */}
      {awards.length > 0 && (
        <section className="border-t border-white/10 px-6 md:px-16 py-20 md:py-40 max-w-7xl mx-auto">
          <FadeUp>
            <div className="flex items-end justify-between mb-16">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">Recognition</span>
                <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-2">Awards</h2>
              </div>
              <Link to="/awards" className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/40 hover:text-white transition-colors">
                All Awards →
              </Link>
            </div>
          </FadeUp>
          <div className="space-y-px bg-white/5">
            {awards.slice(0, 3).map((a, i) => {
              const inner = (
                <>
                  <span className="text-[11px] font-semibold tracking-widest text-white/30 shrink-0 w-24">
                    {a.awarded_date ? a.awarded_date.slice(0, 7).replace('-', '.') : '—'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-lg md:text-xl tracking-tight text-white/80 group-hover:text-white transition-colors break-keep">{a.title}</h3>
                    <p className="text-sm text-white/40 mt-1 break-keep">{a.competition}{a.organizer && <span className="text-white/25"> · {a.organizer}</span>}</p>
                  </div>
                  {a.project_id && <span className="text-white/20 group-hover:text-white/60 transition-colors shrink-0">→</span>}
                </>
              );
              const cls = 'group bg-[#0a0a0a] flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-8 px-8 py-7 transition-colors';
              return (
                <FadeUp key={a.id} delay={i * 0.06}>
                  {a.project_id
                    ? <Link to={`/projects/${a.project_id}`} className={`${cls} hover:bg-white/[0.04]`}>{inner}</Link>
                    : <div className={cls}>{inner}</div>}
                </FadeUp>
              );
            })}
          </div>
        </section>
      )}

      {/* ── ORGANIZATIONS ── */}
      {orgs.length > 0 && (
        <section className="border-t border-white/10 px-6 md:px-16 py-20 md:py-40 max-w-7xl mx-auto">
          <FadeUp>
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">Activities</span>
                <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-2">Organizations</h2>
              </div>
              <Link to="/activities" className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/40 hover:text-white transition-colors">
                All Activities →
              </Link>
            </div>
            <p className="text-white/30 text-sm mb-16">항목을 클릭하면 자세한 내용을 볼 수 있어요.</p>
          </FadeUp>
          <div className="space-y-px bg-white/5">
            {orgs.slice(0, 3).map((org, i) => (
              <FadeUp key={org.id} delay={i * 0.08}>
                <button
                  onClick={() => setSelectedOrg(org)}
                  className="group bg-[#0a0a0a] flex items-center gap-6 md:gap-10 px-8 py-7 hover:bg-white/[0.04] transition-colors w-full text-left cursor-pointer"
                >
                  <img
                    src={org.logo_url || '/favicon.svg'}
                    alt={org.name}
                    className={`w-12 h-12 rounded opacity-50 group-hover:opacity-100 transition-opacity shrink-0 ${org.logo_url ? 'object-cover' : 'object-contain p-1'}`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-1">
                      <div>
                        <h3 className="font-black text-lg md:text-xl tracking-tight text-white/70 group-hover:text-white transition-colors">
                          {org.name}
                        </h3>
                        {org.institution && (
                          <p className="text-[11px] font-semibold tracking-widest text-white/25 uppercase mt-0.5">{org.institution}</p>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold tracking-widest text-white/25 uppercase shrink-0">{org.period}</span>
                    </div>
                    {org.role && (
                      <p className="text-xs font-semibold uppercase tracking-widest text-white/40 mt-1">{org.role}</p>
                    )}
                  </div>
                  <span className="text-white/20 group-hover:text-white/60 transition-colors shrink-0 text-lg">↗</span>
                </button>
              </FadeUp>
            ))}
          </div>
        </section>
      )}

      {/* ── CERTIFICATIONS ── */}
      {certs.length > 0 && (
        <section className="border-t border-white/10 px-6 md:px-16 py-20 md:py-40 max-w-7xl mx-auto">
          <FadeUp>
            <div className="flex items-end justify-between mb-20">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">Qualifications</span>
                <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-2">Certifications</h2>
              </div>
            </div>
          </FadeUp>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/5">
            {certs.map((cert, i) => (
              <FadeUp key={cert.id} delay={i * 0.07}>
                <div className="group bg-[#0a0a0a] p-8 h-full hover:bg-white/[0.03] transition-colors">
                  <div className="flex flex-col h-full">
                    <p className="text-[11px] font-semibold tracking-[0.25em] text-white/30 uppercase mb-4">
                      {cert.acquired_date
                        ? new Date(cert.acquired_date).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })
                        : '—'}
                    </p>
                    <h3 className="font-black text-xl tracking-tight text-white/80 group-hover:text-white transition-colors flex-1">
                      {cert.name}
                    </h3>
                    {cert.issuer && (
                      <p className="text-sm text-white/40 mt-3">{cert.issuer}</p>
                    )}
                    {cert.credential_url && (
                      <a href={cert.credential_url} target="_blank" rel="noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="mt-4 text-[11px] font-semibold uppercase tracking-widest text-white/30 hover:text-white transition-colors self-start">
                        확인 ↗
                      </a>
                    )}
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </section>
      )}

      {/* ── TIMELINE (구 Process) ── */}
      {timeline.length > 0 && (
        <section className="border-t border-white/10 px-6 md:px-16 py-20 md:py-40 max-w-7xl mx-auto">
          <FadeUp>
            <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">Journey</span>
            <h2 className="font-black text-5xl md:text-7xl tracking-tighter mt-2 mb-20">Timeline</h2>
          </FadeUp>
          <ol className="relative border-l border-white/10 ml-2 md:ml-40 space-y-10">
            {timeline.map((item, i) => {
              const body = (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/25 mb-1">{item.kind}</p>
                  <h3 className="font-black text-lg md:text-2xl tracking-tight text-white/80 group-hover:text-white transition-colors break-keep">{item.title}</h3>
                  {item.sub && <p className="text-sm text-white/40 mt-1">{item.sub}</p>}
                </>
              );
              return (
                <SlideIn key={item.key} from="left" delay={Math.min(i, 6) * 0.05}>
                  <li className="relative pl-8 md:pl-12">
                    <span className={`absolute -left-[5px] top-2 w-2.5 h-2.5 rounded-full ring-4 ring-[#0a0a0a] ${item.kind === 'Award' ? 'bg-amber-300/80' : 'bg-white/40'}`} />
                    <span className="block md:absolute md:-left-40 md:w-32 md:text-right text-[11px] font-semibold tracking-widest text-white/30 mb-1 md:mb-0 md:top-1.5">{item.label}</span>
                    {item.to ? <Link to={item.to} className="group block">{body}</Link> : <div className="group">{body}</div>}
                  </li>
                </SlideIn>
              );
            })}
          </ol>
        </section>
      )}

      {/* ── GOALS ── */}
      {profile?.yearly_goals && profile.yearly_goals.length > 0 && (
        <GoalsSection goals={profile.yearly_goals} />
      )}

      {/* ── CTA ── */}
      <section className="border-t border-white/10 px-6 md:px-16 py-20 md:py-40 max-w-7xl mx-auto text-center">
        <FadeUp>
          <span className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase">Let's Talk</span>
          <h2 className="font-black tracking-tighter mt-4 mb-12 leading-none"
            style={{ fontSize: 'clamp(60px, 9vw, 140px)' }}>
            Work<br />Together?
          </h2>
          <Link to="/contact"
            className="inline-flex items-center gap-4 text-xs font-black uppercase tracking-[0.2em] text-black bg-white px-12 py-6 hover:bg-white/80 transition-colors">
            Get In Touch →
          </Link>
        </FadeUp>
      </section>

      {/* ── SKILL MODAL ── */}
      {selectedSkillGroup && (
        <Modal onClose={() => setSelectedSkillGroup(null)}>
          <p className="text-[11px] font-semibold tracking-[0.3em] text-white/30 uppercase mb-2">Expertise</p>
          <h2 className="font-black text-3xl tracking-tight mb-8">{selectedSkillGroup.category}</h2>
          <div className="space-y-2">
            {selectedSkillGroup.skills.map((s, i) => {
              const item = normalizeSkill(s);
              return (
                <div key={i} className="py-4 border-b border-white/5">
                  <div className="flex items-center gap-4 mb-1">
                    <span className="text-[11px] font-black text-white/20 w-6 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-white/90 font-semibold">{item.name}</span>
                  </div>
                  {item.desc && (
                    <p className="text-white/40 text-sm leading-relaxed pl-10">{item.desc}</p>
                  )}
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {/* ── ORG MODAL ── */}
      {selectedOrg && (
        <Modal onClose={() => setSelectedOrg(null)}>
          <div className="flex items-center gap-5 mb-8">
            <img
              src={selectedOrg.logo_url || '/favicon.svg'}
              alt={selectedOrg.name}
              className={`w-16 h-16 rounded ${selectedOrg.logo_url ? 'object-cover' : 'object-contain p-2 bg-white/5'}`}
            />
            <div>
              <h2 className="font-black text-2xl tracking-tight">{selectedOrg.name}</h2>
              {selectedOrg.institution && (
                <p className="text-[11px] font-semibold tracking-widest text-white/30 uppercase mt-1">{selectedOrg.institution}</p>
              )}
            </div>
          </div>
          <div className="space-y-5">
            {selectedOrg.role && (
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-white/25 uppercase mb-1">Role</p>
                <p className="text-white/70 font-medium">{selectedOrg.role}</p>
              </div>
            )}
            {selectedOrg.period && (
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-white/25 uppercase mb-1">Period</p>
                <p className="text-white/70 font-medium">{selectedOrg.period}</p>
              </div>
            )}
            {selectedOrg.description && (
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-white/25 uppercase mb-2">Description</p>
                <p className="text-white/60 leading-relaxed">{selectedOrg.description}</p>
              </div>
            )}
            {selectedOrg.link_url && (
              <a href={selectedOrg.link_url} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 mt-4 text-xs font-black uppercase tracking-widest text-white border border-white/20 px-6 py-3 hover:bg-white hover:text-black transition-all">
                방문하기 ↗
              </a>
            )}
          </div>
        </Modal>
      )}

    </main>
  );
}
