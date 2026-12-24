import {ArrowUp, ArrowUpRight, ArrowRight, Check, Plus, X, Box, ChevronDown, Sparkles, Globe, Bike, Waves, Dumbbell, Footprints, MoveRight} from 'lucide'
import {rooms, storage, activities, all, filterProducts, recommend, toggleComparison, dimension, area, price} from './guidance.js'
import {defaultRoom} from './layout.js'
import {makeSpace} from './Space.jsx'

function jump(id) {
  requestAnimationFrame(()=>{
    const target=document.getElementById(id)
    target.focus({preventScroll:true})
    target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  })
}

export function makeCampaign(React,{Button,Collapse},asset,Icon,Context) {
  const {useState,useContext,useRef,useEffect,useLayoutEffect}=React
  const Store=React.createContext(null)
  const image=path=>asset('./assets/'+path)
  const photo=p=>image('small-space/'+p.image)
  const iconFor={Walking:Footprints,Rowing:Waves,Cycling:Bike,Strength:Dumbbell}

  function ProductLink({item,children,className='action solid'}) {
    const {t}=useContext(Store)
    return <a className={className} href={item.url} target="_blank" rel="noopener noreferrer">
      {children||t('查看商品','View Product')}<Icon i={ArrowUpRight} size={16}/>
    </a>
  }
  function CompareButton({id,studio=false}) {
    const {t,checked,toggle}=useContext(Store)
    const active=checked.includes(id),full=checked.length===3&&!active
    return <Button variant="outline" shape="rounded" className={studio?'action stroked':'action check-item'}
      data-compare={id} aria-pressed={active} disabled={full} onClick={()=>toggle(id)}
      title={full?t('请先移除一款','Remove a model to add another'):undefined}>
      <Icon i={active?Check:Plus} size={16}/>{active?t('已加入','Added'):t('对比','Compare')}
    </Button>
  }
  const Space=makeSpace(React,Store,Icon,photo,ProductLink,CompareButton)

  function Product({item:p,badge}) {
    const {t,label,preview,cm}=useContext(Store)
    return <article className={(p.image?'featured':'compact')+(badge?' matched':'')} data-product={p.id}>
      {p.image?<button className="preview" data-try={p.id} onClick={()=>preview(p.id)}>
        <img src={photo(p)} alt={p.name}/>
        <span><Icon i={Box} size={16}/>{t('3D 试摆','Preview in 3D')}</span>
      </button>:<div className="activity-mark"><Icon i={iconFor[p.type]} size={24}/></div>}
      {badge&&<b className="badge" data-badge={badge}>{badge==='pick'?t('首选','Top Pick'):t('推荐搭配','Pair With')}</b>}
      <div className="product-name">
        <h3>{p.name}</h3>
        <p>{label(p.method)}{p.open?' · '+area(p.open,cm):''}</p>
      </div>
      <div className="product-actions">
        {p.price!=null&&<strong>{price(p)}</strong>}
        <ProductLink item={p} className="action see-product"/>
        <CompareButton id={p.id}/>
      </div>
    </article>
  }

  function Catalog() {
    const {t,label,filters,changeFilters,room,sku,products,product}=useContext(Store)
    const [match,setMatch]=useState(false)
    const list=filterProducts(products,filters)
    const {pick,pair}=recommend(list,filters.room==='All'?room:filters.room,sku)
    const outside=pair&&!list.some(p=>p.id===pair)
    const fields=[
      ['room',t('空间','Space'),Object.entries(rooms).map(([k,v])=>[k,t(...v.label)])],
      ['method',t('收纳','Storage'),storage.map(k=>[k,label(k)])],
      ['type',t('目标','Goal'),Object.entries(activities).map(([k,v])=>[k,t(...v)])]
    ]
    const filtered=Object.values(filters).some(v=>v!=='All')
    const badges=match&&pick?{[pick]:'pick',[pair]:'pair'}:{}
    const rank=p=>p.id===pick?0:p.id===pair?1:2
    const cards=match?[...list].sort((a,b)=>rank(a)-rank(b)):list
    const card=p=><Product item={p} key={p.id} badge={badges[p.id]}/>
    return <section className="workbench wrap" id="shop" tabIndex={-1}>
      <div className="shop-heading">
        <h2>{t('选购器材','Shop equipment')} <span aria-live="polite">({list.length})</span></h2>
        <Button className="action match" aria-pressed={match} data-match="" onClick={()=>setMatch(!match)} disabled={!pick}>
          <Icon i={Sparkles}/>{match?t('取消推荐','Clear match'):t('帮我选','Quick match')}
        </Button>
      </div>
      <div className="facets">
        {fields.map(([key,name,options])=><label key={key} data-active={filters[key]!=='All'}>
          <span>{name}</span><select value={filters[key]} data-select={key}
            onChange={e=>changeFilters({...filters,[key]:e.target.value})}>
            <option value="All">{t('全部','All')}</option>
            {options.map(([k,v])=><option value={k} key={k}>{v}</option>)}
          </select><Icon i={ChevronDown} size={16}/>
        </label>)}
        {filtered&&<button className="text-action" data-clear="" onClick={()=>changeFilters(all)}><Icon i={X} size={16}/>{t('清空筛选','Clear filters')}</button>}
      </div>
      {pick?<div className="suggestion" aria-live="polite">
        <span>{match?t('首选','Top Pick'):t('搭配建议','Pairing idea')} <b>{pick}</b></span>
        <Icon i={match?MoveRight:Plus} size={16}/>
        <ProductLink item={product(pair)} className="pair-link">{match&&outside?t('推荐搭配 · ','Pair With · '):''}{product(pair).name}</ProductLink>
        <small>{outside&&match?t('搭配款在筛选范围外。','Companion outside filters. '):''}{t('仅供参考。单独销售，无捆绑或折扣。','Suggestion only. Sold separately, no bundle or discount.')}</small>
      </div>:<p className="empty" role="status">{t('没有符合这些条件的器材，请调整或清空筛选。','No matches. Change a filter or clear filters to see all equipment.')}</p>}
      <div className="catalog">
        {match&&cards.slice(0,outside?1:2).map(card)}
        {cards.filter(p=>p.image&&!badges[p.id]).map(card)}
        {cards.filter(p=>!p.image&&!badges[p.id]).map(card)}
      </div>
      <p className="note">{t('仅列出已有的美国参考价和原图。占地只计机身。请到商品页核实价格、库存、规格及安全净空。','US reference prices and photos shown where available. Footprints exclude exercise clearance. Check product pages for prices, stock and specifications.')}</p>
    </section>
  }

  function Comparison() {
    const {checked,t,product,toggle,reset,label,cm}=useContext(Store)
    const drawer=useRef(null)
    const bar=useRef(null)
    useLayoutEffect(()=>{
      const node=bar.current
      const page=node.closest('.gym')
      const studio=document.getElementById('studio')
      // Keep the row's real height when it leaves flow so the boundary never
      // moves in response to docking. Measure again on resize or locale changes.
      const position=()=>node.toggleAttribute('data-floating',studio.getBoundingClientRect().bottom<=0)
      function measure(){
        page.style.setProperty('--compare-height',node.offsetHeight+'px')
        position()
      }
      measure()
      const observer=new ResizeObserver(measure)
      observer.observe(node)
      observer.observe(studio)
      window.addEventListener('scroll',position,{passive:true})
      return ()=>{
        window.removeEventListener('scroll',position)
        observer.disconnect()
        page.style.removeProperty('--compare-height')
      }
    },[])
    const items=checked.map(product)
    const missing=t('查看说明书','Check guide')
    const sizes=(p,key)=>dimension(p[key],cm)||(p.id==='P14'?t('请核实 P14 尺寸','Verify P14 dimensions'):missing)
    const specs=[
      [t('展开（长 × 宽 × 高）','Workout (L × W × H)'),p=>sizes(p,'open')],
      [t('收纳（长 × 宽 × 高）','Stored (L × W × H)'),p=>sizes(p,'store')],
      [t('收纳方式','Storage'),p=>label(p.method)],
      [t('额定承重','Rated capacity'),p=>p.capacity??missing],
      [t('需要插座','Outlet required'),p=>p.outlet?label(p.outlet):missing],
      [t('参考价格','Reference price'),p=>price(p)??t('查看商品页','Check product')],
      [t('特点','Best for'),p=>p.best]
    ]
    function clear(){drawer.current.close();reset()}
    return <>
      <div className="compare-slot">
        <aside ref={bar} className="compare-bar" aria-label={t('待对比','Comparison list')}>
          {items.map(p=><button key={p.id} onClick={()=>toggle(p.id)} aria-label={t('移除 ','Remove ')+p.id}>{p.id}<Icon i={X} size={14}/></button>)}
          <Button className="action solid" onClick={()=>drawer.current.showModal()} aria-haspopup="dialog">{t('对比','Compare')} ({items.length})</Button>
        </aside>
      </div>
      <dialog id="compare" ref={drawer} aria-labelledby="compare-heading" style={{'--count':items.length}}
        onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}>
        <div>
          <div className="drawer-heading">
            <h2 id="compare-heading">{t('型号对比','Compare models')}</h2>
            <button className="text-action" onClick={clear}>{t('重置','Reset')}</button>
            <button aria-label={t('关闭','Close')} onClick={()=>drawer.current.close()}><Icon i={X} size={22}/></button>
          </div>
          <div className="spec-names">{items.map(p=><ProductLink key={p.id} item={p} className="spec-id">{p.id}</ProductLink>)}</div>
          <dl>{specs.map(([name,value])=><div key={name}>
            <dt>{name}</dt>
            {items.map(p=><dd key={p.id} aria-label={p.id+' '+name}>{value(p)}</dd>)}
          </div>)}</dl>
        </div>
      </dialog>
    </>
  }

  function Guides() {
    const {t,apartment,faq,tab,setTab,active,setActive}=useContext(Store)
    const noise=t('脚步、电机和跑台振动可能传到楼下。骑行时注意踩踏和支撑脚，划船时留意水声与滑座声。任何型号均不保证静音。','Footfalls, motors and deck vibration can travel downstairs. Bikes can transmit pedal vibration through the feet. Rowers can produce water and sliding seat sounds. No model is guaranteed silent.')
    const groups=[
      [t('公寓与噪声','Apartment & Noise'),[[apartment[0][0],apartment[0][1]+' '+noise],...apartment.slice(1)]],
      [t('尺寸与收纳','Sizing & Storage'),faq.slice(0,5)]
    ]
    return <section id="faq" className="wrap answers" tabIndex={-1}>
      <h2>{t('公寓与空间常见问题','Apartment & Space FAQ')}</h2>
      <div>
        <div className="segment" role="group" aria-label={t('问题类别','Topics')}>
          {groups.map(([name],i)=><button key={i} data-topic={i} aria-pressed={tab===i} onClick={()=>{setActive([]);setTab(i)}}>{name}</button>)}
        </div>
        <Collapse className="questions" accordion activeKeys={active} onChange={setActive}
          items={groups[tab][1].map(([title,content],i)=>({key:String(i),title,content}))}/>
      </div>
    </section>
  }

  return function Campaign({data}) {
    const {t,zh,go,sku:initial,room:first}=useContext(Context)
    const sku=initial||'W50'
    const [space,setSpace]=useState(first&&first!=='apartment'?first:defaultRoom[sku])
    const [filters,setFilters]=useState(first?{...all,room:first}:all)
    const [checked,setChecked]=useState([])
    const [cm,setCm]=useState(zh)
    const [tab,setTab]=useState(0)
    const [active,setActive]=useState([])
    const [previewKey,setPreviewKey]=useState(0)
    const product=id=>data.products.find(p=>p.id===id)
    function changeFilters(next) {
      setFilters(next)
      if(next.room!=='apartment'&&next.room!=='All')setSpace(next.room)
    }
    function preview(id) {
      go({sku:id,room:space},true)
      setPreviewKey(v=>v+1)
      jump('studio')
    }
    function tips(){setTab(0);setActive(['0']);jump('faq')}
    function browse(){changeFilters(all);jump('shop')}
    useEffect(()=>{
      if(first&&first!=='apartment')setSpace(first)
    },[first])
    return <Store.Provider value={{...data,t,zh,sku,room:space,product,preview,previewKey,tips,
      selectRoom:room=>{changeFilters({...filters,room});go({sku,room},true)},
      selectModel:id=>go({sku:id,room:space},true),
      filters,changeFilters,checked,toggle:id=>setChecked(ids=>toggleComparison(ids,id)),reset:()=>setChecked([]),
      cm,setCm,tab,setTab,active,setActive}}>
      <div className={'gym'+(checked.length>=2?' has-bar':'')}>
        <header className="wrap mast">
          <a href="https://merachfit.com"><img alt="MERACH" width="140" height="18" src={image('logo/logo-en.svg')}/></a>
          <nav>
            <button onClick={()=>jump('shop')}>{t('器材','Equipment')}</button>
            <button onClick={()=>jump('faq')}>FAQ</button>
            <button data-lang="" onClick={()=>go({zh:!zh,room:space,sku},true)} aria-label={t('Switch to English','切换到中文')}><Icon i={Globe} size={16}/>{zh?'EN':'中文'}</button>
          </nav>
        </header>
        <main>
          <Space browse={browse}>{checked.length>=2&&<Comparison/>}</Space>
          <Catalog/>
          <Guides/>
        </main>
        <footer><div className="wrap">
          <h2>{t('小空间，大可能。','Small space. Big possibilities.')}</h2>
          <Button className="action light" variant="white" onClick={()=>jump('studio')}>{t('回到 3D 试摆','Back to 3D Studio')}<Icon i={ArrowUp} size={16}/></Button>
          <Button className="action inverse" variant="outline-white" onClick={browse}>{t('浏览全部器材','Browse All Equipment')}<Icon i={ArrowRight} size={16}/></Button>
        </div></footer>
      </div>
    </Store.Provider>
  }
}
