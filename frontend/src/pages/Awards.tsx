import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { awardsApi } from '../api';
import { useLang } from '../context/LanguageContext';
import type { Award } from '../types';

export default function Awards() {
  const [awards, setAwards] = useState<Award[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    awardsApi.list().then(setAwards).catch(() => setFailed(true)).finally(() => setLoading(false));
  }, []);

  return (
    <main className="bg-[#0a0a0a] text-white min-h-screen">
      <div className="px-6 md:px-12 pt-32 pb-16 max-w-7xl mx-auto">
        <div className="border-b border-white/10 pb-12 mb-16">
          <span className="text-xs font-semibold tracking-[0.3em] text-white/30 uppercase">Recognition</span>
          <h1 className="font-black text-[10vw] tracking-tighter leading-none mt-2">{t('awards')}</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-32">
            <div className="w-6 h-6 border border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        ) : awards.length === 0 ? (
          <div className="text-center py-32 text-white/20 text-sm uppercase tracking-widest">{t(failed ? 'loadError' : 'noAwards')}</div>
        ) : (
          <div className="divide-y divide-white/10">
            {awards.map(a => (
              <article key={a.id} className="bg-[#0a0a0a] flex flex-col md:flex-row gap-3 md:gap-12 py-10">
                <span className="text-xs font-semibold tracking-widest text-white/30 shrink-0 w-24 md:pt-2">
                  {a.awarded_date ? a.awarded_date.slice(0, 7).replace('-', '.') : '—'}
                </span>
                <div className="flex-1 min-w-0">
                  <h2 className="font-black text-2xl md:text-3xl tracking-tight break-keep">{a.title}</h2>
                  <p className="text-white/50 mt-2 break-keep">
                    {a.competition}{a.organizer && <span className="text-white/30"> · {a.organizer}</span>}
                  </p>
                  {a.description && (
                    <p className="text-white/40 leading-relaxed mt-5 whitespace-pre-line break-keep">{a.description}</p>
                  )}
                  {(a.project_id || a.link_url) && (
                    <div className="flex flex-wrap gap-6 mt-6">
                      {a.project_id && (
                        <Link to={`/projects/${a.project_id}`}
                          className="text-xs font-semibold uppercase tracking-widest text-white hover:text-white/60 transition-colors">
                          {t('viewProject')}
                        </Link>
                      )}
                      {a.link_url && (
                        <a href={a.link_url} target="_blank" rel="noreferrer"
                          className="text-xs font-semibold uppercase tracking-widest text-white/40 hover:text-white transition-colors">
                          {t('visitLink')} ↗
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
