import { Globe2 } from 'lucide-react'
import mascot from './assets/mascot.webp'
import type { Platform } from './types'

export function Brand() {
  return (
    <span className="wordmark">
      <svg width="43" height="41" fill="none" viewBox="0 0 46 42" aria-hidden>
        <defs>
          <linearGradient id="logo" x2="0.8" y2="1">
            <stop stopColor="#638dff" />
            <stop offset="1" stopColor="#244bff" />
          </linearGradient>
        </defs>
        <path
          fill="url(#logo)"
          d="M3 10A8 8 0 0 1 11 2h17a7 7 0 0 1 7 7v15c0 4.3-3.4 7.5-8 7.5H16l-7 5.4c-1 .7-2.2.1-2.1-1.3v-5.1A7.7 7.7 0 0 1 3 24z"
        />
        <path
          stroke="white"
          strokeLinecap="round"
          strokeWidth="2.45"
          d="m17 8 1 2m-9 2.3h17M13 13c1 5.2 5.6 9.7 11.7 12M22.1 13c-1.5 5.6-6.3 10-12.2 12"
        />
        <path
          fill="#809CFF"
          stroke="white"
          strokeWidth="1.6"
          d="M22 24c0-3.6 2.4-6 6-6h11a6 6 0 0 1 6 6v8a6 6 0 0 1-3 5.2v3a1 1 0 0 1-1.5.8l-4.8-3H28a6 6 0 0 1-6-6Z"
        />
        <path
          d="M29 33v-4l1.8-1.7L29 26a5.2 5.2 0 0 1 9.5 2.5V33"
          stroke="white"
          strokeWidth="2.55"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      泰小译
    </span>
  )
}

export function Flag({ cn = false }: { cn?: boolean }) {
  return cn ? (
    <svg className="flag" aria-hidden viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="16" fill="#F33338" />
      <path fill="#FFE666" d="m10 6 1.5 4.1h4.4l-3.6 2.7 1.4 4.2-3.7-2.5L6.3 17l1.4-4.2-3.6-2.7h4.4Z" />
      {[
        [17, 5],
        [20.7, 8.5],
        [20.7, 13.5],
        [17.4, 17.5],
      ].map(([x, y]) => (
        <path
          key={y}
          fill="#FFE666"
          transform={'translate(' + x + ' ' + y + ') rotate(22)'}
          d="m0 -1.9 .55 1.3H2l-1.15.9L1.2 2 0 1.1-1.3 2-.8.3-2-.6h1.45Z"
        />
      ))}
    </svg>
  ) : (
    <svg className="flag" aria-hidden viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="16" fill="#E82A40" />
      <path fill="white" d="M4.3 5h23.4a16 16 0 0 1 0 22H4.3a16 16 0 0 1 0-22" />
      <path fill="#262974" d="M1 10.5h30a16 16 0 0 1 0 11H1a16 16 0 0 1 0-11" />
    </svg>
  )
}

export function PlatformIcon({ name }: { name: Platform }) {
  if (name === '通用') return <Globe2 size={18} />
  if (name === 'Shopee')
    return (
      <svg aria-hidden width="19" height="21" viewBox="0 0 22 24">
        <path d="M6 8V6a5 5 0 0 1 10 0v2" stroke="#F95127" strokeWidth="1.6" fill="none" />
        <path fill="#F95127" d="M1 6h20l-.8 14c-.1 2-1 3-3 3H5c-2 0-3-1-3.2-3z" />
        <path
          d="M14 10c-4.6-2.5-8 2-3.5 4 7 2.5 2.2 7.7-3.1 4"
          stroke="white"
          strokeWidth="1.45"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    )
  if (name === 'Lazada')
    return (
      <svg aria-hidden width="21" height="22" viewBox="0 0 24 24">
        <defs>
          <linearGradient id="laz" x2="1" y2=".25">
            <stop stopColor="#ffb000" />
            <stop offset=".44" stopColor="#ff5600" />
            <stop offset="1" stopColor="#f90076" />
          </linearGradient>
        </defs>
        <path
          fill="url(#laz)"
          d="M0 5.8Q0 4 1.5 3.4L7 1l5 2.7L17 1l5.5 2.4Q24 4 24 5.8v9.1q0 1.4-1.5 2.3L12 23 1.5 17.2Q0 16.3 0 15Z"
        />
        <path
          d="M0 5l12 6.6L24 5v10q0 1.4-1.5 2.3L12 23 1.5 17.2Q0 16.3 0 15Z"
          fill="#9009fb"
          opacity=".21"
        />
        <path d="M12 11.6 24 5v10q0 1.4-1.5 2.3L12 23Z" fill="#dd0093" opacity=".6" />
      </svg>
    )
  return (
    <svg width="19" height="20" aria-hidden viewBox="0 0 24 26">
      {['#10dfdd', '#ff124d', '#161728'].map((c, i) => (
        <path
          key={i}
          fill={c}
          transform={['translate(-1 -1)', 'translate(1 1)', ''][i]}
          d="M13.5 2h4a6.9 6.9 0 0 0 5.5 5.6v4.2c-2.4-.25-4.6-1.33-5.6-2.5v8A7.2 7.2 0 1 1 10.8 10v4.3a3.1 3.1 0 1 0 2.7 3Z"
        />
      ))}
    </svg>
  )
}

function Skyline() {
  return (
    <svg className="skyline" aria-hidden viewBox="0 0 810 170" fill="none">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#acc6ff" />
          <stop offset="1" stopColor="#dbe6ff" />
        </linearGradient>
        <g id="stupa" fill="url(#sky)" stroke="#b6ccfd" strokeWidth=".9" strokeLinejoin="round">
          <path d="M-23 119v-10l4-2v-3l-3-2 1-2h3v-5h2v-6l4-3v-5l-2-2h3V68l3-1-1-3 2-1V50l3-1v-7l-1-2h2l3-38 3 38h2l-1 2v7l3 1v13l2 1-1 3 3 1v11h3l-2 2v5l4 3v6h2v5h3l1 2-3 2v3l4 2v10Z" />
          <path
            d="M-19 106h38m-34-10h30m-26-14h22M-8 68H8M-5 52H5m-5 2v9m0 8v7m-5-7v7m10-7v7M-8 89v5M0 89v5m8-5v5"
            stroke="#e7efff"
            strokeWidth="1.3"
          />
        </g>
        <g id="temple" fill="url(#sky)" stroke="#b9cefc" strokeLinejoin="round">
          <path d="M-27 76h54v33h-54Z" />
          <path d="M-22 85v20m9-20v20m9-20v20m9-20v20m9-20v20m9-20v20" stroke="#e9f0ff" strokeWidth="3" />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              transform={'translate(0 ' + i * 11 + ') scale(' + (0.72 + i * 0.15) + ')'}
              d="M0 2Q-1 27-32 60l-6-9 2 14 7-1 29-13 29 13 7 1 2-14-6 9Q1 27 0 2Z"
            />
          ))}
          <path d="m-17 78 17-26 17 26Z" stroke="#e3ecff" strokeWidth="2" />
        </g>
        <path id="cloud" d="M0 32Q6 20 23 22A20 20 0 0 1 60 12Q74 10 79 23Q90 20 102 32Z" fill="#fff" />
      </defs>
      <g opacity=".85">
        <use href="#cloud" transform="translate(184 68) scale(.75)" />
        <use href="#cloud" transform="translate(387 41) scale(.48)" />
        <use href="#cloud" transform="translate(670 46) scale(.95)" />
        <use href="#cloud" transform="translate(58 108) scale(1.1)" />
      </g>
      <path
        d="M48 167Q75 134 126 151Q135 125 171 138T230 129Q297 119 343 147Q367 123 419 125L656 144Q743 104 804 164Z"
        fill="#dce8ff"
      />
      <g opacity=".67">
        <use href="#temple" transform="translate(239 88) scale(.8)" />
        <use href="#stupa" transform="translate(294 62) scale(.9)" />
        <use href="#stupa" transform="translate(336 27) scale(1.22)" />
        <use href="#stupa" transform="translate(386 85) scale(.73)" />
        <use href="#temple" transform="translate(352 102) scale(.65)" />
        <use href="#stupa" transform="translate(655 76) scale(.82)" />
        <use href="#temple" transform="translate(704 68) scale(.96)" />
        <use href="#stupa" transform="translate(757 105) scale(.61)" />
      </g>
      <path
        d="M50 168Q100 147 159 158Q169 144 189 150Q213 134 226 159Q260 141 308 161Q324 146 369 164Q380 138 414 148L660 163Q688 142 727 159Q762 136 806 168"
        fill="#d2e1ff"
      />
      <path
        d="M8 122c84 24 166-46 136-61-32-16-62 90 87-4"
        stroke="#8fabfb"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeDasharray="5 6"
      />
      <g className="plane" transform="translate(212 32) rotate(-10)">
        <path d="m0 12 47-7-18 32-9-15-8 7 2-10Z" fill="#7299ff" />
        <path d="m14 19 33-14-27 17-8 7Z" fill="#436cf5" />
        <path d="M0 12 47 5 14 19Z" fill="#91b6ff" />
      </g>
      <path
        d="M625 53q6-3 10 1 2-6 8-7m16 45q5-4 9 0 1-5 7-6M268 89q4-4 7-1 0-4 5-5"
        stroke="#a2bcf4"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}
export function Hero() {
  return (
    <div className="hero">
      <div className="intro">
        <h1>电商翻译工作台</h1>
        <p>
          将中文商品信息转化为<span>自然、地道的泰语电商文案</span>
        </p>
      </div>
      <div className="decor">
        <Skyline />
        <img src={mascot} alt="" />
      </div>
    </div>
  )
}
