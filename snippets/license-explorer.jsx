export const LicenseExplorer = ({lang="ru", embedded, documents, archive}) => {
  const ru = lang === "ru"
  const words = (a,b) => ru ? a : b
  const types = {
    all:words("Все","All"), app:words("Кабинет","App"), site:words("Сайты","Websites"),
    widget:words("Виджет","Widget"), login:words("Вход","Sign-in"), server:words("Сервер","Server"),
    omni:words("Омниканал","Omnichannel"), telegram:"Telegram", mcp:"MCP", infra:words("Инфраструктура","Infrastructure"),
    media:words("Шрифты и иконки","Fonts and icons")
  }
  const glyphs = {
    search:"M20.5 20.5 16 16M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0Z",
    down:"m6 9 6 6 6-6", right:"m9 6 6 6-6 6", left:"m15 6-6 6 6 6",
    close:"M6 6l12 12M18 6 6 18", go:"M6 18 18 6M7 6h11v11",
    download:"M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
    filter:"M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"
  }
  const icon = key => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={glyphs[key]}/></svg>
  const [data,setData] = useState(embedded || null)
  const [failed,setFailed] = useState(false)
  const [query,setQuery] = useState("")
  const [license,setLicense] = useState("")
  const [part,setPart] = useState("all")
  const [opened,setOpened] = useState("")
  const [choice,setChoice] = useState(0)
  const [notice,setNotice] = useState("")
  const [unfold,setUnfold] = useState(false)
  const [problem,setProblem] = useState(false)
  const cache=useRef({})
  const listTop=useRef(null)
  const search=useRef(null)
  // Both sources use the same immutable snapshot. Local Mintlify serves .txt and .zip directly, production does not.
  const revision="7771232cb9c06086df03429409d5493e898e965b"
  const source="https://raw.githubusercontent.com/aitextura/docs/"+revision+"/assets/licenses/"
  const mirror="https://cdn.jsdelivr.net/gh/aitextura/docs@"+revision+"/assets/licenses/"
  const readFile=async file=>{
    for(const root of [source,mirror]){
      const request=new AbortController()
      const timeout=setTimeout(()=>request.abort(),10000)
      try{
        const response=await fetch(root+file,{credentials:"omit",referrerPolicy:"no-referrer",signal:request.signal})
        if(response.ok)return await response.json()
      }catch{ /* Try the other host before displaying the archive link. */ }
      finally{clearTimeout(timeout)}
    }
    throw Error("License file unavailable")
  }
  const num=n=>n.toLocaleString(ru?"ru-RU":"en-US",{useGrouping:true})
  const split = license => license==="Pipedream SAL 1.0" ? [license] : license.replace(/[()]/g,"").split(/\s+(?:AND|OR|WITH)\s+/)
  const label = s => s==="Unknown" ? words("Не указана","Unspecified") : s==="Conflict"?words("Нужна сверка","Needs review"):s
  const pretty = name => ({react:"React","react-dom":"React DOM",express:"Express",next:"Next.js",tailwindcss:"Tailwind CSS",axios:"Axios","@pipedream/sdk":"Pipedream SDK"})[name] || name
  const nameOf = row => row.pkg || (pretty(row.name)!==row.name && pretty(row.name).toLowerCase()!==row.name ? row.name : "")
  const docTitle = name => name.replace(/\b(app|site|widget|login|media)\b(?=[^/]* \/ )/g,match=>types[match])
    .replace("Standard terms",words("Типовой текст","Standard terms")).replace("Required notice",words("Обязательное уведомление","Required notice"))
    .replace("Attribution",words("Сведения об авторстве","Attribution")).replace("Upstream • upstream-current",words("Лицензия на сайте проекта","Current upstream license"))
    .replace("Upstream • npm-gitHead",words("Лицензия из исходного кода","License from source"))
    .replace("Upstream • upstream-tag",words("Лицензия релиза","Release license"))
    .replace("Upstream • icon-upstream",words("Лицензия набора","Icon license"))
    .replace("Upstream • family-same-version",words("Лицензия проекта той же версии","Same-version project license"))
  useEffect(()=>{
    if(embedded)return
    let active=true
    readFile("catalog.txt").then(d=>{
      if(!Array.isArray(d.rows)||!d.licenses)throw Error()
      if(active)setData(d)
    }).catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[])
  const options=useMemo(()=>data ? [...new Set(data.rows.flatMap(row=>row.licenses.flatMap(split)))].sort((a,b)=>a.localeCompare(b,"en")) : [],[data])
  const matches=useMemo(()=>{
    const parts=query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const result=(data?.rows||[]).filter(row=>{
      if(part!=="all"&&!row.roles.includes(part))return false
      if(license&&!row.licenses.some(s=>split(s).includes(license)))return false
      if(!parts.length)return true
      const value=[row.name,pretty(row.name),row.by,row.author,row.pkg,row.kind,...(row.versions||[]),...row.licenses,...row.roles.map(r=>types[r])].join(" ").toLowerCase()
      return parts.every(p=>value.includes(p))
    })
    if(parts.length){
      const needle=query.toLowerCase().trim()
      const rank=row=>[pretty(row.name),row.pkg||"",row.name].some(n=>n.toLowerCase()===needle)?0:row.name.toLowerCase().startsWith(needle)?1:2
      result.sort((a,b)=>rank(a)-rank(b))
    }
    return result
  },[data,query,part,license])
  const current=matches.find(x=>x.id===opened)
  const textId=current?.sections[choice]?.[1]
  useEffect(()=>{
    if(!textId)return
    let active=true
    const key=textId[0]
    const accept=b=>{if(!b||typeof b[textId]!=="string")throw Error()
      cache.current[key]=b
      if(active)setNotice(b[textId])}
    const existing=documents?.[key]||cache.current[key]
    if(existing&&existing[textId])accept(existing)
    else readFile("terms-"+key+".txt").then(accept).catch(()=>{if(active)setProblem(true)})
    return ()=>{active=false}
  },[textId,opened,choice])
  const show=(id,i=0)=>{
    setOpened(id)
    setChoice(i)
    setUnfold(false)
    setNotice("")
    setProblem(false)
  }
  const reset=()=>{
    if(listTop.current)listTop.current.scrollTop=0
    show("")
  }
  const clear=()=>{
    setPart("all");setQuery("");setLicense("");reset()
    search.current?.focus()
  }
  const reveal=(row,button)=>{
    if(opened===row.id){show("");return}
    const list=listTop.current
    if(list){
      const offset=button.getBoundingClientRect().top-list.getBoundingClientRect().top
      if(opened || offset>list.clientHeight*.42 || offset<42){
        requestAnimationFrame(()=>{
          if(button.isConnected)list.scrollTop+=button.getBoundingClientRect().top-list.getBoundingClientRect().top-list.firstElementChild.offsetHeight-1
        })
      }
    }
    show(row.id)
  }
  const hasFilters=query||license||part!=="all"
  const color=lic=>lic==="MIT"?"mit":lic==="Apache-2.0"?"apache":lic.startsWith("CC-")||lic.startsWith("OFL")?"art":["Unknown","Conflict"].includes(lic)?"check":"other"
  const download=archive||source+"notices.zip"
  const summary=words("Скачать лицензии и уведомления","Download licenses and notices")
  return <section className="atx-lic not-prose" aria-label={words("Каталог лицензий","License directory")}>
    <div className="atx-lic-meta">
      <span>{words("Сведения на 22 декабря 2026 г.","As of December 22, 2026")}</span>
      <a className="atx-lic-download" href={download} download="AI-TEXTURA-notices.zip">{icon("download")}{summary}<span>ZIP</span></a>
    </div>
    {!data ? <div className="atx-lic-state" role="status">{failed?words("Каталог не загрузился. Все тексты есть в архиве выше.","The directory could not load. The archive above contains the notices."):words("Загружаем каталог…","Loading the directory…")}</div> :
      <div>
        <div className="atx-lic-controls">
          <div className="atx-lic-search">{icon("search")}<input type="search" ref={search} value={query} aria-label={words("Поиск по названию, автору или лицензии","Search by component, author or license")} placeholder={words("Название, автор или лицензия","Component, author or license")} onChange={e=>{setQuery(e.target.value);reset()}} onKeyDown={e=>{if(e.key==="Escape"){setQuery("");reset()}}}/>
            {query&&<button type="button" className="atx-lic-reset" title={words("Очистить поиск","Clear search")} aria-label={words("Очистить поиск","Clear search")} onClick={()=>{setQuery("");reset();search.current?.focus()}}>{icon("close")}</button>}
          </div>
          <div className="atx-lic-select">{icon("filter")}<select aria-label={words("Фильтр по лицензии","License filter")} value={license} onChange={e=>{setLicense(e.target.value);reset()}}>
            <option value="">{words("Все лицензии","All licenses")}</option>
            {options.map(l=><option key={l} value={l}>{label(l)}</option>)}
          </select>{icon("down")}</div>
        </div>
        {license&&<button className="atx-lic-applied" type="button" onClick={()=>{setLicense("");reset()}} aria-label={words("Сбросить лицензию ","Remove license filter ")+label(license)}>{label(license)}{icon("close")}</button>}
        <div className="atx-lic-tags" role="group" aria-label={words("Часть продукта","Product area")}>
          {Object.entries(types).map(([id,t])=><button type="button" key={id} aria-pressed={id===part} onClick={()=>{setPart(id);reset()}}>{t}</button>)}
        </div>
        <div className="atx-lic-list" ref={listTop} tabIndex={0} role="region" aria-label={words("Список компонентов","Component list")}>
          <div className="atx-lic-row atx-lic-head">
            <span aria-live="polite">{words("Компоненты","Components")} <span className="atx-lic-tally">{num(matches.length)}</span></span>
            <span>{words("Где используется","Used in")}</span><span>{words("Лицензия","License")}</span><span/>
          </div>
          {matches.length===0&&<div role="status" className="atx-lic-state">
            <strong>{words("Совпадений нет","No matches")}</strong><span>{words("Измените запрос или выберите другую часть продукта.","Try a different search or product area.")}</span>
            <button type="button" className="atx-lic-link" onClick={clear}>{words("Сбросить фильтры","Reset filters")}</button>
          </div>}
          {matches.map(row=>{
            const active=opened===row.id
            const lic=[...new Set(row.licenses.flatMap(split))]
            const details="atx-license-"+row.id
            const areas=Object.keys(types).filter(k=>row.roles.includes(k)).sort((a,b)=>Number(b===part)-Number(a===part)).map(k=>types[k])
            return <div key={row.id} className={"atx-lic-item"+(active?" is-open":"")}>
              <button type="button" className="atx-lic-row atx-lic-trigger" aria-expanded={active} aria-controls={active?details:undefined} onClick={e=>reveal(row,e.currentTarget)}>
                <span className="atx-lic-name">{pretty(row.name)}{row.by&&<small>{row.by}</small>}{row.kind==="pypi"&&<small>PyPI</small>}</span>
                <span className="atx-lic-where" title={areas.join(", ")}>{areas.length>2?areas.slice(0,2).join(", ")+" +"+(areas.length-2):areas.join(", ")}</span>
                <span className="atx-lic-badges">{lic.slice(0,2).map(l=><span key={l} data-tone={color(l)}>{label(l)}</span>)}{lic.length>2&&<span>+{lic.length-2}</span>}</span>
                <span className="atx-lic-chevron">{icon("down")}</span>
              </button>
              {active&&<div id={details} className="atx-lic-detail">
                {areas.length>2&&<div>{words("Где используется","Used in")} · {areas.join(", ")}</div>}
                {!row.by&&nameOf(row)&&<div>{nameOf(row)}</div>}
                {row.versions&&<div>{words("Версии в клиентской части","Client-side versions")} · {row.versions.join(", ")}</div>}
                {row.by&&<div>{row.by}{row.pkg&&" · "+row.pkg}</div>}
                {row.author&&<div>{words("Автор по данным пакета","Package author")} · {row.author}</div>}
                {row.count>0&&<div>{words("Иконок в наборе приложения","Icons included in the app")} · {row.count}</div>}
                {row.kind==="icons"&&<div>{words("Иконки отобраны из исходного набора и встроены в интерфейс. Размер и цвет могут меняться.","Icons are a subset embedded in the interface. Size and color may vary.")}</div>}
                {lic.length>1&&<div>{row.licenses.join(" · ")}</div>}
                <div className="atx-lic-links">
                  <a href={row.url} target="_blank" rel="noopener noreferrer">{row.kind==="npm"?"jsDelivr":row.kind==="pypi"?"PyPI":words("Источник","Source")}{icon("go")}</a>
                  {(lic.includes("Conflict")?["MIT","Apache-2.0"]:lic).filter(v=>data.licenses[v]).map(l=><a key={l} href={data.licenses[l]} target="_blank" rel="noopener noreferrer">{l}{icon("go")}</a>)}
                </div>
                {row.flags?.includes("standard")&&<div className="atx-lic-hint">{words("В пакете указана лицензия без полного текста. Ниже приведены типовые условия.","The package declares a license without its full text. Standard terms are provided below.")}</div>}
                {row.flags?.includes("upstream")&&<div className="atx-lic-hint">{words("Текст взят из репозитория проекта. Совпадение с условиями исторической версии требует сверки.","The upstream license is included for reference. It has not been matched to the historical release.")}</div>}
                {row.flags?.includes("unknown")&&<div className="atx-lic-hint">{words("В этом выпуске автор не указал лицензию. Условия использования уточняются.","This release does not specify a license. Its terms require confirmation.")}</div>}
                {row.flags?.includes("conflict")&&<div className="atx-lic-hint">{words("В метаданных указана MIT, а в файле LICENSE приведена Apache 2.0. Применимые условия требуют уточнения.","Metadata specifies MIT, while the LICENSE file contains Apache 2.0. The applicable terms require clarification.")}</div>}
                {row.sections.length>1&&<div className="atx-lic-file">
                  <select value={choice} aria-label={words("Выбрать документ","Select a document")} onChange={e=>show(row.id,Number(e.target.value))}>
                    {row.sections.map(([t,h],i)=><option value={i} key={h}>{docTitle(t)}</option>)}
                  </select>{icon("down")}
                </div>}
                {row.sections.length>0&&(problem?<p role="alert">{words("Текст не загрузился. Скачайте архив в начале страницы.","Could not load this text. Please download the archive above.")}</p>:notice?<div>
                  <div className="atx-lic-read">
                    <a download={row.name.replace(/[^A-Za-z0-9._-]+/g,"-")+"-license.txt"} href={"data:text/plain;charset=utf-8,"+encodeURIComponent(notice)}>{icon("download")}{words("Скачать текст","Download text")}</a>
                    <button className="atx-lic-link" type="button" aria-expanded={unfold} onClick={()=>setUnfold(!unfold)}>{unfold?words("Свернуть","Collapse"):words("Показать целиком","Show in full")}</button>
                  </div>
                  <div key={textId} className={"atx-lic-paper"+(unfold?" atx-lic-full":"")} role="region" aria-label={words("Текст документа","Document text")} tabIndex={0}>{notice}</div>
                </div>:<span role="status">{words("Загружаем текст…","Loading document…")}</span>)}
              </div>}
            </div>
          })}
        </div>
        <div className="atx-lic-foot"><span>{words("Тексты приведены на языке оригинала.","Notices are provided in their original language.")}</span>{hasFilters&&<button type="button" className="atx-lic-link" onClick={clear}>{words("Сбросить фильтры","Reset filters")}</button>}</div>
      </div>}
  </section>
}
