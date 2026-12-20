import config from '../site.config.json'

const channels = [
  ['YouTube', 'Watch the videos', <path key="yt" fillRule="evenodd" d="M12 4C2 4 1 4 1 12s1 8 11 8 11 0 11-8-1-8-11-8ZM10 8.5l6 3.5-6 3.5z"/>],
  ['Discord', 'Join the discussion', <path key="dc" fillRule="evenodd" d="M5 5Q7 4 9 3.8L10 5h4l1-1.2Q17 4 19 5q4 5 4 12-2 2-6 3l-1.5-2 2.5-1.3-.5-.6q-5.5 2.7-11 0l-.5.6L8.5 18 7 20q-4-1-6-3Q1 10 5 5Zm3.5 5a1.9 2.2 0 1 0 .01 0Zm7 0a1.9 2.2 0 1 0 .01 0Z"/>],
  ['Instagram', 'Browse chart breakdowns', <g key="ig"><g fill="none" stroke="currentColor" strokeWidth="2"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.5"/></g><circle cx="18" cy="6.3" r="1.3"/></g>]
]

export default function Social({ expanded = false }) {
  return <div className={expanded ? 'channels' : 'socials'}>
    {channels.map(([name, action, icon]) =>
      <a key={name} href={config[name.toLowerCase()]} target="_blank" rel="noopener noreferrer" title={name} aria-label={expanded ? undefined : name}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{icon}</svg>
        {expanded && <><strong>{name}</strong><span>{action}</span><i aria-hidden="true">↗</i></>}
      </a>
    )}
  </div>
}
