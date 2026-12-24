import { useEffect, useState } from 'react';
import { organizationsApi } from '../api';
import { useLang } from '../context/LanguageContext';
import type { Organization } from '../types';

export default function Activities() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    organizationsApi.list().then(setOrgs).catch(() => setFailed(true)).finally(() => setLoading(false));
  }, []);

  return (
    <main className="bg-[#0a0a0a] text-white min-h-screen">
      <div className="px-6 md:px-12 pt-32 pb-16 max-w-7xl mx-auto">
        <div className="border-b border-white/10 pb-12 mb-16">
          <span className="text-xs font-semibold tracking-[0.3em] text-white/30 uppercase">Organizations</span>
          <h1 className="font-black text-[10vw] tracking-tighter leading-none mt-2">{t('activities')}</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-32">
            <div className="w-6 h-6 border border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        ) : orgs.length === 0 ? (
          <div className="text-center py-32 text-white/20 text-sm uppercase tracking-widest">{t(failed ? 'loadError' : 'noActivities')}</div>
        ) : (
          <div className="divide-y divide-white/10">
            {orgs.map(org => (
              <article key={org.id} className="bg-[#0a0a0a] flex flex-col md:flex-row gap-6 md:gap-12 py-10">
                <img
                  src={org.logo_url || '/favicon.svg'}
                  alt={org.name}
                  className={`w-16 h-16 rounded shrink-0 ${org.logo_url ? 'object-cover' : 'object-contain p-2 bg-white/5'}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-2">
                    <h2 className="font-black text-2xl md:text-3xl tracking-tight break-keep">{org.name}</h2>
                    {org.period && <span className="text-xs font-semibold tracking-widest text-white/30 shrink-0">{org.period}</span>}
                  </div>
                  {(org.institution || org.role) && (
                    <p className="text-white/50 mt-2 break-keep">{[org.institution, org.role].filter(Boolean).join(' · ')}</p>
                  )}
                  {org.description && (
                    <p className="text-white/40 leading-relaxed mt-5 whitespace-pre-line break-keep">{org.description}</p>
                  )}
                  {org.link_url && (
                    <a href={org.link_url} target="_blank" rel="noreferrer"
                      className="inline-block mt-6 text-xs font-semibold uppercase tracking-widest text-white/40 hover:text-white transition-colors">
                      {t('visitLink')} ↗
                    </a>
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
