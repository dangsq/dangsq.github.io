import { useId } from 'react'

/** Original editorial artwork interpreting each project; never presented as a project screenshot. */
export function ProjectArtwork({ index }: { index: number }) {
  const id = `work-art-${useId().replace(/:/g, '')}`
  const paint = (name: string) => `url(#${id}-${name})`
  const circles = Array.from({ length: 24 }, (_, i) => i)
  return <svg className={`project-artwork artwork-${index}`} viewBox={index === 2 ? "100 0 600 1100" : "0 0 800 700"} preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-chrome`} x1="-180" y1="-160" x2="190" y2="190" gradientUnits="userSpaceOnUse"><stop stopColor="#fafcff"/><stop offset=".24" stopColor="#b9d7f5"/><stop offset=".42" stopColor="#fff"/><stop offset=".57" stopColor="#5d92cb"/><stop offset=".7" stopColor="#d8f0ff"/><stop offset="1" stopColor="#fff"/></linearGradient>
      <linearGradient id={`${id}-blue`} x1="150" y1="90" x2="650" y2="600" gradientUnits="userSpaceOnUse"><stop stopColor="#3678fa"/><stop offset=".55" stopColor="#154bd4"/><stop offset="1" stopColor="#10287f"/></linearGradient>
      <radialGradient id={`${id}-orb`} cx=".32" cy=".24" r=".8"><stop stopColor="#fff8e7"/><stop offset=".25" stopColor="#ffce91"/><stop offset=".66" stopColor="#ff6e43"/><stop offset="1" stopColor="#c73531"/></radialGradient>
      <linearGradient id={`${id}-petal`} x1="0" y1="-160" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#fff9c6"/><stop offset=".65" stopColor="#d3f6e5"/><stop offset="1" stopColor="#4a9f9b"/></linearGradient>
      <linearGradient id={`${id}-sheet`} x1="100" y1="150" x2="600" y2="600" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" stopOpacity=".95"/><stop offset=".45" stopColor="#c0ddf8" stopOpacity=".8"/><stop offset="1" stopColor="#658dd3" stopOpacity=".55"/></linearGradient>
      <radialGradient id={`${id}-glass`} cx=".3" cy=".22" r=".9"><stop stopColor="#fff"/><stop offset=".2" stopColor="#e4f5ff"/><stop offset=".48" stopColor="#89bae8"/><stop offset=".75" stopColor="#2e5bcd"/><stop offset="1" stopColor="#c7edff"/></radialGradient>
      <linearGradient id={`${id}-violet`} x1="100" y1="0" x2="700" y2="700" gradientUnits="userSpaceOnUse"><stop stopColor="#d7d0f1"/><stop offset="1" stopColor="#9a9fdb"/></linearGradient>
      <pattern id={`${id}-dots`} width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#122c42" opacity=".2"/></pattern>
    </defs>
    {index === 0 && <>
      <rect width="800" height="700" fill={paint('blue')}/>
      <g className="art-drift art-drift-far" opacity=".25" stroke="#bddcff" strokeWidth=".7">{circles.map(i=><path key={i} d={`M${-200+i*45} 0L${160+i*30} 700`}/>)}</g>
      <text x="100" y="335" fill="#f4f2e7" fontFamily="Georgia, serif" fontSize="260" letterSpacing="-24">N+1</text>
      <g className="art-drift" transform="translate(422 352) rotate(-23)">
        {circles.map(i=><ellipse key={i} cx="0" cy="0" rx={110+i*5.4} ry={167-i*3.2} transform={`rotate(${i*4})`} stroke={paint('chrome')} strokeWidth="4.7"/>)}
      </g>
      <circle className="art-drift art-drift-near" cx="608" cy="176" r="57" fill={paint('orb')}/>
      <path d="M100 455v28m-14-14h28M685 355v20m-10-10h20" stroke="#e5f3ff" strokeWidth="1"/>
    </>}
    {index === 1 && <>
      <rect width="800" height="700" fill="#f2afa1"/>
      <path d="M-50 600Q140 200 440 520T900 420V700H0" fill="#e69187"/>
      <g className="art-drift art-drift-far" stroke="#204e60" strokeWidth="3"><path d="M200 720Q355 520 340 300M490 720Q530 400 600 170"/><path d="M333 472C180 460 225 340 333 472M522 450C630 390 663 475 522 450" fill="#518c83"/></g>
      <g className="art-drift" transform="translate(345 290) rotate(-18)">{Array.from({length:9},(_,i)=><ellipse key={i} cy="-77" rx="44" ry="112" transform={`rotate(${i*40})`} fill={paint('petal')} stroke="#f5f7d3" strokeWidth=".6"/>)}<circle r="45" fill="#c3e3d0"/><circle r="27" fill="#225a71"/><circle cx="-9" cy="-11" r="8" fill="#edf6e9"/></g>
      <g className="art-drift art-drift-near" transform="translate(635 185) rotate(20)">{Array.from({length:7},(_,i)=><ellipse key={i} cy="-40" rx="21" ry="64" transform={`rotate(${i*360/7})`} fill="#286ac5" stroke="#6fa6d8"/>)}<circle r="22" fill="#f4dfaa"/></g>
      <circle cx="135" cy="190" r="13" fill="#e5edb7"/><circle cx="650" cy="530" r="23" fill={paint('orb')}/>
    </>}
    {index === 2 && <>
      <rect width="800" height="1100" fill="#bad3eb"/>
      <rect width="800" height="1100" fill={paint('dots')}/>
      <g className="art-drift" transform="translate(410 390) rotate(-25) scale(.78)">{Array.from({length:7},(_,i)=><g key={i} transform={`translate(${-i*13} ${i*30})`}><path d="M-180-180H145L205-120V115Q205 135 185 135H-180Q-200 135-200 115V-160Q-200-180-180-180Z" fill={paint('sheet')} stroke="#f7fbff" strokeWidth="1.2"/><path d="M145-180V-120H205" stroke="#eef7ff"/><path d="M-145-95H85M-145-70H120M-145-45H25" stroke="#517eb1" strokeOpacity=".4" strokeWidth="2"/></g>)}</g>
      <g className="art-drift art-drift-near" transform="translate(0 200)"><path d="M215 435C75 365 520 260 555 350S210 525 390 577" stroke="#ff7447" strokeWidth="10"/><circle cx="390" cy="577" r="15" fill="#ff7447"/><circle cx="215" cy="435" r="12" fill="#f5f9ff" stroke="#ff7447" strokeWidth="5"/></g>
    </>}
    {index === 3 && <>
      <rect width="800" height="700" fill="#091b37"/>
      <g className="art-drift" transform="rotate(-16 400 350)">{Array.from({length:34},(_,i)=><path key={i} d={`M-100 ${20+i*21}C130 ${-80+i*18} 230 ${670-i*2} 430 ${250+i*8}S690 ${-70+i*22} 900 ${150+i*18}`} stroke={i%9===0?'#ff9776':i%3===0?'#8caef0':'#3564a5'} strokeWidth={i%9===0?2.7:1.1} opacity={.3+(i%6)*.1}/>)}</g>
      <g className="art-drift art-drift-near" fill="#e5edfc" fontFamily="Georgia, serif" fontStyle="italic"><text x="115" y="280" fontSize="130" transform="rotate(-16 115 280)">words</text><text x="320" y="415" fontSize="85" transform="rotate(-16 320 415)">become</text><text x="130" y="520" fontSize="135" transform="rotate(-16 130 520)">waves.</text></g>
    </>}
    {index === 4 && <>
      <rect width="800" height="700" fill="#f0e9cd"/>
      <path d="M-100 610C140 390 560 640 900 200" stroke="#e75432" strokeWidth="60"/>
      <path d="M-100 610C140 390 560 640 900 200" stroke="#f0e9cd" strokeWidth="1.5" strokeDasharray="8 13"/>
      <g className="art-drift" fill="#172d39" fontFamily="Songti SC, STSong, serif" textAnchor="middle"><text x="365" y="390" fontSize="300" transform="rotate(-12 365 250)">木</text><text x="620" y="470" fontSize="130" transform="rotate(14 620 410)">林</text><text x="150" y="190" fontSize="78" transform="rotate(-20 150 190)">人</text></g>
      <g className="art-drift art-drift-near"><circle cx="530" cy="138" r="35" fill="#2359d8"/><path d="M515 138h30m-12-12 12 12-12 12" stroke="#f0e9cd" strokeWidth="3"/><path d="m200 450-20 42 44-10" fill="#2359d8"/></g>
    </>}
    {index === 5 && <>
      <rect width="800" height="700" fill="#dce8ef"/>
      <g className="art-drift art-drift-far">{Array.from({length:230},(_,i)=><circle key={i} cx={25+(i*137.57)%420} cy={70+(i*63.87)%440} r={1+(i%4)*.65} fill={i%4?'#2359d8':'#ffa27f'} opacity={.12+(i%5)*.12}/>)}</g>
      <g className="art-drift" transform="translate(455 310) rotate(-28)">{Array.from({length:18},(_,i)=><ellipse key={i} rx={65+i*6.5} ry={157-i*4.1} stroke={i%3===0?'#fcffff':'#275cd0'} strokeWidth={i%3===0?3.5:1.4} opacity={.35+i*.035}/>)}</g>
      <circle className="art-drift art-drift-near" cx="464" cy="300" r="88" fill={paint('glass')}/>
      <path d="M160 540H650m-18-10 18 10-18 10" stroke="#52769a" strokeWidth="1"/>
    </>}
    {index === 6 && <>
      <rect width="800" height="700" fill={paint('violet')}/>
      <g className="art-drift" transform="translate(400 320) rotate(-12)">{[-1,0,1].map((n)=><g key={n} transform={`translate(${n*162} ${Math.abs(n)*20}) rotate(${n*10})`}><rect x="-101" y="-165" width="202" height="330" rx="101" fill={n===0?'#f1ead8':n<0?'#2359d8':'#ec947d'} stroke="#f4edff" strokeWidth="1"/><path d="M-76 165V116Q-78 52 0 52Q78 52 76 165" fill={n===0?'#2359d8':'#122c42'}/><path d="M-58-48Q-62-125 0-125Q68-125 58-48L47 6Q25 59 0 52Q-32 55-48 6Z" fill={n===0?'#ec947d':'#f1ead8'}/><path d="M-60-50Q-77-133 0-137Q64-140 64-56L30-83Q-25-27-60-50" fill="#122c42"/><path d="M-28-26h7m42 0h7" stroke="#122c42" strokeWidth="4" strokeLinecap="round"/><path d="M-15 13Q0 25 15 13" stroke="#122c42" strokeWidth="2" strokeLinecap="round"/></g>)}</g>
      <path className="art-drift art-drift-near" d="M610 95v48m-24-24h48" stroke="#f5edcb" strokeWidth="3"/>
    </>}
    {index > 6 && <><rect width="800" height="700" fill={paint('blue')}/><g className="art-drift" transform="translate(400 300)">{circles.map(i=><ellipse key={i} rx={80+i*6} ry={155-i*3} transform={`rotate(${i*8})`} stroke={paint('chrome')} strokeWidth="2"/>)}</g></>}
  </svg>
}
