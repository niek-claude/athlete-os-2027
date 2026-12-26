/** Bergen bij avondlicht, als decor achter het startnummer. */
export const Panorama = () => (
  <svg className="panorama" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a1a45" />
        <stop offset=".4" stopColor="#8d3f63" />
        <stop offset=".75" stopColor="#ffb27d" />
      </linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#sky)" />
    <circle cx="306" cy="92" r="17" fill="#ff4a1c" />
    <path fill="#9a4a68" d="M0 132 34 104 58 118 102 66 128 92 150 80 196 124 232 100 268 128 316 88 344 112 372 96 400 116V300H0z" />
    <path fill="#6a2f59" d="M0 160 46 132 74 146 120 112 158 150 204 128 246 160 290 120 330 152 362 136 400 158V300H0z" />
    <path fill="#c36a6c" d="M102 66 128 92 118 90 108 98zM316 88 344 112 330 108 320 116zM290 120 330 152 308 144 296 150z" />
    <path fill="#2b1531" d="M0 190 52 168 96 186 150 160 210 192 262 170 322 194 366 176 400 190V300H0z" />
  </svg>
)
