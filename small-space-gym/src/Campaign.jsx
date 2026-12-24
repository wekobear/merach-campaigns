import {ArrowRight,ArrowUpRight,Check,Plus,Ruler,Bike,Footprints,Waves} from 'lucide'
import {rooms, pairs, storage, activities, filtersFor, filterProducts, recommend, toggleComparison} from './guidance.js'
import {GEAR} from './plans.js'

export function scrollToSection(id, instant=false) {
  requestAnimationFrame(() => {
    const element = document.getElementById(id)
    if(!element)return
    element.focus({preventScroll:true})
    element.scrollIntoView({behavior:instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
  })
}

export function makeCampaign(React, {Button,Header,Footer,Collapse}, asset, Icon, Context) {
  const {useState,useContext,useImperativeHandle} = React
  const CampaignContext = React.createContext(null)
  const image = path => asset('./assets/'+path)
  const price = p => p.price == null ? null : '$'+p.price.toFixed(2)
  const cta = {primary:'gym-button', outline:'gym-button outline-action', white:'gym-button light-action', 'outline-white':'gym-button inverse-action'}
  function Action({variant='primary', ...props}) {
    return <Button shape="rounded" variant={variant} className={cta[variant]} {...props}/>
  }
  function Detail({item, children, className='gym-button outline-action'}) {
    const {t} = useContext(CampaignContext)
    return <a href={item.url} target="_blank" rel="noopener noreferrer" className={className}>{children || t('查看商品','View product')}<Icon i={ArrowUpRight} size={16}/></a>
  }
  function Try({item,from='product-'+item.id,room}) {
    const {t,choose,selected} = useContext(CampaignContext)
    return GEAR.includes(item.id) && <Action data-try={item.id} onClick={()=>choose(item.id,room ?? selected,from)}>{t('放进空间试试','Try in my space')}</Action>
  }
  function Photo({item}) {
    return item.image && <img alt={item.name} src={image('small-space/'+item.image)}/>
  }
  function Hero() {
    const {t,shop} = useContext(CampaignContext)
    return <section className="gym-hero">
      <div className="gym-copy">
        <h1>{t('小空间，也能自在运动。','A full home gym in a small space.')}</h1>
        <p>{t('先选房间，再挑器材。购买前，看看放在家里的效果。','Pick a room, explore equipment, and see how it fits before you buy.')}</p>
        <div className="gym-actions">
          <Action onClick={()=>scrollToSection('rooms')}>{t('按房间探索','Explore by Room')}</Action>
          <Action variant="outline" onClick={()=>shop()}>{t('选购紧凑型器材','Shop compact equipment')}</Action>
        </div>
      </div>
      <img fetchPriority="high" src={image('scene-walk-strength.png')} alt={t('客厅中的走步机与训练凳','A walking pad and weight bench by a living room sofa')}/>
    </section>
  }
  function Rooms() {
    const {t,selected,select,shop,product} = useContext(CampaignContext)
    const room = rooms[selected]
    return <section id="rooms" tabIndex={-1} className="ss-wrap gym-block">
      <h2>{t('你打算在哪里运动？','Where will you work out?')}</h2>
      <div className="room-tiles" role="group" aria-label={t('选择房间','Choose a room')}>
        {Object.entries(rooms).map(([key,r])=><button key={key} data-space={key} aria-pressed={selected===key}
          aria-controls="room-detail" onClick={()=>{select(key);scrollToSection(matchMedia('(max-width:767px)').matches?'room-detail':'rooms')}}>
          <img src={image(r.thumb || r.photo)} alt=""/>
          <span>{t(...r.label)}<i><Icon i={key===selected ? Check : ArrowRight} size={18}/></i></span>
        </button>)}
      </div>
      <div id="room-detail" tabIndex={-1} aria-live="polite">
        {room && <article className="room-scene" key={selected}>
          <div className="room-image">
            <img src={image(room.photo)} alt={t(...room.label)}/>
            <span>{t('场景示意','Illustration')}</span>
            {room.pins.map(([id,x,y])=><button key={id} data-hotspot={id} className="room-pin"
              aria-label={t('查看 ','Explore ')+product(id).name} title={product(id).name}
              style={{left:x+'%',top:y+'%'}} onClick={()=>shop(selected,id)}><i><Icon i={Plus} size={18}/></i></button>)}
          </div>
          <div className="room-copy">
            <h3>{t(...room.label)}</h3>
            <p>{t(...room.tip)}</p>
            <div className="room-check">
              <Icon i={Ruler} size={20}/><div>{t(...room.example)}
                {selected!=='living' && <small>{t('仅计机身，运动和安全净空需另留。','Machine footprint only. Allow extra space for movement and safety.')}</small>}
              </div>
            </div>
            <p className="room-picks">{t('推荐型号','Recommended')} <strong>{room.ids.join(' · ')}</strong></p>
            <Action onClick={()=>shop(selected)}>{t('选购这个房间的器材','Shop This Room')}<Icon i={ArrowRight}/></Action>
          </div>
        </article>}
      </div>
    </section>
  }

  const initialFinder = {step:0,goal:'Any',method:'Any',room:null}
  function Finder() {
    const {t,goals,label,shop,products,selected,answers,setAnswers,compare} = useContext(CampaignContext)
    const {step,goal,method} = answers
    const field = ['goal','method','room'][step]
    const room = answers.room ?? selected ?? 'bedroom'
    const update = change => setAnswers(prev=>({...prev,...change}))
    const advance = step => {update({step,room:step===3 ? room : answers.room});scrollToSection('fit')}
    const steps = [t('运动目标','Your goal'),t('收纳偏好','Storage'),t('使用房间','Your room')]
    const options = [
      goals.map(g=>[g.key,g.label]),
      [...storage.map(m=>[m,label(m)]),['Any',t('灵活收纳或暂不确定','Flexible / not sure')]],
      Object.entries(rooms).map(([key,r])=>[key,t(...r.label)])
    ]
    const {pick,alternative,companion} = recommend(products,{goal,method,room})
    return <section id="fit" tabIndex={-1} className="ss-wrap gym-block">
      <div className="gym-section-head">
        <h2>{t('三步找到合适的器材','Find your fit in three steps')}</h2>
        <button className="gym-link" onClick={()=>shop()}>{t('跳过问答，直接选购','Skip to equipment')}<Icon i={ArrowRight}/></button>
      </div>
      {step<3 ? <div className="finder">
        <ol>{steps.map((name,i)=><li key={i} aria-current={i===step?'step':undefined} data-done={step>i}><b>{step>i?<Icon i={Check} size={16}/>:i+1}</b>{name}</li>)}</ol>
        <fieldset key={step}>
          <legend>{[t('你希望达成什么目标？','What would you like to achieve?'),t('运动后准备收在哪里？','Where will you put it after your workout?'),t('你打算在哪里运动？','Where will you work out?')][step]}</legend>
          {options[step].map(([key,text])=><label key={key}>
            <input type="radio" name="finder" value={key} checked={key===[goal,method,room][step]} onChange={()=>update({[field]:key})}/>{text}
          </label>)}
        </fieldset>
        <div className="gym-actions">
          {step>0 && <Action variant="outline" onClick={()=>advance(step-1)}>{t('上一步','Back')}</Action>}
          <Action onClick={()=>advance(step+1)}>{step===2?t('查看推荐','See my recommendations'):t('继续','Continue')}<Icon i={ArrowRight}/></Action>
        </div>
      </div> : <div className="finder-result" aria-live="polite">
        <p>{t(...rooms[room].label)} · {goals.find(g=>g.key===goal).label} · {method==='Any'?t('灵活收纳','Flexible storage'):label(method)}</p>
        <div className="recommendations">
          {[pick,alternative].map((item,i)=><article key={item.id} data-result={item.id}>
            <b>{i?t('另一个选择','Another option'):t('首选','Your pick')}</b>
            {item.image && <div className="result-photo"><Photo item={item}/></div>}
            <h3>{item.name}</h3>
            <p>{item.best} · {label(item.method)}</p>
            {method!=='Any' && <p>{method===item.method?t('符合你的收纳偏好。','Matches your storage preference.'):t('这种收纳方式不同，请另外确认收纳位置。','This storage method differs from your choice. Check where it can go.')}</p>}
            <div className="result-actions">
              <div className="gym-actions"><Try item={item} room={room} from="fit"/><Detail item={item}/></div>
              <button className="gym-link" onClick={()=>compare([pick.id,alternative.id])}>{t('对比参数','Compare')}</button>
            </div>
          </article>)}
          <article data-result="pair"><b>{t('搭配方案','Matching set')}</b>
            {pick.image && companion.image && <div className="result-photo"><Photo item={pick}/><Photo item={companion}/></div>}
            <h3>{pick.id} + {companion.id}</h3>
            <p>{t('搭配不同训练方式，分别核对两件器材的占地和收纳位置。','Combine complementary workouts. Check each footprint and storage spot separately.')}</p>
            <div className="result-actions">
              {[pick,companion].map(item=><Detail key={item.id} className="gym-link" item={item}>{t('查看 ','View ')}{item.name}</Detail>)}
            </div>
          </article>
        </div>
        <p>{t('建议仅供选购参考。请亲自测量最窄开口和运动净空。','These are suggestions. Measure the actual opening and exercise clearance before you buy.')}</p>
        <button className="gym-link" onClick={()=>{setAnswers(initialFinder);scrollToSection('fit')}}>{t('重新选择','Start again')}</button>
      </div>}
    </section>
  }

  function Catalog() {
    const {t,label,filters,setFilters,products,shop} = useContext(CampaignContext)
    const list = filterProducts(products,filters)
    const room = rooms[filters.room]
    const facets = [[t('收纳方式','Storage'),'method',storage],[t('运动方式','Activity'),'type',activities]]
    const groups = [[t('走步、跑步与骑行','Walk, Run & Ride'),['Walking','Cycling']],
      [t('划船、力量与踏步','Row, Strengthen & Step'),['Rowing','Strength']]]
    return <section id="shop" tabIndex={-1} className="ss-wrap gym-block">
      <div className="gym-section-head">
        <h2>{t('选购紧凑型器材','Shop compact equipment')}</h2>
        <div className="gym-selection" aria-live="polite">
          {room && <span data-filter-room={filters.room}>{t(...room.label)}</span>}
          {(room || filters.type!=='All' || filters.method!=='All') && <button className="gym-link" onClick={()=>shop()}>{t('查看全部','View all')}</button>}
        </div>
      </div>
      <div className="gym-filters">
        {facets.map(([name,key,values])=>
          <div key={key} role="group" aria-label={name} data-filter={key}><strong>{name}</strong>
            {['All',...values].map(v=><button key={v} aria-pressed={filters[key]===v} onClick={()=>setFilters({...filters,[key]:v})}>{label(v)}</button>)}
          </div>)}
        {facets.map(([name,key,values])=>
          <label key={key}>{name}
            <select value={filters[key]} data-select={key} onChange={e=>setFilters({...filters,[key]:e.target.value})}>
              {['All',...values].map(v=><option key={v} value={v}>{label(v)}</option>)}
            </select>
          </label>)}
      </div>
      {!list.length && <div role="status" className="empty-selection">{t('当前筛选条件下没有匹配的器材，请调整选项或查看全部。','No models match these filters. Change a filter or choose View all.')}</div>}
      <div className={room?'by-room':''} style={{'--models':list.length}}>
      {groups.map(([title,types])=>{
        const items = list.filter(p=>types.includes(p.type))
        if(!items.length)return null
        return <div key={title} className="equipment-group" style={{'--count':items.length}}>
          <h3>{title}</h3>
          <div className="equipment-list">
            {items.map(item=><article key={item.id} className={item.image?'equipment-photo':'equipment-row'} id={'product-'+item.id} tabIndex={-1} data-product={item.id}>
              {item.image && <div className="equipment-art"><Photo item={item}/></div>}
              <div className="equipment-name">
                <h4>{item.name}</h4>
                <p>{label(item.method)} · {item.best}</p>
              </div>
              {item.price!=null && <strong>{price(item)}</strong>}
              <div className="gym-actions"><Try item={item} room={filters.room}/><Detail item={item}/></div>
            </article>)}
          </div>
        </div>
      })}
      </div>
      <p className="gym-note">{t('价格仅为美国市场参考价，实时价格、库存与规格请查看商品页。','Reference US prices only. Check each product page for current prices, availability and full specifications.')}</p>
    </section>
  }

  function Compare() {
    const {t,label,products,checked,setChecked} = useContext(CampaignContext)
    const missing = t('查看说明书','Check guide')
    const dims = v => v ? v.join(' × ')+' in' : t('查看商品指南','Check product guide')
    return <section id="compare" tabIndex={-1} className="ss-wrap gym-block">
      <h2>{t('购买前对比型号','Compare before you buy')}</h2>
      <div className="gym-section-head">
        <p>{t('最多选择 3 款，不勾选时显示全部型号。','Choose up to three models. Leave all unchecked to see every model.')}</p>
        <Action variant="outline" onClick={()=>setChecked([])} disabled={!checked.length}>{t('重置','Reset')}</Action>
      </div>
      <div className="comparison-select" role="group" aria-label={t('选择型号','Choose models')}>
        {products.map(({id})=><label key={id}><input type="checkbox" value={id} checked={checked.includes(id)}
          disabled={checked.length===3 && !checked.includes(id)} onChange={()=>setChecked(toggleComparison(checked,id))}/>{id}</label>)}
      </div>
      <p className="compare-hint">{t('左右滑动查看完整参数。','Swipe across the table for more details.')}</p>
      <div className="comparison-table" role="region" aria-label={t('型号对比','Model comparison')} tabIndex={0}>
        <table>
          <thead><tr>{[t('型号','Model'),t('展开尺寸（长 × 宽 × 高）','In use (L × W × H)'),t('收纳尺寸（长 × 宽 × 高）','Stored (L × W × H)'),t('收纳方式','Storage format'),t('额定承重','Rated capacity'),t('电源插座','Outlet required'),t('参考价格','Reference price'),t('适用特点','Best for')].map(text=><th key={text} scope="col">{text}</th>)}</tr></thead>
          <tbody>{products.filter(p=>!checked.length || checked.includes(p.id)).map(p=><tr key={p.id}>
            <th scope="row"><Detail item={p} className="gym-link">{p.id}</Detail></th>
            <td>{dims(p.open)}</td><td>{dims(p.store)}</td><td>{label(p.method)}</td>
            <td>{p.capacity ?? missing}</td><td>{p.outlet ? label(p.outlet) : missing}</td>
            <td>{price(p) ?? t('查看商品页','Check product')}</td><td>{p.best}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  }
  function Sets() {
    const {t,product,label} = useContext(CampaignContext)
    return <section id="sets" tabIndex={-1} className="ss-wrap gym-block">
      <h2>{t('打造你的运动组合','Build your workout set')}</h2>
      <p>{t('以下仅为搭配建议。商品单独购买，无套装定价、组合优惠或一键购买承诺。请分别核对占地与收纳要求。','These are pairing ideas. Check space and storage for each item separately. Items are sold individually, with no bundle pricing, promised discount or one-click checkout.')}</p>
      <div className="gym-sets">{pairs.map(([title,a,b])=><article key={a+b}>
        <h3>{t(...title)}</h3>
        {[product(a),product(b)].map(item=><Detail key={item.id} item={item} className="set-item">
          <span>{item.name}<small>{label(item.method)}{item.price != null && ' · '+price(item)}</small></span>
        </Detail>)}
      </article>)}</div>
    </section>
  }
  function Questions({items}) {
    return <Collapse accordion className="gym-questions" items={items.map(([title,content],i)=>({title,content,key:String(i)}))}/>
  }
  function Guides() {
    const {t,faq,apartment,shop,setAnswers} = useContext(CampaignContext)
    return <>
      <section id="apartment" tabIndex={-1} className="ss-wrap gym-block">
        <h2>{t('公寓健身，兼顾邻里感受','Apartment fitness, with your neighbors in mind')}</h2>
        <div className="gym-noise">
          <img src={image('home-v3/v3/corner-gym.webp')} alt={t('公寓一角的健身车','Cycling in an apartment corner')}/>
          <div>
            {[[Footprints,t('走步与跑步','Walking & running'),t('脚步冲击、电机声和跑台振动都可能传到楼下。','Footfalls, motor sound and deck vibration can travel through the floor.')],
              [Bike,t('骑行','Cycling'),t('留意踩踏和支撑脚的振动，将车放平。','Pedaling and uneven support feet can transmit vibration. Keep the bike level.')],
              [Waves,t('划船','Rowing'),t('注意水箱里的水声，以及滑座沿导轨运动时的声音。','Listen for water moving in the tank and the seat sliding along the rail.')]].map(([icon,title,text])=>
                <div key={title}><Icon i={icon} size={24}/><div><h3>{title}</h3><p>{text}</p></div></div>)}
            <p>{t('选择合适的地垫，遵守楼内安静时段。暂无可核实的跨机型分贝对比，任何机型均不保证静音。','Use a suitable floor mat and respect quiet hours. There is no verified decibel comparison across models. No model is guaranteed silent.')}</p>
          </div>
        </div>
        <h3>{t('公寓使用常见问题','Living with it in an apartment')}</h3>
        <Questions items={apartment}/>
      </section>
      <section id="faq" tabIndex={-1} className="ss-wrap gym-block">
        <h2>{t('常见问题','Frequently asked questions')}</h2>
        <Questions items={faq.slice(0,5)}/>
        <p className="gym-note">{t('收纳方向和安全距离均以具体型号说明书为准。','Follow your model’s manual for storage orientation and safety clearances.')}</p>
      </section>
      <section className="gym-end">
        <h2>{t('小空间，大可能。','Small space. Big possibilities.')}</h2>
        <p>{t('找到适合你家的健身器材组合。','Find an equipment setup that works for your home.')}</p>
        <div className="gym-actions">
          <Action variant="white" onClick={()=>{setAnswers(initialFinder);scrollToSection('fit')}}>{t('开始问答','Start the finder')}</Action>
          <Action variant="outline-white" onClick={()=>shop()}>{t('选购全部紧凑型器材','Shop all compact equipment')}</Action>
        </div>
      </section>
    </>
  }

  return function Campaign({data,actions}) {
    const {t,zh,go,choose} = useContext(Context)
    const [selected,setSelected] = useState(null)
    const [filters,setFilters] = useState(filtersFor)
    const [answers,setAnswers] = useState(initialFinder)
    const [checked,setChecked] = useState([])
    function select(key) {
      setSelected(key)
      if(answers.step<3)setAnswers({...answers,room:null})
      if(filters.room && filters.room!==key)setFilters(filtersFor())
    }
    function shop(room=null, id=null) {
      setFilters(filtersFor(room))
      scrollToSection(id?'product-'+id:'shop')
    }
    function compare(ids) {
      setChecked(ids)
      scrollToSection('compare')
    }
    useImperativeHandle(actions,()=>({shop(room){
      if(room)select(room)
      shop(room)
    },compare}))
    const product = id => data.products.find(item=>item.id===id)
    const nav = [
      [t('按房间选购','Shop by room'),'rooms'], [t('帮我选器材','Find my fit'),'fit'],
      [t('选购器材','Shop equipment'),'shop'], [t('对比型号','Compare'),'compare'],
      [t('公寓指南','Apartment guide'),'apartment'], [t('常见问题','FAQ'),'faq']
    ].map(([label,id])=>({label,href:'#'+id}))
    return <CampaignContext.Provider value={{...data,t,product,choose,selected,select,filters,setFilters,shop,answers,setAnswers,checked,setChecked,compare}}>
      <div className="ss-page gym-page">
        <Header homeHref="https://merachfit.com" logo={<img className="ss-logo" src={image('logo/logo-en.svg')} alt="MERACH"/>}
          items={nav} account={{label:t('切换到英文','Switch to Chinese'),icon:<span>{t('EN','中文')}</span>,onClick:()=>go({zh:!zh},true)}}
          searchItems={data.products.map(p=>({label:p.name, href:p.url, keywords:p.id+' '+p.best}))}
          menuLabel={t('菜单','Menu')} searchLabel={t('搜索','Search')} searchPlaceholder={t('搜索指南或商品','Find a guide or product')} emptyText={t('未找到匹配结果','No matching results')} closeLabel={t('关闭','Close')}/>
        <main><Hero/><Rooms/><Finder/><Catalog/><Compare/><Sets/><Guides/></main>
        <Footer support={{title:t('探索','Explore'),items:nav}} company={{title:'MERACH',items:[{label:t('访问官网','Visit MERACH'),href:'https://merachfit.com'},{label:t('联系客服','Contact support'),href:'mailto:support@merach.com'}]}} legal={t('© MERACH · 小空间健身器材指南','© MERACH · Small-space equipment guide')}/>
      </div>
    </CampaignContext.Provider>
  }
}
