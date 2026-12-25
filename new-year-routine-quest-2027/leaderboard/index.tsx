import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Button, Card, Dialog, Empty, Image, Link, List, Tabs, formatThousands } from '@/components/merach-ui';
import { Play, Heart, ChevronRight, ArrowLeft, LayoutGrid, ListVideo, Trophy, Clapperboard } from 'lucide-react';
import { sampleEntries, type Clip, type Entry, type Copy } from './preview';
import systemStyles from './system.css?inline';
import galleryStyles from './gallery.css?inline';

interface Props {
  lang: 'zh' | 'en';
  examples: Clip[];
  approved: Clip[];
  initialTab: string;
  onTabChange: (key: string) => void;
}
type Ranked = Entry & { rank: number; liked: boolean };
type Translate = (zh: string, en: string) => string;
const storageKey = 'merach-gallery-local-likes-v1';
const number = (rank: number) => String(rank).padStart(2,'0');

function readLikes(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
  } catch { return []; }
}

function Like({entry, toggle, t}: {entry: Ranked; toggle?: (id: string) => void; t: Translate}) {
  const id = useId();
  const title = t(...entry.heading);
  const count = formatThousands(String(entry.likes));
  const heart = <Heart aria-hidden fill={entry.liked ? 'currentColor' : 'none'} size={20}/>;
  return <span className="like">
    {toggle ? <Button id={id} preset="nav" aria-pressed={entry.liked}
      aria-label={t('点赞「'+title+'」','Like '+title)}
      onClick={() => toggle(entry.id)} icon={heart}/> : heart}
    {toggle ? <label htmlFor={id} aria-live="polite" className="tabular-nums">{count}</label>
      : <span className="tabular-nums">{count}</span>}
  </span>;
}

function WorkoutCard({clip, t, play, ranking, toggle}: {
  clip: Clip; t: Translate; play: () => void; ranking?: Ranked; toggle?: (id: string) => void;
}) {
  const title = t(...clip.heading);
  const by = clip.author ? '@'+clip.author : t('活动投稿','Challenge entry');
  return <Card padded={false} hoverable onClick={play} ariaLabel={t('播放：','Play: ')+title+' '+by}>
    <div className="workout">
      <Image width="100%" aspectRatio="10 / 13" fit="cover" radius="none" src={clip.cover} alt=""/>
      {ranking && <span className="place tabular-nums"><span>{number(ranking.rank)}</span></span>}
      <Play className="watch" aria-hidden fill="currentColor" strokeWidth={1.5}/>
      <div className="caption">
        <h3>{title}</h3>
        <div className="meta">
          <span className="byline" title={by}>{by}</span>
          {ranking && <Like entry={ranking} t={t} toggle={toggle}/>}
        </div>
      </div>
    </div>
  </Card>;
}

function LayoutPicker({layout, change, t}: {layout: string; change: (value: string) => void; t: Translate}) {
  return <div className="layout-switch">
    <Tabs variant="segmented" segmentSize="scene" ariaLabel={t('运动视频布局','Workout video layout')}
      value={layout} onChange={change} items={[
        {key:'1', label:<span className="layout-label"><LayoutGrid size={16} aria-hidden/>{t('方案 1','Layout 1')}</span>},
        {key:'2', label:<span className="layout-label"><ListVideo size={16} aria-hidden/>{t('方案 2','Layout 2')}</span>}
      ]}/>
  </div>;
}

function Spotlight({clips, play, toggle, t}: {
  clips: (Clip | Ranked)[]; play: (clip: Clip) => void;
  toggle?: (id: string) => void; t: Translate;
}) {
  const [lead, ...rest] = clips;
  if (!lead) return null;
  const leader = 'rank' in lead ? lead : undefined;
  const title = t(...lead.heading);
  return <div className="spotlight">
    <div className="feature">
      <Card padded={false} hoverable onClick={() => play(lead)}
        ariaLabel={t('播放视频：','Play video: ')+title}>
        <div className="feature-poster">
          <div className={'feature-art'+(leader ? '' : ' example-art')}>
            <Image width="100%" aspectRatio={leader ? '10 / 13' : '9 / 16'} fit="cover" radius="none"
              src={lead.cover} alt=""/>
          </div>
          <div className="feature-copy">
            <div className="feature-kicker">
              {leader ? <><Trophy aria-hidden/>{t('人气榜首','Most liked')}</> :
                <><Clapperboard aria-hidden/>{t('创作者示范','Creator spotlight')}</>}
            </div>
            <h3>{title}</h3>
            {lead.author && <span className="feature-author">@{lead.author}</span>}
            {leader && <Like entry={leader} t={t} toggle={toggle}/>}
          </div>
          <Play className="feature-play" aria-hidden fill="currentColor" strokeWidth={1.5}/>
        </div>
      </Card>
    </div>
    {rest.length>0 && <div className="queue">
      <List items={rest.map(clip => {
        const entry = 'rank' in clip ? clip : undefined;
        return {
          key: clip.id || clip.video,
          avatar: <span className="queue-media">
            {entry && <span className="queue-rank tabular-nums">{number(entry.rank)}</span>}
            <span className="queue-thumb">
              <Image src={clip.cover} alt="" width="var(--thumb-width)" height="var(--thumb-height)" radius="md" fit="cover"/>
              <Play aria-hidden className="queue-play" size={16} fill="currentColor" />
            </span>
          </span>,
          title:<span className="queue-info">
            <span className="queue-title">{t(...clip.heading)}</span>
            {clip.author && <span className="queue-author">@{clip.author}</span>}
          </span>,
          extra: entry && <Like entry={entry} toggle={toggle} t={t}/>,
          onClick: () => play(clip)
        };
      })}/>
    </div>}
  </div>;
}

function Player({clip,t}: {clip: Clip; t: Translate}) {
  const [failed,setFailed] = useState(false);
  return failed ? <Empty status="network" title={t('视频暂时无法播放','Video unavailable')}
    action={<Button onClick={() => setFailed(false)}>{t('重试','Try again')}</Button>}/> :
    <video className="workout-video" aria-label={t(...clip.heading)} controls autoPlay playsInline
      tabIndex={0} poster={clip.cover || undefined} src={clip.video} onError={() => setFailed(true)} />;
}

function Gallery({lang, examples, approved, initialTab, onTabChange}: Props) {
  const t: Translate = (zh,en) => lang==='zh' ? zh : en;
  const [tab, setTab] = useState(initialTab);
  const [layout, setLayout] = useState(() =>
    new URLSearchParams(location.search).get('videoLayout') === '2' ? '2' : '1');
  const changeLayout = (key: string) => {
    setLayout(key);
    const url = new URL(location.href);
    if (key==='2') url.searchParams.set('videoLayout',key);
    else url.searchParams.delete('videoLayout');
    history.replaceState(history.state,'',url);
  };
  const [likes, setLikes] = useState(readLikes);
  const [full, setFull] = useState(false);
  const [playing, setPlaying] = useState<Clip>();
  const list = useRef<HTMLDivElement>(null);
  const lastRow = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!full) lastRow.current = null;
    if (!playing && lastRow.current !== null) {
      list.current?.querySelectorAll('li')[lastRow.current]?.querySelector('button')?.focus();
      lastRow.current = null;
    }
  }, [full, playing]);
  const local = ['127.0.0.1','localhost','[::1]'].includes(location.hostname) || location.protocol==='file:';
  const pagesPath = '/merach-pages/new-year-routine-quest-2027/';
  const pagesPreview = location.origin === 'https://wekobear.github.io' &&
    (location.pathname === pagesPath || location.pathname === pagesPath + 'index.html');
  const demo = (local || pagesPreview) && !approved.length && !new URLSearchParams(location.search).has('empty');
  const entries: Entry[] = demo ? sampleEntries(examples) : approved.flatMap(clip => {
    const count = clip.metrics?.likes;
    return clip.id && typeof count==='number' && Number.isSafeInteger(count) && count>=0
      ? [{...clip, id:clip.id, likes:count}] : [];
  });
  const board: Ranked[] = entries.map(entry => {
    const liked = demo && likes.includes(entry.id);
    return {...entry, liked, likes:entry.likes + Number(liked)};
  }).sort((a,b) => b.likes-a.likes).map((entry,i) => ({...entry,rank:i+1}));
  const toggle = demo ? (id: string) => {
    const next = likes.includes(id) ? likes.filter(item => item!==id) : [...likes,id];
    setLikes(next);
    try { localStorage.setItem(storageKey,JSON.stringify(next)); } catch { /* Private mode can be memory-only. */ }
  } : undefined;
  const hint: Copy = ['按点赞数排名，获奖者由评委选出。','Ranked by likes. Judges pick winners.'];
  const current = board.find(item => item.id===playing?.id && playing?.id);
  const sampleLabel = t('示例数据','Sample data');
  const top = board.slice(0,4);
  const ranking = <>
    <div className="hint"><p>{t(...hint)}</p>{demo && <span>{sampleLabel}</span>}</div>
    {board.length ? <>
      {layout==='2' ? <Spotlight clips={top} t={t} play={setPlaying} toggle={toggle}/> :
      <div className="gallery-grid">
        {top.map(item => <WorkoutCard key={item.id} clip={item} ranking={item} t={t}
          toggle={toggle} play={() => setPlaying(item)}/>)}
      </div>}
      {board.length>4 && <div className="more">
        <Button variant="ghost" aria-haspopup="dialog" onClick={() => setFull(true)}
          iconRight={<ChevronRight size={16} color="var(--merach-primary-text)" strokeWidth={2.5}/>}>
          <span className="brand-copy">{t('查看完整榜单','View full leaderboard')}</span>
        </Button>
      </div>}
    </> : <Empty title={t('人气榜即将开放','Rankings coming soon')}
      description={t('作品通过审核并有点赞数据后，会显示在这里。','Approved entries with verified likes will appear here.')}
      action={<Link variant="brand" href="#submit">{t('上传你的运动视频','Submit your video')}</Link>}/>}
  </>;
  const examplesPanel = <>
    <p className="hint">{t('看看创作者如何拍摄。这些示范不参与排名。','See how creators film their workouts. Examples are not ranked.')}</p>
    {layout==='2' ? <Spotlight clips={examples} play={setPlaying} t={t}/> :
    <div className="gallery-grid">
      {examples.map(c => <WorkoutCard clip={c} key={c.video} t={t} play={() => setPlaying(c)}/>)}
    </div>}
  </>;
  const closeLabel = t('关闭','Close');
  const listTitle = t('投稿人气榜','Most liked');
  return <div className="mv3-wrap workout-gallery">
    <div className="gallery-title">
      <h2 className="mv3-heading">{lang==='zh' ? '运动视频' :
        <><span className="title-prefix">Workout </span>Videos</>}</h2>
      <LayoutPicker layout={layout} change={changeLayout} t={t}/>
    </div>
    <Tabs variant="line" ariaLabel={t('运动视频','Workout videos')} value={tab} onChange={key => { setTab(key); onTabChange(key); }}
      items={[{key:'ranking',label:listTitle,content:ranking},
              {key:'examples',label:t('拍摄示范','Filming examples'),content:examplesPanel}]}/>
    <Dialog open={full||!!playing} preset="store" showActions={false} closeLabel={closeLabel}
      onClose={() => { setPlaying(undefined); setFull(false); }}
      title={playing ? t(...playing.heading) : listTitle}
      description={playing
        ? (current && demo ? t('演示播放 · 视频为同类器材示范','Preview · Sample workout for this equipment')
                            : (playing.author ? '@'+playing.author : undefined))
        : (demo ? sampleLabel+' · ' : '')+t('点赞排名不影响评奖。','Likes do not affect judging.')}>
      {playing ? <>
        <Player key={playing.video} clip={playing} t={t}/>
        <div className="player-info">
          {full ? <Button variant="ghost" icon={<ArrowLeft/>} onClick={() => setPlaying(undefined)}>
            {t('返回榜单','Back to list')}</Button> : current?.author && <span>@{current.author}</span>}
          {current && <Like entry={current} t={t} toggle={toggle}/>}
        </div>
      </> : <div className="rank-list" ref={list}>
        <List size="sm" bordered={false} items={board.map(entry => ({
          key:entry.id, avatar:<span className="rank-number tabular-nums">{number(entry.rank)}</span>,
          title:t(...entry.heading),description:entry.author ? '@'+entry.author : undefined,
          onClick:()=>{lastRow.current = entry.rank - 1; setPlaying(entry);}, extra:<Like t={t} entry={entry} toggle={toggle}/>
        }))}/>
      </div>}
    </Dialog>
  </div>;
}

// Keep the design system's Tailwind preflight separate from the existing non-React page.
// Only rebase root selectors to the shadow tree. No component selector or property overrides.
export function mount(host: HTMLElement, props: Props) {
  // Chromium only registers Tailwind's non-inheriting @property defaults in the document.
  // Keep all normal rules (including preflight and the component styles) inside the shadow root.
  const properties = document.createElement('style');
  properties.textContent = systemStyles.match(/@property\s+--tw-[^{]+\{[^}]*\}/g)?.join('\n') || '';
  document.head.append(properties);
  const shadow = host.attachShadow({mode:'open'});
  const styles = document.createElement('style');
  styles.textContent = systemStyles.replaceAll(':root','.merach-root') + '\n' + galleryStyles;
  const container = document.createElement('div');
  container.className = 'merach-root';
  shadow.append(styles, container);
  const root = createRoot(container);
  flushSync(() => root.render(<Gallery {...props}/>));
  return () => { root.unmount(); properties.remove(); };
}
