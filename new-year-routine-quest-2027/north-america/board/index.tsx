import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Avatar, Button, Card, CarouselControls, Dialog, Image, Link, Tabs } from '@/components/merach-ui';
import { Heart, Play, ThumbsUp } from 'lucide-react';
import systemStyles from './system.css?inline';
import boardStyles from './board.css?inline';

interface Entry {
  id: string;
  title: string;
  author: string;
  date: string;
  equipment: string;
  collection: string;
  cover: string;
  liked: boolean;
  count: string;
  sourceId?: string;
  duration?: string;
}
interface Actions {
  play: (id: string, autoplay?: boolean) => void;
  toggle: (id: string) => void;
}

function VideoCard({ entry, rank, play, toggle }: Actions & { entry: Entry; rank?: number }) {
  const example = rank === undefined;
  const like = <Button size="sm" variant="ghost" aria-label={'Like ' + entry.title} aria-pressed={entry.liked}
    onClick={() => toggle(entry.id)}
    icon={example ? <ThumbsUp aria-hidden size={15} fill={entry.liked ? 'currentColor' : 'none'}/> :
      <Heart className="heart" size={18} fill={entry.liked ? 'currentColor' : 'none'}/>}>
    <span aria-live="polite">{entry.count}</span>
  </Button>;
  return <Card className="video-card" padded={false} ariaLabel={'Preview ' + entry.title} onClick={() => play(entry.id)}>
    <div className="cover">
      <Image src={entry.cover} alt="" width="100%" aspectRatio="3 / 2" radius="none"/>
      {!example && <span className="rank">#{rank}</span>}
      <span className="play"><Play aria-hidden size={15} fill="currentColor"/></span>
    </div>
    <div className="details">
      <h4 title={entry.title}>{entry.title}</h4>
      <p>Equipment: <Link variant="brand" href={'https://merachfit.com/collections/' + entry.collection}>
        {entry.equipment}
      </Link></p>
      <footer data-creator={entry.sourceId ?? entry.id}>
        <Avatar name={entry.author} src={entry.cover} alt="" size={32}/>
        <div className="creator">
          <span>@{entry.author}</span>
          <span>{entry.date}</span>
        </div>
        {like}
      </footer>
    </div>
  </Card>;
}

const categories = [
  { key: 'all', label: 'All', collections: [] },
  { key: 'walk', label: 'Walk & run', collections: ['walking-pad', 'treadmills'] },
  { key: 'row', label: 'Rowing', collections: ['rowing-machines'] },
  { key: 'ride', label: 'Cycling', collections: ['indoor-cycling-bikes'] }
];

// Inside the shadow root, document.activeElement is the host. Use the actual key target
// to wrap focus between the dialog's close button and the last visible film action.
function wrapLibraryFocus(event: React.KeyboardEvent) {
  if (event.key !== 'Tab' || event.defaultPrevented || !(event.target instanceof HTMLElement)) return;
  const dialog = event.target.closest('dialog');
  if (!dialog) return;
  const buttons = dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled, [tabindex="-1"])');
  const first = buttons[0];
  const last = buttons[buttons.length - 1];
  if (event.target === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function FilmLibrary({ entries, play, toggle, close }: Actions & { entries: Entry[]; close: () => void }) {
  const [category, setCategory] = useState('all');
  const items = categories.map(({ key, label, collections }) => ({
    key, label,
    content: category === key && <ul className="film-flow">
      {entries.filter(clip => key === 'all' || collections.includes(clip.collection)).map(clip =>
        <li key={clip.id} className="film-tile" data-film={clip.sourceId}>
          <button type="button" className="film-open" aria-haspopup="dialog"
            aria-label={`Play ${clip.title} by @${clip.author}, ${clip.duration}`}
            onClick={() => play(clip.id, true)}>
            <img className="film-poster" src={clip.cover} alt="" loading="lazy"/>
            <span className="film-duration"><Play aria-hidden size={10} fill="currentColor"/>{clip.duration}</span>
            <span className="film-info">
              <strong>{clip.title}</strong>
              <span data-creator={clip.sourceId}>
                <Avatar name={clip.author} src={clip.cover} alt="" size={24}/>@{clip.author}
              </span>
            </span>
          </button>
          <Button variant="ghost" size="sm" className="film-like" aria-pressed={clip.liked}
            aria-label={'Like ' + clip.title} onClick={() => toggle(clip.id)}
            icon={<ThumbsUp size={15} aria-hidden fill={clip.liked ? 'currentColor' : 'none'}/>}>
            <span aria-live="polite">{clip.count}</span>
          </Button>
        </li>
      )}
    </ul>
  }));
  return <Dialog open preset="store" className="film-library" title="Filming examples"
    closeLabel="Close filming examples" onClose={close} showActions={false}>
    <Tabs ariaLabel="Workout type" items={items} value={category} onChange={setCategory}/>
  </Dialog>;
}

type Layout = 'leaderboard' | 'examples';

function Board({ entries, layout, ...actions }: Actions & { entries: Entry[]; layout: Layout }) {
  const examples = layout === 'examples';
  const [libraryOpen, setLibraryOpen] = useState(false);
  const track = useRef<HTMLOListElement>(null);
  const [stops, setStops] = useState([0]);
  const [page, setPage] = useState(0);

  // Measure real card positions so native swipes, keyboard focus and the pager agree.
  useLayoutEffect(() => {
    const el = track.current!;
    let positions: number[] = [];
    function sync() {
      if (!el.clientWidth) return;
      const x = el.scrollLeft;
      setPage(positions.reduce((best, value, i) =>
        Math.abs(x - value) < Math.abs(x - positions[best]) ? i : best, 0));
    }
    function measure() {
      if (!el.clientWidth) return;
      const cards = Array.from(el.children) as HTMLElement[];
      const last = el.scrollWidth - el.clientWidth;
      const snaps = cards.filter(card => getComputedStyle(card).scrollSnapAlign !== 'none');
      positions = [...new Set(snaps.map(card => Math.min(card.offsetLeft - cards[0].offsetLeft, last)))];
      setStops(positions);
      sync();
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener('scroll', sync);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', sync);
    };
  }, [entries.length]);

  const controls = <div className="controls">
    <CarouselControls count={stops.length} activeIndex={page}
      ariaLabel={examples ? 'Filming example slides' : 'Leaderboard pages'}
      showArrows={false} onChange={index => track.current?.scrollTo({ left: stops[index] })}/>
  </div>;

  return <div className={'board ' + layout} onKeyDown={libraryOpen ? wrapLibraryFocus : undefined}>
    <div className="heading">
      <h3>{examples ? 'Creator spotlight' : 'Full leaderboard'}</h3>
      {!examples && <p>Sample entries · Likes do not affect judging.</p>}
    </div>
    {!examples && controls}
    <ol ref={track} aria-label={examples ? 'Filming examples' : 'Ranked workout videos'}>
      {entries.map((entry, i) => <li key={entry.id}>
        <VideoCard rank={examples ? undefined : i + 1} entry={entry} {...actions}/>
      </li>)}
    </ol>
    {examples && <>
      {controls}
      <Button className="more" variant="ghost" size="sm" aria-haspopup="dialog"
        onClick={() => setLibraryOpen(true)}>
        View More &gt;
      </Button>
    </>}
    {libraryOpen && <FilmLibrary entries={entries} {...actions} close={() => setLibraryOpen(false)}/>}
  </div>;
}

// Isolate the component library's theme and preflight from the campaign page.
function createMerachRoot(host: HTMLElement) {
  if (!document.getElementById('wv-properties')) {
    const properties = document.createElement('style');
    properties.id = 'wv-properties';
    properties.textContent = systemStyles.match(/@property\s+--tw-[^{]+\{[^}]*\}/g)?.join('\n') || '';
    document.head.append(properties);
  }
  const shadow = host.attachShadow({mode: 'open'});
  const styles = document.createElement('style');
  styles.textContent = systemStyles.replaceAll(':root', '.merach-root') + '\n' + boardStyles;
  const container = document.createElement('div');
  container.className = 'merach-root';
  shadow.append(styles, container);
  return createRoot(container);
}

// Keep the existing campaign markup and video players mounted in the two library panels.
export function mountTabs(host: HTMLElement, onChange: (key: string) => void) {
  const root = createMerachRoot(host);
  const items = [
    { key: 'liked', label: <span id="wv-liked">Most liked</span>, content: <slot name="liked"/> },
    { key: 'examples', label: <span id="wv-examples">Filming examples</span>, content: <slot name="examples"/> }
  ];
  function select(key: string) {
    flushSync(() => root.render(
      <div className="workout-videos">
        <slot name="heading"/>
        <Tabs className="wv-tabs" variant="segmented" segmentSize="scene" ariaLabel="Workout videos"
          items={items} value={key} onChange={select}/>
      </div>
    ));
    onChange(key);
  }
  return select;
}

export function mount(host: HTMLElement, entries: Entry[], actions: Actions, layout: Layout = 'leaderboard') {
  const root = createMerachRoot(host);
  const update = (items: Entry[]) => root.render(<Board entries={items} layout={layout} {...actions}/>);
  flushSync(() => update(entries));
  return update;
}
