// SYU ONE(tic · demo 운영본)의 원이를 그대로 옮겼다 — won-closet.js(옷장) · won-gl.js(WebGL 입체 모형) · won3d.js(움직임 · 말).
// 바꾼 것: 인사말은 window.WON_LINES, 날씨·뉴스·요약 읽기 끔(DH 서버에는 없음), 캘린더 일정 끔, 화면을 옮겨도 #messages 에 다시 붙기,
//          띄움 단추용 window.WonMake(big) 공개 (DH 스마트파워 변압기 관제, 2026-12-29).
// 원이 옷장: 표정·모자·옷·목에 두르는 것·손에 드는 것을 SVG 조각으로 모아 둔다. won3d.js가 골라 입힌다.
// 좌표는 원이 몸(공)을 0~100 상자로 본 것. 공 밖(머리 위·옆)은 음수나 100 넘는 값.
(() => {
  // 화면 언어(dh.lang). 한국어가 아니면 옷 갈아입을 때 하는 한국어 말·팻말 글자를 쓰지 않는다.
  const WLANG = (() => { try { return localStorage.getItem('dh.lang') || 'ko'; } catch (e) { return 'ko'; } })();
  window.WON_LANG = WLANG;
  const SIGN = { ko: ['화이팅!', '안전제일', '오늘도 👍', '고마워요', '좋은 하루', '최고!'], en: ['Go!', 'Safety', '👍', 'Thanks!', 'Hello!'], ja: ['ファイト!', '安全第一', '👍', 'ありがとう', 'こんにちは'] };
  const INK = '#102B5E';
  const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
  const line = (d, color, w = 2.6, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const c = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const e = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
  const t = (x, y, size, fill, text, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" fill="${fill}" ${more}>${text}</text>`;
  const star = (x, y, r, fill, more = '') => { let d = ''; for (let i = 0; i < 10; i++) { const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return p(d + 'Z', fill, more); };
  const heart = (x, y, s, fill, more = '') => p(`M${x} ${y + s * .9}C${x - s * 1.6} ${y - s * .2} ${x - s * .7} ${y - s * 1.2} ${x} ${y - s * .35}C${x + s * .7} ${y - s * 1.2} ${x + s * 1.6} ${y - s * .2} ${x} ${y + s * .9}Z`, fill, more);
  const L = 39.4, R = 60.6, EY = 47, MY = 61;
  const both = f => f(L) + f(R);
  const hand = (x, y) => c(x, y, 5, '#3F8CFB', 'class="won-hand" stroke="#0F3383" stroke-width="1.4"');   // 손잡는 자리: 입체 원이는 이 점을 실제 손에 맞춘다(won-gl.js)

  // 표정: eyes/mouth가 있으면 기본 눈·입을 가리고 이것을 그린다. mark는 머리 옆에 떠오르는 기호, cheek은 볼 빨개짐
  const FACES = {
    happy: { eyes: both(x => line(`M${x - 5} ${EY + 2}Q${x} ${EY - 6} ${x + 5} ${EY + 2}`, INK, 3)), cheek: 1 },
    love: { eyes: both(x => heart(x, EY, 5.2, '#FF4D7E')), cheek: 1, mark: 'heart' },
    star: { eyes: both(x => star(x, EY, 6.5, '#F5A800')), mark: 'spark' },
    wow: { mouth: e(50, MY + 1, 4.2, 5.4, INK), big: 1, mark: 'bang' },
    sleepy: { eyes: both(x => line(`M${x - 5} ${EY}Q${x} ${EY + 5} ${x + 5} ${EY}`, INK, 3)), mouth: e(50, MY + 1, 2.6, 3, INK), mark: 'zzz' },
    cry: { mouth: line(`M43 ${MY + 4}Q50 ${MY - 3} 57 ${MY + 4}`, INK, 3), extra: both(x => p(`M${x} ${EY + 7}q-3.2 6 0 8.4q3.2 -2.4 0 -8.4Z`, '#5BB6FF', 'class="won-tear"')) },
    pout: { mouth: line(`M45 ${MY + 1}H55`, INK, 3), extra: line(`M${L - 6} ${EY - 11}L${L + 4} ${EY - 8}`, INK, 2.6) + line(`M${R + 6} ${EY - 11}L${R - 4} ${EY - 8}`, INK, 2.6), cheek: 1 },
    dizzy: { eyes: both(x => line(`M${x - 4} ${EY - 4}L${x + 4} ${EY + 4}M${x + 4} ${EY - 4}L${x - 4} ${EY + 4}`, INK, 2.8)), mouth: line(`M42 ${MY + 1}q2 -3 4 0t4 0t4 0t4 0`, INK, 2.4), mark: 'swirl' },
    tongue: { eyes: line(`M${L - 5} ${EY}L${L + 4} ${EY - 3}M${L - 5} ${EY}L${L + 4} ${EY + 3}`, INK, 2.8) + e(R, EY, 4.2, 5.6, INK) + c(R + 1.2, EY - 2.2, 1.6, '#fff'),
      mouth: line(`M43 ${MY - 2}Q50 ${MY + 4} 57 ${MY - 2}`, INK, 2.8) + p(`M46.5 ${MY + 1}v5a3.5 3.5 0 0 0 7 0v-5Z`, '#FF7C98') },
    cool: { eyes: p(`M${L - 9} ${EY - 5}h18v5a7 7 0 0 1 -14 0ZM${R - 9} ${EY - 5}h18v5a7 7 0 0 1 -14 0Z`, '#16203A') + line(`M${L + 9} ${EY - 4}H${R - 9}M${L - 9} ${EY - 4}l-7 -2M${R + 9} ${EY - 4}l7 -2`, '#16203A', 2.2) + line(`M${L - 5} ${EY - 2}l3 4M${R - 5} ${EY - 2}l3 4`, '#7FA6E8', 1.4),
      mouth: line(`M44 ${MY}Q52 ${MY + 5} 58 ${MY - 2}`, INK, 2.8) },
    shy: { eyes: line(`M${L - 4} ${EY - 4}L${L + 4} ${EY}L${L - 4} ${EY + 4}`, INK, 2.8) + line(`M${R + 4} ${EY - 4}L${R - 4} ${EY}L${R + 4} ${EY + 4}`, INK, 2.8), mouth: line(`M46 ${MY}q2 3 4 0q2 3 4 0`, INK, 2.4), cheek: 2 },
    sing: { eyes: both(x => line(`M${x - 5} ${EY + 2}Q${x} ${EY - 6} ${x + 5} ${EY + 2}`, INK, 3)), mouth: e(50, MY + 1, 4.6, 5.2, INK, 'class="won-sing"') + e(50, MY + 3, 2.6, 2, '#FF7C98', 'class="won-sing"'), mark: 'note' },
    think: { look: 1, mouth: line(`M47 ${MY + 1}h8`, INK, 2.8), mark: 'q' },
    sweat: { mouth: line(`M42 ${MY + 1}q2 -3 4 0t4 0t4 0t4 0`, INK, 2.4), extra: p('M70 30q-5 8 0 11q5 -3 0 -11Z', '#5BB6FF', 'class="won-sweat"') },
    kiss: { eyes: line(`M${L - 5} ${EY + 2}Q${L} ${EY - 6} ${L + 5} ${EY + 2}`, INK, 3) + e(R, EY, 4.2, 5.6, INK) + c(R + 1.2, EY - 2.2, 1.6, '#fff'), mouth: line(`M48 ${MY - 3}q6 2 0 4q6 2 0 4`, INK, 2.4), cheek: 1, mark: 'heart' },
    grit: { extra: line(`M${L - 6} ${EY - 8}L${L + 5} ${EY - 11}`, INK, 2.6) + line(`M${R + 6} ${EY - 8}L${R - 5} ${EY - 11}`, INK, 2.6), mouth: p(`M42 ${MY - 2}h16a8 7 0 0 1 -16 0Z`, '#fff', `stroke="${INK}" stroke-width="2.2"`) + line(`M47 ${MY - 2}v5M53 ${MY - 2}v5`, INK, 1.2), mark: 'fire' },
    glad: { mouth: p(`M41 ${MY - 3}h18a9 9 0 0 1 -18 0Z`, '#7A1F3D', `stroke="${INK}" stroke-width="2"`) + e(50, MY + 3.4, 4.6, 2.4, '#FF7C98'), cheek: 1 },
    cat: { mouth: line(`M42 ${MY - 1}q4 6 8 0q4 6 8 0`, INK, 2.6), extra: line(`M24 55h-9M24 59l-8 3M76 55h9M76 59l8 3`, INK, 1.6) },
  };
  // 머리 옆에 떠오르는 기호
  const MARKS = {
    heart: heart(92, 6, 6, '#FF4D7E') + heart(104, -8, 3.6, '#FF8FA8'),
    spark: star(92, 6, 7, '#F5A800') + star(104, -6, 4, '#FFD45C') + star(4, 2, 4.5, '#FFD45C'),
    bang: t(94, 14, 30, '#E5484D', '!'),
    zzz: t(90, 12, 15, '#5B7FC7', 'z') + t(100, 0, 19, '#5B7FC7', 'Z') + t(113, -13, 23, '#5B7FC7', 'Z'),
    swirl: line('M92 4a6 6 0 1 1 6 6a3 3 0 1 1 -3 -3', '#8A6FD1', 2.4) + star(6, 4, 4.5, '#F5A800'),
    note: t(94, 10, 24, '#7B4FD6', '♪') + t(108, -6, 17, '#E5488B', '♫'),
    q: t(94, 14, 30, '#3F8CFB', '?'),
    fire: p('M94 14c-9 -5 -3 -13 -1 -18c2 5 7 4 6 -3c7 7 6 17 -5 21Z', '#FF7A1A') + p('M94 12c-4 -2 -2 -6 0 -9c2 3 4 5 0 9Z', '#FFD45C'),
  };

  // 모자: tall은 머리 위로 많이 올라오는 것(높이 뛰는 동작과 같이 쓰지 않는다)
  const HATS = {
    cap: { svg: p('M21 15Q50 -15 79 15Q50 6 21 15Z', 'var(--c)') + p('M68 9Q92 6 99 17Q84 13 71 16Z', 'var(--c2)') + c(50, 0, 2.6, 'var(--c2)'), colors: [['#E5484D', '#B4232A'], ['#2F9E6E', '#1D7350'], ['#FF9F1C', '#D97A00'], ['#7B4FD6', '#5A34AB']] },
    hardhat: { svg: p('M17 16Q50 -20 83 16Z', '#FFC53D') + p('M10 14h80a3 3 0 0 1 0 6h-80a3 3 0 0 1 0 -6Z', '#F0A800') + p('M46 -1h8v16h-8Z', '#F0A800') + p('M26 8Q34 0 40 -1', 'none', 'stroke="#FFE9A3" stroke-width="2.4" stroke-linecap="round"') },
    party: { tall: 1, svg: p('M35 10L50 -24L65 10Q50 5 35 10Z', 'var(--c)') + line('M41 -3l14 -6M38 5l22 -9', '#fff', 2.6) + c(50, -25, 4.5, '#FFD45C'), colors: [['#FF5C8A'], ['#7B4FD6'], ['#2FB5A0']] },
    santa: { tall: 1, svg: p('M22 13Q34 -22 66 -16Q90 -8 94 20Q78 -2 62 6Q40 2 22 13Z', '#E5484D') + p('M18 10q32 -12 64 0a4 4 0 0 1 -2 8q-30 -10 -60 0a4 4 0 0 1 -2 -8Z', '#fff') + c(94, 22, 5.5, '#fff') },
    beanie: { svg: p('M19 15Q50 -22 81 15Z', 'var(--c)') + p('M16 10q34 -9 68 0v8q-34 -9 -68 0Z', 'var(--c2)') + line('M30 9v7M40 7v7M50 6v7M60 7v7M70 9v7', 'var(--c)', 1.6) + c(50, -8, 6, '#fff'), colors: [['#2FB5A0', '#1F8C7B'], ['#E5484D', '#B4232A'], ['#7B4FD6', '#5A34AB'], ['#F28C28', '#C96A0C']] },
    chef: { tall: 1, svg: c(36, -8, 11, '#fff', 'stroke="#D5DCEA" stroke-width="1.2"') + c(64, -8, 11, '#fff', 'stroke="#D5DCEA" stroke-width="1.2"') + c(50, -14, 13, '#fff', 'stroke="#D5DCEA" stroke-width="1.2"') + p('M32 -4h36v14q-18 -6 -36 0Z', '#fff', 'stroke="#D5DCEA" stroke-width="1.2"') },
    crown: { svg: p('M29 12L26 -10L39 0L50 -15L61 0L74 -10L71 12Q50 5 29 12Z', '#FFC53D', 'stroke="#D99A00" stroke-width="1.4"') + c(50, 2, 3, '#E5484D') + c(37, 5, 2.2, '#3F8CFB') + c(63, 5, 2.2, '#2FB5A0') + c(26, -11, 2.4, '#FFE28A') + c(50, -16, 2.4, '#FFE28A') + c(74, -11, 2.4, '#FFE28A') },
    grad: { svg: p('M30 2v10q20 9 40 0v-10Z', '#1F2937') + p('M50 -14L88 -2L50 10L12 -2Z', '#2B3648') + line('M50 -2L80 2v12', '#FFC53D', 1.8) + c(80, 16, 2.6, '#FFC53D') },
    straw: { svg: e(50, 11, 47, 8, '#E9C46A', 'stroke="#C9A040" stroke-width="1.2"') + p('M27 9Q50 -22 73 9Q50 3 27 9Z', '#F1D58A', 'stroke="#C9A040" stroke-width="1.2"') + p('M29 5q21 -7 42 0l1 4q-22 -7 -44 0Z', 'var(--c)'), colors: [['#E5484D'], ['#3F8CFB'], ['#2F9E6E']] },
    tophat: { tall: 1, svg: p('M33 -22h34v30h-34Z', '#222B3D') + p('M33 0h34v6h-34Z', 'var(--c)') + p('M19 6h62a3 3 0 0 1 0 6h-62a3 3 0 0 1 0 -6Z', '#222B3D'), colors: [['#E5484D'], ['#FFC53D'], ['#7B4FD6']] },
    cat: { svg: p('M14 26L12 -6L38 6Z', '#3F8CFB', 'stroke="#0F3383" stroke-width="1.4"') + p('M19 16L18 0L31 7Z', '#FF9DB5') + p('M86 26L88 -6L62 6Z', '#3F8CFB', 'stroke="#0F3383" stroke-width="1.4"') + p('M81 16L82 0L69 7Z', '#FF9DB5') },
    bunny: { tall: 1, svg: e(35, -10, 7.5, 20, '#fff', 'stroke="#C9D4EA" stroke-width="1.4" transform="rotate(-10 35 8)"') + e(35, -10, 3.4, 13, '#FF9DB5', 'transform="rotate(-10 35 8)"') + e(65, -10, 7.5, 20, '#fff', 'stroke="#C9D4EA" stroke-width="1.4" transform="rotate(10 65 8)"') + e(65, -10, 3.4, 13, '#FF9DB5', 'transform="rotate(10 65 8)"') },
    flower: { svg: [0, 72, 144, 216, 288].map(a => e(74, -2, 4.2, 6.4, 'var(--c)', `transform="rotate(${a} 74 5)"`)).join('') + c(74, 5, 3.6, '#FFD45C'), colors: [['#FF7CA8'], ['#fff'], ['#FFB02E'], ['#B58CFF']] },
    wizard: { tall: 1, svg: p('M27 10L56 -34L74 10Q50 3 27 10Z', '#5A34AB') + e(50, 11, 40, 6.5, '#4A2A91') + star(52, -8, 5, '#FFD45C') + star(42, 3, 2.6, '#FFD45C') + star(62, 2, 2.2, '#FFD45C') },
    ribbon: { svg: p('M50 4L32 -8v20Z', 'var(--c)') + p('M50 4L68 -8v20Z', 'var(--c)') + c(50, 4, 4.4, 'var(--c2)'), colors: [['#FF5C8A', '#D93A6B'], ['#E5484D', '#B4232A'], ['#FFC53D', '#D99A00']] },
    nightcap: { svg: p('M20 14Q42 -22 74 -6Q92 4 94 26Q80 4 64 8Q42 2 20 14Z', '#7FA6E8') + line('M34 0l8 8M50 -8l6 10M68 -6l4 10', '#fff', 2) + p('M17 10q33 -11 66 0v7q-33 -10 -66 0Z', '#fff') + c(94, 28, 5, '#FFD45C') },
    rainhat: { svg: p('M19 13Q50 -20 81 13Z', '#FFD400') + e(50, 14, 45, 7, '#F2B600') + p('M22 10q28 -8 56 0', 'none', 'stroke="#FFE97A" stroke-width="2"') },
    sprout: { svg: line('M50 6V-6', '#2F9E6E', 2.6) + p('M50 -5Q38 -18 30 -8Q40 -2 50 -5Z', '#4CC38A') + p('M50 -5Q62 -18 70 -8Q60 -2 50 -5Z', '#2F9E6E') },
    halo: { svg: e(50, -10, 22, 5.5, 'none', 'stroke="#FFD45C" stroke-width="3.4" class="won-halo"') },
    beret: { svg: e(48, 2, 31, 11, 'var(--c)', 'transform="rotate(-8 50 2)"') + p('M22 10q28 -8 56 0v5q-28 -8 -56 0Z', 'var(--c2)') + line('M50 -9l2 -6', 'var(--c2)', 2.6), colors: [['#E5484D', '#B4232A'], ['#1E3A8A', '#16203A'], ['#2F9E6E', '#1D7350'], ['#7B4FD6', '#5A34AB']] },
    headband: { svg: p('M19 13Q50 -5 81 13l-1 7Q50 3 20 20Z', 'var(--c)') + line('M23 16Q50 0 77 16', 'var(--c2)', 1.4), colors: [['#E5484D', '#fff'], ['#fff', '#E5484D'], ['#FFC53D', '#D97A00'], ['#2FB5A0', '#fff']] },
    pirate: { svg: p('M10 15Q20 -9 50 -13Q80 -9 90 15Q50 2 10 15Z', '#16203A') + c(50, 0, 4.4, '#fff') + c(48.4, -.4, 1, '#16203A') + c(51.6, -.4, 1, '#16203A') + line('M43 7l14 -4M43 3l14 4', '#fff', 1.8) },
    cowboy: { svg: p('M4 10Q26 20 50 13Q74 20 96 10Q84 2 70 8Q50 3 30 8Q16 2 4 10Z', '#8A5A33') + p('M30 10Q28 -16 42 -14Q50 -9 58 -14Q72 -16 70 10Q50 4 30 10Z', '#A06A3C') + p('M30 4q20 -6 40 0l0 5q-20 -6 -40 0Z', '#5C3A1E') + star(50, 3, 2.6, '#FFC53D') },
    helmet: { svg: p('M17 17Q50 -22 83 17Q50 7 17 17Z', 'var(--c)') + line('M34 2q4 -6 10 -8M50 -1v-8M66 2q-4 -6 -10 -8', 'var(--c2)', 3) + line('M19 15Q50 5 81 15', 'var(--c2)', 2), colors: [['#3FB6FF', '#16203A'], ['#E5484D', '#fff'], ['#FFC53D', '#16203A'], ['#2F9E6E', '#fff']] },
    viking: { svg: p('M22 9Q4 5 7 -15Q13 -2 27 0Z', '#F7F3EA', 'stroke="#C9BFA8" stroke-width="1"') + p('M78 9Q96 5 93 -15Q87 -2 73 0Z', '#F7F3EA', 'stroke="#C9BFA8" stroke-width="1"') + p('M22 15Q50 -17 78 15Z', '#9AA5B8') + p('M20 11q30 -9 60 0v6q-30 -9 -60 0Z', '#6B7280') + p('M47 -2h6v10h-6Z', '#6B7280') + c(30, 13, 1.4, '#E6ECF5') + c(70, 13, 1.4, '#E6ECF5') },
    fedora: { svg: e(50, 12, 41, 6, 'var(--c2)') + p('M30 10Q30 -14 44 -11Q50 -8 56 -11Q70 -14 70 10Q50 4 30 10Z', 'var(--c)') + p('M30 4q20 -6 40 0v5q-20 -6 -40 0Z', '#16203A'), colors: [['#6B7280', '#4B5563'], ['#A06A3C', '#8A5A33'], ['#F7F3EA', '#C9BFA8']] },
    bucket: { svg: p('M27 5Q50 -18 73 5L86 19Q50 6 14 19Z', 'var(--c)') + line('M27 6Q50 -3 73 6', 'var(--c2)', 1.6) + line('M20 14Q50 3 80 14', 'var(--c2)', 1.2, 'stroke-dasharray="2 2"'), colors: [['#F7F3EA', '#C9BFA8'], ['#2FB5A0', '#1F8C7B'], ['#FFC53D', '#D99A00'], ['#FF7CA8', '#D93A6B']] },
    earmuff: { svg: line('M17 24Q50 -24 83 24', '#4B5563', 3.4) + c(14, 31, 9.5, 'var(--c)', 'stroke="rgba(0,0,0,.12)" stroke-width="1"') + c(86, 31, 9.5, 'var(--c)', 'stroke="rgba(0,0,0,.12)" stroke-width="1"') + c(12, 29, 3, 'var(--c2)') + c(84, 29, 3, 'var(--c2)'), colors: [['#FF7CA8', '#FFC1D6'], ['#fff', '#E6ECF5'], ['#E5484D', '#FF9A9D'], ['#7B4FD6', '#B79CF0']] },
    antenna: { svg: line('M40 3L33 -15M60 3L67 -15', '#16203A', 2.2) + c(33, -17, 4, 'var(--c)') + c(67, -17, 4, 'var(--c)'), colors: [['#FFD45C'], ['#FF5C8A'], ['#2FB5A0']] },
    mushroom: { svg: p('M15 15Q17 -22 50 -22Q83 -22 85 15Q50 4 15 15Z', 'var(--c)') + c(33, -3, 5.5, '#fff') + c(55, -12, 4.4, '#fff') + c(71, 1, 4.8, '#fff') + c(46, 3, 2.6, '#fff'), colors: [['#E5484D'], ['#F28C28'], ['#7B4FD6']] },
    pumpkin: { svg: p('M19 15Q14 -16 50 -16Q86 -16 81 15Q50 5 19 15Z', '#F28C28') + line('M35 11Q30 -4 40 -15M65 11Q70 -4 60 -15M50 8v-23', '#C96A0C', 1.6) + p('M47 -15q-1 -8 6 -10l2 4q-3 1 -3 6Z', '#2F9E6E') },
    bear: { svg: c(23, 5, 10.5, '#A06A3C', 'stroke="#6B4A2B" stroke-width="1.2"') + c(23, 5, 5, '#E8C39E') + c(77, 5, 10.5, '#A06A3C', 'stroke="#6B4A2B" stroke-width="1.2"') + c(77, 5, 5, '#E8C39E') },
    fox: { svg: p('M14 26L10 -8L38 6Z', '#F28C28', 'stroke="#C96A0C" stroke-width="1.4"') + p('M18 15L16 -1L30 7Z', '#fff') + p('M86 26L90 -8L62 6Z', '#F28C28', 'stroke="#C96A0C" stroke-width="1.4"') + p('M82 15L84 -1L70 7Z', '#fff') },
    sailor: { svg: p('M25 9Q50 -16 75 9Q50 2 25 9Z', '#fff', 'stroke="#9FB3D9" stroke-width="1.2"') + p('M21 8q29 -10 58 0v7q-29 -10 -58 0Z', '#fff', 'stroke="#9FB3D9" stroke-width="1.2"') + line('M23 12q27 -9 54 0', '#1E3A8A', 2) + p('M50 -2l-4 5h8Z', '#1E3A8A') },
    police: { svg: p('M21 11Q50 -20 79 11Q50 3 21 11Z', '#1E3A8A') + p('M25 10q25 -8 50 0q3 6 -3 7q-22 -6 -44 0q-6 -1 -3 -7Z', '#16203A') + star(50, -3, 4.4, '#FFC53D') },
    nurse: { svg: p('M29 9L32 -10Q50 -16 68 -10L71 9Q50 2 29 9Z', '#fff', 'stroke="#9FB3D9" stroke-width="1.4"') + p('M48 -10h4v4h4v4h-4v4h-4v-4h-4v-4h4Z', '#E5484D') },
    tiara: { svg: p('M29 11L33 -1L42 6L50 -8L58 6L67 -1L71 11Q50 4 29 11Z', '#EEF2F9', 'stroke="#9FB3D9" stroke-width="1.4"') + c(50, -9, 2.6, '#FF7CA8') + c(33, -2, 1.8, '#7CC4F5') + c(67, -2, 1.8, '#7CC4F5') + c(50, 4, 2, '#7B4FD6') },
    headphones: { svg: line('M16 26Q50 -26 84 26', '#2B3648', 4.4) + e(13, 32, 6.5, 10.5, 'var(--c)', 'stroke="#2B3648" stroke-width="1.6"') + e(87, 32, 6.5, 10.5, 'var(--c)', 'stroke="#2B3648" stroke-width="1.6"'), colors: [['#E5484D'], ['#FFC53D'], ['#2FB5A0'], ['#fff']] },
    propeller: { svg: p('M22 14Q50 -14 78 14Q50 6 22 14Z', '#3F8CFB', 'stroke="#0F3383" stroke-width="1.2"') + p('M50 0Q68 2 78 14Q62 8 50 7Z', '#E5484D') + p('M50 0Q32 2 22 14Q38 8 50 7Z', '#FFC53D') + line('M50 0v-9', '#16203A', 2.2) + e(50, -10, 14, 2.8, '#2FB5A0', 'class="won-halo"') + c(50, -10, 2, '#16203A') },
    gat: { svg: e(50, 11, 47, 6, 'rgba(22,32,58,.72)', 'stroke="#16203A" stroke-width="1"') + p('M36 9L39 -15h22L64 9Q50 5 36 9Z', '#16203A') + line('M37 6q13 -4 26 0', '#4B5563', 1.4) },
    eggshell: { svg: p('M21 14Q50 -26 79 14L71 6L62 14L54 5L46 14L38 5L29 14Z', '#FFF7E0', 'stroke="#D9C99A" stroke-width="1.4"') + line('M40 -6q3 -3 7 -3', '#fff', 2) },
    frog: { svg: c(31, 1, 10, '#5DBB63', 'stroke="#2F7D3A" stroke-width="1.2"') + c(31, 1, 5.4, '#fff') + c(32, 2, 2.4, '#16203A') + c(69, 1, 10, '#5DBB63', 'stroke="#2F7D3A" stroke-width="1.2"') + c(69, 1, 5.4, '#fff') + c(68, 2, 2.4, '#16203A') },
    unicorn: { tall: 1, svg: p('M45 5L50 -25L55 5Q50 3 45 5Z', '#FFD45C', 'stroke="#D99A00" stroke-width="1"') + line('M46.5 -3l7 -3M47.5 -10l5 -2.4M48.6 -17l3 -1.4', '#D99A00', 1.2) + p('M22 14L18 -2L34 6Z', '#fff', 'stroke="#C9BFA8" stroke-width="1"') + p('M78 14L82 -2L66 6Z', '#fff', 'stroke="#C9BFA8" stroke-width="1"') },
    visor: { svg: p('M21 14Q50 -2 79 14l-1 6Q50 5 22 20Z', 'var(--c)') + p('M60 10Q90 6 98 20Q82 14 64 18Z', 'var(--c2)'), colors: [['#fff', '#3F8CFB'], ['#FF7CA8', '#D93A6B'], ['#2FB5A0', '#1F8C7B'], ['#FFC53D', '#D99A00']] },
    firefighter: { svg: p('M18 16Q50 -22 82 16Z', '#E5484D') + p('M8 14h84a3 3 0 0 1 0 6h-84a3 3 0 0 1 0 -6Z', '#B4232A') + p('M43 -4h14v9l-7 6l-7 -6Z', '#FFC53D', 'stroke="#D99A00" stroke-width="1"') },
    bandana: { svg: p('M19 14Q50 -18 81 14Q50 4 19 14Z', 'var(--c)') + [[34, 3], [46, -3], [58, 0], [68, 6], [42, 6], [54, 7]].map(([x, y]) => c(x, y, 1.5, '#fff')).join('') + p('M80 11l13 -3l-4 8l8 6l-15 -3Z', 'var(--c)'), colors: [['#E5484D'], ['#1E3A8A'], ['#2F9E6E'], ['#16203A']] },
  };

  // 목·앞에 두르는 것
  const NECKS = {
    bowtie: { svg: p('M50 90L37 83v14Z', 'var(--c)') + p('M50 90L63 83v14Z', 'var(--c)') + c(50, 90, 3.2, 'var(--c2)'), colors: [['#E5484D', '#B4232A'], ['#16203A', '#000'], ['#FFC53D', '#D99A00'], ['#FF5C8A', '#D93A6B']] },
    tie: { svg: p('M46 82h8l-1.5 4l3 10l-5.5 5l-5.5 -5l3 -10Z', 'var(--c)') + line('M46 90l8 3', 'var(--c2)', 1.4), colors: [['#E5484D', '#fff'], ['#16203A', '#7FA6E8'], ['#2F9E6E', '#fff']] },
    scarf: { svg: p('M7 70Q50 96 93 70l2 10Q50 108 5 80Z', 'var(--c)') + p('M66 86l12 -3l4 26l-12 3Z', 'var(--c)') + line('M71 110v5M76 109v5', 'var(--c)', 1.6) + line('M20 79l3 8M34 85l2 8M50 88v8M64 86l-1 8', 'var(--c2)', 1.6), colors: [['#E5484D', '#fff'], ['#2FB5A0', '#fff'], ['#FFC53D', '#D97A00'], ['#7B4FD6', '#fff']] },
    lanyard: { svg: line('M22 62Q36 84 50 88Q64 84 78 62', '#16203A', 1.8) + p('M43 87h14v14h-14Z', '#fff', 'stroke="#9FB3D9" stroke-width="1"') + p('M43 87h14v4h-14Z', '#1E5BD3') + c(50, 95, 2, '#9FB3D9') },
    medal: { svg: p('M40 78l10 12l10 -12l-4 -2l-6 8l-6 -8Z', '#E5484D') + c(50, 93, 6.5, '#FFC53D', 'stroke="#D99A00" stroke-width="1.4"') + star(50, 93, 3.4, '#fff') },
    lei: { svg: [12, 22, 34, 46, 58, 70, 82].map((x, i) => c(x + 3, 72 + 15 * Math.sin(Math.PI * (i + .5) / 7), 5.4, ['#FF7CA8', '#FFD45C', '#fff', '#FF9F1C'][i % 4], 'stroke="rgba(0,0,0,.12)" stroke-width=".8"')).join('') },
    pearls: { svg: [14, 24, 34, 44, 56, 66, 76, 86].map((x, i) => c(x, 66 + 17 * Math.sin(Math.PI * (i + .5) / 8), 3, '#FFFDF5', 'stroke="#C9BFA8" stroke-width=".8"')).join('') + c(50, 86, 3.6, 'var(--c)', 'stroke="rgba(0,0,0,.2)" stroke-width=".8"'), colors: [['#FF7CA8'], ['#3FB6FF'], ['#2FB5A0']] },
    kerchief: { svg: p('M10 68Q50 90 90 68L50 104Z', 'var(--c)') + line('M10 68Q50 90 90 68', 'var(--c2)', 3) + c(42, 88, 1.4, 'var(--c2)') + c(58, 88, 1.4, 'var(--c2)') + c(50, 96, 1.4, 'var(--c2)'), colors: [['#E5484D', '#fff'], ['#1E5BD3', '#fff'], ['#FFC53D', '#D97A00'], ['#2F9E6E', '#fff']] },
    bell: { svg: line('M12 68Q50 92 88 68', '#E5484D', 4.4) + c(50, 92, 6, '#FFC53D', 'stroke="#D99A00" stroke-width="1.2"') + line('M45 92h10', '#D99A00', 1.2) + c(50, 95.5, 1.3, '#8A5A33') },
    whistle: { svg: line('M24 63Q38 84 50 88Q62 84 76 63', '#E5484D', 1.8) + p('M44 88h13a5 5 0 0 1 0 10h-8a5 5 0 0 1 -5 -5Z', '#C9D2E3', 'stroke="#6B7280" stroke-width="1"') + c(55, 93, 1.8, '#2B3648') },
    camera: { svg: line('M22 62Q36 82 44 86M78 62Q64 82 56 86', '#16203A', 2) + p('M36 84h28a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-28a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3Z', '#2B3648') + p('M43 81h9v4h-9Z', '#4B5563') + c(50, 93, 6, '#9FB3D9', 'stroke="#fff" stroke-width="1.6"') + c(50, 93, 2.4, '#16203A') + c(61, 88, 1.4, '#FFC53D') },
    stetho: { svg: line('M28 62Q30 86 44 88Q50 89 50 96M72 62Q70 86 56 88Q50 89 50 96', '#4B5563', 2.2) + c(50, 98, 4.4, '#C9D2E3', 'stroke="#6B7280" stroke-width="1.4"') + c(28, 61, 2, '#16203A') + c(72, 61, 2, '#16203A') },
    corsage: { svg: [0, 72, 144, 216, 288].map(a => e(68, 80, 3, 4.6, 'var(--c)', `transform="rotate(${a} 68 85)"`)).join('') + c(68, 85, 2.6, '#FFD45C') + p('M64 90q-6 4 -8 10q7 -2 10 -8Z', '#2F9E6E'), colors: [['#FF7CA8'], ['#E5484D'], ['#fff'], ['#B79CF0']] },
  };

  // 옷: 공 안쪽(얼굴 아래)에 그려 공 모양대로 잘린다
  const B = 'M-2 57Q50 80 102 57V102H-2Z';
  const CLOTHES = {
    suit: p(B, '#1F2937') + p('M36 80L50 101L64 80L58 74H42Z', '#fff') + line('M-2 57Q50 80 102 57', '#111827', 2),
    vest: p(B, '#FF7A1A') + line('M-2 68Q50 92 102 68', '#FFF27A', 5.5) + line('M-2 57Q50 80 102 57', '#D95F00', 2),
    raincoat: p('M-2 -2H102V102H-2Z', '#FFD400') + line('M-2 60Q50 82 102 60', '#F2B600', 2.4) + c(50, 90, 2.4, '#C98F00') + c(50, 97, 2.4, '#C98F00'),
    stripe: p(B, '#fff') + line('M-2 65Q50 88 102 65M-2 75Q50 98 102 75M4 88Q50 106 96 88', 'var(--c)', 4),
    hoodie: p(B, 'var(--c)') + line('M-2 57Q50 80 102 57', 'var(--c2)', 3) + line('M43 82v10M57 82v10', '#fff', 1.8) + c(43, 93, 1.6, '#fff') + c(57, 93, 1.6, '#fff'),
    apron: p(B, '#F7F3EA') + p('M38 84h24v10a6 6 0 0 1 -6 6h-12a6 6 0 0 1 -6 -6Z', 'none', 'stroke="#C9BFA8" stroke-width="1.6"') + line('M-2 57Q50 80 102 57', '#C9BFA8', 2),
    pajama: p('M-2 -2H102V102H-2Z', '#8FB4F2') + [[10, 66], [22, 82], [8, 44], [90, 66], [78, 82], [92, 44], [50, 92], [36, 90], [64, 90], [18, 22], [82, 22], [50, 8]].map(([x, y]) => star(x, y, 3.2, '#FFE28A')).join(''),
    santa: p(B, '#E5484D') + line('M-2 58Q50 81 102 58', '#fff', 6) + p('M20 86q30 12 60 0v8q-30 12 -60 0Z', '#16203A') + p('M45 86h10v9h-10Z', '#FFC53D'),
    royal: p(B, '#6B2FB3') + line('M-2 58Q50 81 102 58', '#fff', 7) + [6, 20, 34, 50, 66, 80, 94].map(x => c(x, 58 + 11.5 * (1 - ((x - 50) / 52) ** 2), 1.3, '#16203A')).join(''),
    overalls: p(B, '#3565A8') + p('M40 82h20v14h-20Z', '#2B5390', 'stroke="#FFD45C" stroke-width="1" stroke-dasharray="2 1.6"') + c(34, 78, 2.2, '#FFD45C') + c(66, 78, 2.2, '#FFD45C'),
    sweater: p(B, 'var(--c)') + line('M-2 66l8 5l8 -3l8 6l8 -3l8 6l8 -2l8 2l8 -6l8 3l8 -6l8 3l8 -5', '#fff', 2.4) + line('M-2 57Q50 80 102 57', 'var(--c2)', 4),
    aloha: p(B, '#FF7A59') + [[10, 68], [26, 80], [90, 68], [74, 80], [50, 92], [12, 88], [88, 88]].map(([x, y]) => [0, 90, 180, 270].map(a => e(x, y - 2.6, 1.8, 2.8, '#FFE9A3', `transform="rotate(${a} ${x} ${y})"`)).join('')).join(''),
    tshirt: p(B, 'var(--c)') + line('M-2 57Q50 80 102 57', 'var(--c2)', 3.4) + star(50, 90, 5, 'var(--c2)'),
    labcoat: p(B, '#fff') + p('M38 78L50 102L62 78L56 73H44Z', '#BFE3F5') + line('M38 78L46 102M62 78L54 102', '#C9D2E3', 1.6) + p('M66 86h12v8h-12Z', 'none', 'stroke="#C9D2E3" stroke-width="1.2"') + line('M70 84v6', '#1E5BD3', 1.6) + line('M-2 57Q50 80 102 57', '#C9D2E3', 2),
    jersey: p(B, 'var(--c)') + line('M-2 59Q50 82 102 59', '#fff', 3) + t(50, 99, 15, '#fff', '1', 'font-family="Arial,sans-serif"') + line('M8 70v30M92 70v30', 'var(--c2)', 3),
    denim: p(B, '#4A78B8') + line('M50 78V102', '#2F568F', 1.6) + c(50, 84, 1.5, '#FFD45C') + c(50, 92, 1.5, '#FFD45C') + p('M26 80h12v7h-12ZM62 80h12v7h-12Z', 'none', 'stroke="#E9C46A" stroke-width="1" stroke-dasharray="2 1.4"') + line('M-2 57Q50 80 102 57', '#2F568F', 3),
    tuxedo: p(B, '#111827') + p('M40 78L50 102L60 78L56 74H44Z', '#fff') + c(50, 86, 1.3, '#111827') + c(50, 93, 1.3, '#111827') + p('M40 78L30 74L46 100ZM60 78L70 74L54 100Z', '#2B3648'),
    space: p(B, '#F2F5FA') + line('M-2 58Q50 81 102 58', '#C9D2E3', 5) + p('M38 82h24v13h-24Z', '#DDE4F0', 'stroke="#9FB3D9" stroke-width="1"') + c(44, 88, 2, '#E5484D') + c(50, 88, 2, '#FFC53D') + c(56, 88, 2, '#2F9E6E') + p('M10 76h10v6h-10Z', '#1E5BD3'),
    sailor: p(B, '#fff') + p('M22 64Q50 78 78 64L50 98Z', '#1E3A8A') + line('M26 68L50 94L74 68', '#fff', 1.4) + p('M50 92l-7 8h14Z', '#E5484D'),
    polka: p(B, 'var(--c)') + [[8, 70], [24, 78], [40, 86], [60, 86], [76, 78], [92, 70], [14, 90], [32, 96], [50, 98], [68, 96], [86, 90]].map(([x, y]) => c(x, y, 2.6, '#fff')).join(''),
    hanbok: p(B, 'var(--c)') + p('M30 70Q50 82 70 70L52 96h-4Z', '#fff') + line('M32 71L50 95L68 71', 'var(--c2)', 2.4) + p('M52 88q10 0 14 12l-5 1q-2 -8 -9 -8Z', 'var(--c2)') + p('M52 88l3 13l-5 0Z', 'var(--c2)'),
    officer: p(B, '#1E3A8A') + line('M50 78V102', '#16203A', 1.4) + p('M62 80h10v6l-5 4l-5 -4Z', '#FFC53D') + p('M26 80h12v5h-12Z', '#16203A') + c(50, 86, 1.4, '#FFC53D') + c(50, 94, 1.4, '#FFC53D') + line('M-2 57Q50 80 102 57', '#16203A', 3),
    firecoat: p(B, '#2B3648') + line('M-2 66Q50 90 102 66', '#FFE14D', 4) + line('M-2 67.6Q50 91.6 102 67.6', '#C9D2E3', 1.4) + line('M0 86Q50 104 100 86', '#FFE14D', 4),
    ninja: p(B, '#16203A') + p('M30 70L50 92L70 70L64 66L50 82L36 66Z', '#2B3648') + line('M-2 80Q50 100 102 80', '#E5484D', 4) + p('M56 88l10 3l-8 4Z', '#E5484D'),
    plaid: p(B, 'var(--c)') + line('M-2 68Q50 92 102 68M-2 82Q50 104 102 82', 'var(--c2)', 2.6) + line('M14 62V102M32 70V102M50 74V102M68 70V102M86 62V102', 'var(--c2)', 2.6, 'opacity=".75"'),
    heartknit: p(B, 'var(--c)') + heart(50, 90, 7, '#fff') + line('M-2 57Q50 80 102 57', 'var(--c2)', 4),
    rainbow: ['#E5484D', '#F28C28', '#FFC53D', '#2F9E6E', '#3F8CFB', '#7B4FD6'].map((k, i) => p(`M-2 ${57 + i * 8}Q50 ${80 + i * 8} 102 ${57 + i * 8}V102H-2Z`, k)).join(''),
    camo: p(B, '#6B7F4A') + [[12, 72, 9, 5], [36, 86, 10, 5], [64, 80, 9, 6], [88, 72, 8, 5], [20, 94, 9, 4], [78, 94, 10, 4]].map(([x, y, a, b], i) => e(x, y, a, b, i % 2 ? '#3F4F2A' : '#8E9B63')).join(''),
    bee: p(B, '#FFC53D') + line('M-2 66Q50 90 102 66M-2 80Q50 102 102 80', '#16203A', 5.5),
    track: p(B, 'var(--c)') + line('M50 78V102', '#fff', 1.8) + p('M48 80h4v5h-4Z', '#C9D2E3') + line('M6 64V102M94 64V102', '#fff', 3) + line('M-2 57Q50 80 102 57', 'var(--c2)', 4),
    dobok: p(B, '#fff') + line('M34 70L52 100M66 70L44 92', '#C9D2E3', 2.4) + line('M-2 84Q50 104 102 84', '#16203A', 5) + p('M46 92h8v9h-8Z', '#16203A') + line('M-2 57Q50 80 102 57', '#C9D2E3', 2),
    hero: p(B, 'var(--c)') + p('M38 80h24l-12 20Z', '#FFC53D', 'stroke="#D99A00" stroke-width="1"') + star(50, 87, 4, 'var(--c)') + line('M-2 58Q50 81 102 58', 'var(--c2)', 4),
    cardigan: p(B, 'var(--c)') + p('M40 76L50 102L60 76L56 73H44Z', '#fff') + line('M40 76L50 102L60 76', 'var(--c2)', 2.4) + c(46, 96, 1.4, 'var(--c2)') + c(42.5, 88, 1.4, 'var(--c2)'),
    dress: p(B, 'var(--c)') + line('M-2 58Q50 81 102 58', '#fff', 4.5, 'stroke-dasharray="1 5"') + p('M50 84l-9 -5v12ZM50 84l9 -5v12Z', 'var(--c2)') + c(50, 84, 2.4, '#fff'),
  };
  const CLOTH_COLORS = { stripe: [['#1E3A8A'], ['#E5484D'], ['#2F9E6E']], hoodie: [['#E5484D', '#B4232A'], ['#6B7280', '#4B5563'], ['#2F9E6E', '#1D7350'], ['#F28C28', '#C96A0C']], sweater: [['#2F9E6E', '#1D7350'], ['#B4232A', '#8A1A20'], ['#F28C28', '#C96A0C'], ['#5A34AB', '#44268A']], heartknit: [['#E5484D', '#B4232A'], ['#2F9E6E', '#1D7350'], ['#F28C28', '#C96A0C'], ['#7B4FD6', '#5A34AB'], ['#FF7CA8', '#D93A6B']], track: [['#E5484D', '#B4232A'], ['#2F9E6E', '#1D7350'], ['#F28C28', '#C96A0C'], ['#7B4FD6', '#5A34AB'], ['#FF7CA8', '#D93A6B']], hero: [['#E5484D', '#B4232A'], ['#2F9E6E', '#1D7350'], ['#F28C28', '#C96A0C'], ['#7B4FD6', '#5A34AB'], ['#FF7CA8', '#D93A6B']], cardigan: [['#E5484D', '#B4232A'], ['#2F9E6E', '#1D7350'], ['#F28C28', '#C96A0C'], ['#7B4FD6', '#5A34AB'], ['#FF7CA8', '#D93A6B']], dress: [['#E5484D', '#B4232A'], ['#2F9E6E', '#1D7350'], ['#F28C28', '#C96A0C'], ['#7B4FD6', '#5A34AB'], ['#FF7CA8', '#D93A6B']], plaid: [['#E5484D', '#B4232A'], ['#2F9E6E', '#1D7350'], ['#F28C28', '#C96A0C'], ['#7B4FD6', '#5A34AB'], ['#FF7CA8', '#D93A6B']], tshirt: [['#fff', '#3F8CFB'], ['#FFC53D', '#D97A00'], ['#2FB5A0', '#fff'], ['#FF7CA8', '#fff'], ['#16203A', '#FFC53D']], jersey: [['#E5484D', '#B4232A'], ['#1E5BD3', '#16203A'], ['#2F9E6E', '#1D7350'], ['#FFC53D', '#16203A']], polka: [['#E5484D'], ['#1E3A8A'], ['#FF7CA8'], ['#2FB5A0']], hanbok: [['#FF7CA8', '#B4232A'], ['#7FD0C0', '#1E3A8A'], ['#FFD45C', '#E5484D'], ['#B79CF0', '#5A34AB']] };

  // 손에 드는 것: tall은 머리 위로 올라오는 것, wide는 옆으로 많이 나오는 것(화면 끝에서 여유를 더 둔다)
  const PROPS = {
    umbrella: { tall: 1, wide: 1, colors: [['#E5484D', '#B4232A'], ['#FFC53D', '#D99A00'], ['#2FB5A0', '#1F8C7B'], ['#7B4FD6', '#5A34AB'], ['#FF7CA8', '#D93A6B']],
      svg: `<g class="won-rainfall">${[-10, 2, 16, 104, 118, 130].map((x, i) => line(`M${x} -30l-2 8`, '#5BB6FF', 2, `class="won-drop" style="animation-delay:${(-i * .23).toFixed(2)}s"`)).join('')}</g>`
        + line('M96 60L64 -6', '#6B4A2B', 2.6) + line('M96 60q3 7 -4 7', '#6B4A2B', 2.6)
        + p('M6 -4Q62 -54 118 -4Q104 -12 90 -4Q76 -12 62 -4Q48 -12 34 -4Q20 -12 6 -4Z', 'var(--c)') + line('M62 -28Q50 -18 34 -4M62 -28Q74 -18 90 -4M62 -29v25', 'var(--c2)', 1.4) + c(62, -30, 2.2, 'var(--c2)') + hand(93, 55) },
    balloon: { tall: 1, wide: 1, colors: [['#E5484D'], ['#FFC53D'], ['#2FB5A0'], ['#7B4FD6'], ['#FF7CA8'], ['#3FB6FF']],
      svg: `<g class="won-sway">` + line('M97 60Q106 30 110 -4', '#8A94A8', 1.4) + e(110, -18, 13, 15.5, 'var(--c)') + p('M107 -3h6l-3 -4Z', 'var(--c)') + e(105, -24, 3.4, 5, 'rgba(255,255,255,.55)') + '</g>' + hand(97, 60) },
    balloons: { tall: 1, wide: 1,
      svg: `<g class="won-sway">` + line('M97 60Q100 30 98 0M97 60Q108 30 114 -2M97 60Q116 36 128 12', '#8A94A8', 1.3) + e(98, -12, 11, 13, '#E5484D') + e(128, 2, 10, 12, '#FFC53D') + e(114, -15, 11.5, 13.5, '#3FB6FF') + '</g>' + hand(97, 60) },
    flag: { wide: 1, colors: [['#E5484D'], ['#1E5BD3'], ['#2F9E6E'], ['#FF9F1C']],
      svg: line('M99 66V8', '#8A6A43', 2.6) + p('M99 9Q109 3 119 9T137 9V27Q128 21 119 27T99 27Z', 'var(--c)', 'class="won-wave"') + c(99, 7, 2.6, '#FFC53D') + hand(99, 60) },
    lollipop: { svg: line('M98 64L105 30', '#E9E2D0', 2.6) + c(107, 22, 11, '#FF7CA8') + line('M107 22a4 4 0 1 1 4 4a7.5 7.5 0 1 1 -7.5 -7.5', '#fff', 2.2) + hand(98, 62) },
    coffee: { svg: p('M93 44h18l-2.4 20h-13.2Z', '#fff', 'stroke="#C9BFA8" stroke-width="1.2"') + p('M94 50h16l-1 9h-14Z', '#8A5A33') + p('M92 41h20v4h-20Z', '#6B4A2B') + line('M98 36q-3 -4 0 -8M106 36q3 -4 0 -8', '#B9C2D4', 1.8, 'class="won-steam"') + hand(92, 60) },
    magnifier: { svg: line('M98 62L104 44', '#6B4A2B', 3.6) + c(108, 32, 12, 'rgba(190,225,255,.55)', 'stroke="#2B3648" stroke-width="3"') + line('M102 28q3 -5 9 -5', '#fff', 2) + hand(98, 62) },
    wand: { svg: line('M98 64L111 28', '#3B2A6B', 2.8) + star(113, 20, 9.5, '#FFC53D', 'class="won-twinkle"') + star(126, 34, 3.4, '#FFE28A', 'class="won-twinkle" style="animation-delay:-.4s"') + star(100, 8, 3, '#FFE28A', 'class="won-twinkle" style="animation-delay:-.8s"') + hand(98, 62) },
    flower: { colors: [['#FF7CA8'], ['#FFC53D'], ['#B58CFF'], ['#fff'], ['#FF6B4A']],
      svg: line('M99 64Q101 44 105 30', '#2F9E6E', 2.6) + p('M101 50q8 -8 12 -2q-6 6 -12 2Z', '#4CC38A') + [0, 60, 120, 180, 240, 300].map(a => e(105, 15, 4.6, 7, 'var(--c)', `transform="rotate(${a} 105 23)" stroke="rgba(0,0,0,.1)" stroke-width=".6"`)).join('') + c(105, 23, 4.4, '#F5A800') + hand(99, 62) },
    book: { svg: p('M88 46q9 -4 16 1q7 -5 16 -1v20q-9 -4 -16 1q-7 -5 -16 -1Z', '#fff', 'stroke="#1E5BD3" stroke-width="1.8"') + line('M104 47v20M92 52q5 -2 9 0M92 57q5 -2 9 0M107 52q5 -2 9 0M107 57q5 -2 9 0', '#9FB3D9', 1.2) + hand(90, 66) + hand(118, 66) , wide: 1 },
    sign: { wide: 1, texts: SIGN[WLANG] || SIGN.ko,
      svg: line('M104 68V30', '#8A6A43', 2.8) + p('M78 2h52a4 4 0 0 1 4 4v20a4 4 0 0 1 -4 4h-52a4 4 0 0 1 -4 -4v-20a4 4 0 0 1 4 -4Z', '#fff', 'stroke="#1E5BD3" stroke-width="2"') + `<text x="104" y="20.5" font-size="11" font-weight="800" text-anchor="middle" fill="#1747B5" class="won-sign-text"></text>` + hand(104, 62) },
    pinwheel: { svg: line('M99 66L106 24', '#8A6A43', 2.6) + `<g class="won-whirl">` + [0, 90, 180, 270].map((a, i) => p('M106 24L106 8Q118 10 116 24Z', ['#E5484D', '#FFC53D', '#2FB5A0', '#3FB6FF'][i], `transform="rotate(${a} 106 24)"`)).join('') + '</g>' + c(106, 24, 2.4, '#fff', 'stroke="#8A94A8" stroke-width="1"') + hand(99, 62) },
    icecream: { svg: p('M97 44h14l-7 22Z', '#E3B46A', 'stroke="#C9923C" stroke-width="1"') + c(104, 39, 8.5, '#FF9DB5') + c(104, 28, 6.8, '#A8E6CF') + c(104, 20, 2.6, '#E5484D') + hand(104, 62) },
    pompom: { wide: 1, colors: [['#FFC53D', '#FF9F1C'], ['#FF7CA8', '#E5488B'], ['#3FB6FF', '#1E5BD3']],
      svg: [[-2, 46], [102, 46]].map(([x, y], k) => `<g class="won-cheer" style="animation-delay:${-k * .25}s">` + [0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => e(x, y - 8, 4, 9, i % 2 ? 'var(--c)' : 'var(--c2)', `transform="rotate(${a} ${x} ${y})"`)).join('') + c(x, y, 5, 'var(--c)') + '</g>').join('') },
    gift: { colors: [['#E5484D', '#FFC53D'], ['#2F9E6E', '#fff'], ['#7B4FD6', '#FFD45C'], ['#3FB6FF', '#FF7CA8']],
      svg: p('M91 44h24v20h-24Z', 'var(--c)') + p('M89 39h28v7h-28Z', 'var(--c)', 'stroke="rgba(0,0,0,.15)" stroke-width=".8"') + p('M100.5 39h5v25h-5Z', 'var(--c2)') + p('M103 39q-10 -12 -12 -4q2 5 12 4q10 1 12 -4q-2 -8 -12 4Z', 'var(--c2)') + hand(90, 62) },
    sparkler: { tall: 1, svg: line('M98 64L108 18', '#8A94A8', 1.8) + `<g class="won-twinkle">` + star(109, 12, 9, '#FFD45C') + line('M109 -4v-6M96 4l-5 -4M122 4l5 -4M94 16h-6M124 16h6', '#FFB02E', 1.8) + '</g>' + hand(98, 62) },
    fan: { svg: p('M100 58L84 26Q104 12 124 26Z', '#FDF3D7', 'stroke="#C9923C" stroke-width="1.4"') + line('M100 58L92 22M100 58L104 19M100 58L116 22', '#C9923C', 1.2) + c(104, 34, 4, '#E5484D') + hand(100, 60), cls: 'won-fanning' },
    dumbbell: { svg: line('M22 -8H78', '#6B7280', 3.4) + p('M12 -18h10v20h-10ZM78 -18h10v20h-10Z', '#2B3648') + p('M6 -13h6v10h-6ZM88 -13h6v10h-6Z', '#4B5563'), cls: 'won-lift' },
    kite: { tall: 1, wide: 1, svg: `<g class="won-sway">` + line('M97 60Q112 30 120 -6', '#8A94A8', 1.2) + p('M120 -34L134 -18L120 0L106 -18Z', '#FF7A59', 'stroke="#C94A2C" stroke-width="1.2"') + line('M120 -34V0M106 -18H134', '#C94A2C', 1.2) + line('M120 0q-4 5 0 9q4 4 0 9', '#3FB6FF', 1.8) + '</g>' + hand(97, 60) },
    mug: { svg: p('M92 46h18v16a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4Z', 'var(--c)') + line('M110 50h3a4 4 0 0 1 0 8h-3', 'var(--c)', 2.4) + line('M97 40q-3 -4 0 -8M105 40q3 -4 0 -8', '#B9C2D4', 1.8, 'class="won-steam"') + hand(92, 62), colors: [['#fff'], ['#FFC53D'], ['#2FB5A0']] },
    bubble: { tall: 1, wide: 1, svg: line('M98 62L106 44', '#FF7CA8', 2.6) + c(108, 40, 4, 'none', 'stroke="#FF7CA8" stroke-width="2"') + [[116, 26, 5], [126, 8, 7.5], [110, 0, 4], [132, -14, 5.5], [118, -22, 3.4]].map(([x, y, r], i) => c(x, y, r, 'rgba(160,215,255,.35)', `stroke="#7CC4F5" stroke-width="1.2" class="won-bubble" style="animation-delay:${-i * .5}s"`)).join('') + hand(98, 62) },
    laptop: { wide: 1, svg: p('M88 40h30a2 2 0 0 1 2 2v19h-34v-19a2 2 0 0 1 2 -2Z', '#2B3648') + p('M89 43h28v16h-28Z', '#BFE3F5') + line('M92 55l5 -5l4 3l6 -7l6 4', '#1E5BD3', 1.6) + p('M82 61h42l-2 5h-38Z', '#9AA5B8') + hand(86, 68) + hand(120, 68) },
    phone: { svg: p('M97 34h14a3 3 0 0 1 3 3v24a3 3 0 0 1 -3 3h-14a3 3 0 0 1 -3 -3v-24a3 3 0 0 1 3 -3Z', '#2B3648') + p('M96.5 38h15v20h-15Z', '#BFE3F5') + heart(104, 47, 3.4, '#FF5C8A') + c(104, 61, 1.2, '#9AA5B8') + hand(96, 62) },
    snapcam: { svg: p('M90 42h28a3 3 0 0 1 3 3v15a3 3 0 0 1 -3 3h-28a3 3 0 0 1 -3 -3v-15a3 3 0 0 1 3 -3Z', '#2B3648') + p('M97 38h10v5h-10Z', '#4B5563') + c(104, 52, 7, '#9FB3D9', 'stroke="#fff" stroke-width="1.8"') + c(104, 52, 2.8, '#16203A') + c(116, 46, 1.6, '#FFC53D') + star(122, 34, 4, '#FFE28A', 'class="won-steam"') + hand(90, 64) },
    guitar: { wide: 1, svg: line('M100 58L124 20', '#6B4A2B', 3.4) + p('M121 14l7 4l-3 6l-7 -4Z', '#3A2A18') + e(95, 64, 12, 10, '#D98A3D', 'stroke="#8A5A33" stroke-width="1.4" transform="rotate(-32 95 64)"') + c(96, 63, 3.4, '#3A2A18') + line('M92 68L122 22', '#F7F3EA', .9) + hand(108, 46) },
    brush: { svg: line('M98 62L108 32', '#C9A040', 3) + p('M105 33l7 2l2 -9q-4 -8 -7 -2Z', 'var(--c)') + p('M104.5 34l8 2.4l-.6 2.6l-8 -2.4Z', '#9AA5B8') + c(118, 50, 2.4, 'var(--c)') + c(114, 58, 1.6, 'var(--c)') + hand(98, 62), colors: [['#E5484D'], ['#2F9E6E'], ['#7B4FD6'], ['#FF9F1C']] },
    wrench: { svg: line('M98 62L108 34', '#9AA5B8', 4.4) + p('M103 34a8 8 0 1 1 13 -4l-6 -1l-3 5Z', '#9AA5B8', 'stroke="#6B7280" stroke-width="1"') + hand(98, 62) },
    clipboard: { svg: p('M91 36h24a2 2 0 0 1 2 2v28a2 2 0 0 1 -2 2h-24a2 2 0 0 1 -2 -2v-28a2 2 0 0 1 2 -2Z', '#C9A040') + p('M92 40h22v25h-22Z', '#fff') + p('M98 33h10v6h-10Z', '#6B7280') + line('M95 46l2 2l3.4 -4M95 53l2 2l3.4 -4M95 60l2 2l3.4 -4', '#2F9E6E', 1.4) + line('M103 47h8M103 54h8M103 61h8', '#9FB3D9', 1.4) + hand(90, 66) },
    trophy: { tall: 1, svg: p('M94 16h22v10a11 11 0 0 1 -22 0Z', '#FFC53D', 'stroke="#D99A00" stroke-width="1.4"') + line('M94 19h-5a5 5 0 0 0 6 9M116 19h5a5 5 0 0 1 -6 9', '#D99A00', 2) + p('M103 36h4v9h-4Z', '#D99A00') + p('M97 45h16v5h-16Z', '#8A5A33') + star(105, 24, 4, '#fff') + hand(97, 54) + hand(113, 54) },
    sword: { tall: 1, svg: p('M103 44L107 4l5 -6l1 8l-4 39Z', '#DDE4F0', 'stroke="#9AA5B8" stroke-width="1"') + line('M97 45l18 2', '#D99A00', 3.4) + line('M105 47l-1 12', '#8A5A33', 3.6) + hand(104, 58) },
    rod: { tall: 1, wide: 1, svg: line('M96 62L122 -8', '#8A5A33', 2.4) + line('M122 -8Q134 6 130 40', '#9AA5B8', 1) + p('M124 40q6 -6 12 0q-6 6 -12 0Z', '#FF9F1C') + p('M136 40l5 -4v8Z', '#FF9F1C') + c(127, 39.4, .9, '#16203A') + hand(97, 60) },
    watercan: { wide: 1, svg: p('M92 44h18v20h-18Z', 'var(--c)', 'stroke="rgba(0,0,0,.18)" stroke-width="1"') + line('M110 50l12 -8', 'var(--c)', 3.4) + p('M119 37l8 3l-3 6Z', 'var(--c)') + line('M92 48q-8 6 0 14', 'var(--c)', 2.4) + line('M126 46v6M130 44l2 6M123 49l-1 6', '#5BB6FF', 1.6, 'class="won-drop"') + hand(100, 66), colors: [['#2FB5A0'], ['#FF7CA8'], ['#FFC53D']] },
    cake: { svg: p('M88 50h32v14h-32Z', '#FFF1D6', 'stroke="#E0C9A0" stroke-width="1"') + p('M88 50q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0v-3h-32Z', '#FF7CA8') + line('M104 47v-9', '#3F8CFB', 2.4) + p('M104 38q-3 -4 0 -8q3 4 0 8Z', '#FF9F1C', 'class="won-steam"') + p('M84 64h40v3h-40Z', '#C9D2E3') + hand(88, 68) + hand(120, 68), wide: 1 },
    pizza: { svg: p('M90 40Q106 32 122 40L106 68Z', '#FFD45C', 'stroke="#D99A00" stroke-width="1.2"') + p('M90 40Q106 32 122 40l-2 4Q106 37 92 44Z', '#D98A3D') + c(102, 48, 2.6, '#E5484D') + c(110, 50, 2.4, '#E5484D') + c(106, 58, 2.2, '#E5484D') + hand(96, 64) },
    ball: { svg: c(108, 54, 11, '#fff', 'stroke="#16203A" stroke-width="1.4"') + p('M108 49l5 3.6l-2 5.8h-6l-2 -5.8Z', '#16203A') + line('M108 49v-6M113 52.6l6 -2M111 58.4l4 5M105 58.4l-4 5M103 52.6l-6 -2', '#16203A', 1.2) + hand(98, 64) },
    mic: { svg: line('M98 62L104 42', '#2B3648', 3.6) + c(106, 34, 7.5, '#9AA5B8', 'stroke="#4B5563" stroke-width="1.4"') + line('M100 33h12M101 37h10M102 29h8', '#4B5563', .9) + line('M118 26q4 6 0 12M123 22q7 10 0 20', '#FF7CA8', 1.6, 'class="won-steam"') + hand(98, 60) },
    carrot: { svg: p('M100 62L104 34q6 -6 10 2Z', '#F28C28', 'stroke="#C96A0C" stroke-width="1"') + line('M104 44l5 1M103 52l4 1', '#C96A0C', 1.2) + line('M108 33l-4 -10M109 33l3 -11M110 34l9 -7', '#2F9E6E', 2.4) + hand(100, 62) },
    lantern: { svg: line('M98 62L110 30', '#8A5A33', 2.4) + line('M110 30v6', '#6B7280', 1.4) + p('M103 36h14v3h-14Z', '#E5484D') + p('M104 39h12q4 10 0 20h-12q-4 -10 0 -20Z', '#FFD45C', 'stroke="#E5484D" stroke-width="1.4"') + p('M103 59h14v3h-14Z', '#1E5BD3') + c(110, 49, 4, '#FFF1B8', 'class="won-steam"') + hand(98, 62) },
    briefcase: { svg: p('M90 50h28a3 3 0 0 1 3 3v15a3 3 0 0 1 -3 3h-28a3 3 0 0 1 -3 -3v-15a3 3 0 0 1 3 -3Z', '#8A5A33', 'stroke="#5C3A1E" stroke-width="1.2"') + line('M98 50v-4a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4', '#5C3A1E', 2.2) + line('M87 59h34', '#5C3A1E', 1.4) + p('M101 56h6v6h-6Z', '#FFC53D') + hand(104, 46) },
    bag: { svg: p('M92 46h22l3 24h-28Z', 'var(--c)', 'stroke="rgba(0,0,0,.16)" stroke-width="1"') + line('M97 46q0 -12 6 -12q6 0 6 12', 'var(--c2)', 2) + heart(103, 58, 3.6, '#fff') + hand(103, 36), colors: [['#FF7CA8', '#D93A6B'], ['#FFC53D', '#D99A00'], ['#2FB5A0', '#1F8C7B'], ['#F7F3EA', '#8A5A33']] },
    calc: { svg: p('M92 34h22a3 3 0 0 1 3 3v28a3 3 0 0 1 -3 3h-22a3 3 0 0 1 -3 -3v-28a3 3 0 0 1 3 -3Z', '#2B3648') + p('M93 38h20v8h-20Z', '#C8F0D2') + [0, 1, 2].map(r => [0, 1, 2].map(k => p(`M${93.5 + k * 7} ${49.5 + r * 6}h5v4h-5Z`, k === 2 ? '#FF9F1C' : '#E6ECF5')).join('')).join('') + hand(91, 66) },
    chart: { tall: 1, wide: 1, svg: line('M108 62V40', '#8A5A33', 2.6) + p('M88 4h40a2 2 0 0 1 2 2v32a2 2 0 0 1 -2 2h-40a2 2 0 0 1 -2 -2v-32a2 2 0 0 1 2 -2Z', '#fff', 'stroke="#1E5BD3" stroke-width="1.8"') + p('M93 26h6v9h-6Z', '#9FC2FF') + p('M102 20h6v15h-6Z', '#5B9BFF') + p('M111 14h6v21h-6Z', '#1E5BD3') + line('M92 20l10 -6l8 -3l10 -5', '#E5484D', 1.6) + p('M120 6l2 5l-5 -1Z', '#E5484D') + hand(108, 60) },
    pencil: { tall: 1, svg: p('M99 58L109 6l8 2L107 60Z', '#FFC53D', 'stroke="#D99A00" stroke-width="1"') + p('M109 6l5 -10l3 12Z', '#F1D58A') + p('M112.6 -1l1.4 -3l1 3.6Z', '#16203A') + p('M99 58l8 2l-1 5l-8 -2Z', '#FF7CA8') + hand(102, 56) },
    pot: { svg: p('M94 52h20l-3 16h-14Z', '#D98A3D', 'stroke="#A8632A" stroke-width="1"') + p('M92 48h24v5h-24Z', '#C0742F') + line('M104 48V34', '#2F9E6E', 2.4) + p('M104 40q-10 -2 -11 -11q10 0 11 11Z', '#5DBB63') + p('M104 36q9 -3 9 -12q-10 2 -9 12Z', '#2F9E6E') + hand(94, 64) + hand(114, 64) },
    donut: { svg: c(107, 50, 11, '#E8B26A', 'stroke="#C08A40" stroke-width="1"') + p('M97 48a10 10 0 0 1 20 0q-3 5 -6 1q-4 5 -7 0q-4 4 -7 -1Z', 'var(--c)') + c(107, 50, 3.6, '#fff', 'stroke="#C08A40" stroke-width="1"') + line('M101 44l2 1M110 42l1 2M114 47l-2 1', '#fff', 1.4) + hand(98, 62), colors: [['#FF7CA8'], ['#8A5A33'], ['#B79CF0']] },
    hammer: { svg: line('M98 62L106 34', '#C9A040', 3.6) + p('M98 26l20 6l-2.4 8l-20 -6Z', '#6B7280', 'stroke="#4B5563" stroke-width="1"') + hand(98, 62) },
    bouquet: { svg: p('M98 66L94 44h20Z', '#F7F3EA', 'stroke="#C9BFA8" stroke-width="1"') + line('M97 52l14 4', '#FF7CA8', 2) + c(96, 38, 5.4, '#FF7CA8') + c(105, 33, 5.8, '#FFD45C') + c(113, 39, 5.2, '#B79CF0') + c(104, 42, 4.6, '#fff') + c(96, 38, 1.8, '#fff') + c(105, 33, 1.8, '#F28C28') + c(113, 39, 1.8, '#fff') + hand(100, 64) },
    mail: { svg: p('M88 40h30v20h-30Z', '#fff', 'stroke="#9FB3D9" stroke-width="1.4"') + line('M88 41l15 11l15 -11', '#9FB3D9', 1.4) + heart(103, 55, 2.6, '#E5484D') + hand(90, 62) },
    box: { wide: 1, svg: p('M86 42h36v26h-36Z', '#D9A66A', 'stroke="#A8763A" stroke-width="1.2"') + p('M100 42h8v26h-8Z', '#F1D58A') + line('M86 50h36', '#A8763A', 1) + p('M111 56h8v6h-8Z', '#fff') + hand(86, 60) + hand(122, 60) },
    bulb: { tall: 1, svg: p('M97 18a11 11 0 1 1 16 9.6v5.4h-10v-5.4a11 11 0 0 1 -6 -9.6Z', '#FFE14D', 'stroke="#D99A00" stroke-width="1.2"') + p('M103 34h10v5h-10Z', '#9AA5B8') + line('M108 2v-6M92 8l-5 -4M124 8l5 -4M89 22h-6M127 22h6', '#FFC53D', 2, 'class="won-steam"') + hand(106, 44) },
    megaphone: { wide: 1, svg: p('M96 46l22 -12v30l-22 -10Z', 'var(--c)', 'stroke="rgba(0,0,0,.18)" stroke-width="1"') + p('M90 46h7v8h-7Z', '#fff', 'stroke="#C9D2E3" stroke-width="1"') + line('M124 40q5 9 0 18M129 35q8 14 0 28', '#FFC53D', 1.8, 'class="won-steam"') + hand(98, 60), colors: [['#E5484D'], ['#1E5BD3'], ['#FF9F1C']] },
    racket: { tall: 1, svg: line('M98 62L106 36', '#2B3648', 3) + e(111, 20, 10, 14, 'rgba(255,255,255,.35)', 'stroke="var(--c)" stroke-width="2.6" transform="rotate(16 111 20)"') + line('M104 14l14 12M103 22l13 10M108 8l-6 22M115 9l-6 24', 'var(--c)', .7) + c(124, 44, 3.4, '#D8F25C', 'stroke="#9DB52A" stroke-width=".8"') + hand(98, 60), colors: [['#E5484D'], ['#1E5BD3'], ['#2F9E6E']] },
    coin: { svg: c(107, 46, 12, '#FFC53D', 'stroke="#D99A00" stroke-width="1.8"') + c(107, 46, 8.6, 'none', 'stroke="#FFE28A" stroke-width="1.2"') + t(107, 51, 13, '#B97A00', '₩', 'font-family="Arial,sans-serif"') + star(122, 32, 3, '#FFE28A', 'class="won-steam"') + hand(98, 60) },
    telescope: { wide: 1, svg: p('M92 54l16 -8l3 6l-16 8Z', '#6B7280') + p('M107 44l16 -9l5 9l-16 9Z', '#2B3648') + p('M122 33l4 -2l6 11l-4 2Z', '#FFC53D') + star(134, 20, 3.4, '#FFE28A', 'class="won-steam"') + hand(98, 60) },
    broom: { tall: 1, svg: line('M100 62L112 2', '#8A5A33', 2.8) + p('M90 62h18l4 18h-26Z', '#E9C46A', 'stroke="#C9A040" stroke-width="1"') + line('M94 66l-2 12M99 66v13M104 66l2 12', '#C9A040', 1.2) + p('M90 60h18v4h-18Z', '#E5484D') + hand(104, 44) },
  };

  // 한 벌 차림: w는 뽑힐 무게, say는 갈아입고 가끔 하는 말, when은 무게를 바꾸는 조건(날씨·시각·달)
  const OUTFITS = [
    { name: 'plain', w: 14 },
    { name: 'worker', hat: 'hardhat', cloth: 'vest', w: 9, say: ['안전 제일! 오늘도 무사고예요.', '현장 나갈 준비 끝!'] },
    { name: 'office', cloth: 'suit', neck: 'tie', w: 7, say: ['오늘은 회의가 있는 날 같아요.'] },
    { name: 'badge', neck: 'lanyard', w: 7, say: ['사원증 걸고 출근했어요!'] },
    { name: 'gentle', hat: 'tophat', cloth: 'suit', neck: 'bowtie', w: 4, say: ['멋 좀 내 봤어요. 어때요?'] },
    { name: 'chef', hat: 'chef', cloth: 'apron', w: 4, say: ['점심 메뉴는 정하셨어요?'], when: x => x.hour >= 11 && x.hour < 13 ? 4 : 1 },
    { name: 'rain', hat: 'rainhat', cloth: 'raincoat', prop: 'umbrella', w: 4, say: ['비 오는 날엔 우산 꼭 챙기세요.', '우산 쓰고 산책 중이에요.'], when: x => x.rain ? 12 : 1 },
    { name: 'umbrella', prop: 'umbrella', w: 5, say: ['우산 하나 장만했어요!'], when: x => x.rain ? 8 : 1 },
    { name: 'winter', hat: 'beanie', neck: 'scarf', cloth: 'sweater', w: 5, say: ['목도리 했더니 따뜻해요.', '추운 날엔 따뜻하게 입으세요.'], when: x => x.cold ? 6 : x.hot ? 0 : 1 },
    { name: 'scarf', neck: 'scarf', w: 4, when: x => x.cold ? 4 : x.hot ? 0 : 1 },
    { name: 'santa', hat: 'santa', cloth: 'santa', prop: 'gift', w: 1, say: ['메리 크리스마스!'], when: x => x.month === 12 ? 30 : 0 },
    { name: 'party', hat: 'party', neck: 'bowtie', prop: 'balloons', w: 4, say: ['오늘은 왠지 좋은 일이 있을 것 같아요!'] },
    { name: 'grad', hat: 'grad', cloth: 'suit', prop: 'book', w: 3, say: ['오늘도 하나 배웠어요!'] },
    { name: 'summer', hat: 'straw', cloth: 'aloha', neck: 'lei', face: 'cool', w: 3, say: ['마음만은 휴가 중이에요.'], when: x => x.hot ? 6 : x.cold ? .3 : 1 },
    { name: 'sporty', hat: 'cap', cloth: 'stripe', w: 6 },
    { name: 'king', hat: 'crown', cloth: 'royal', w: 3, say: ['오늘의 주인공은 바로 당신!'] },
    { name: 'night', hat: 'nightcap', cloth: 'pajama', face: 'sleepy', w: 1, say: ['하암… 조금 졸려요.', '늦게까지 고생 많으세요.'], when: x => x.hour >= 20 || x.hour < 6 ? 14 : 1 },
    { name: 'cat', hat: 'cat', face: 'cat', w: 4, say: ['야옹~'] },
    { name: 'bunny', hat: 'bunny', w: 3, say: ['깡충깡충!'] },
    { name: 'wizard', hat: 'wizard', prop: 'wand', w: 3, say: ['수리수리 마수리, 답 나와라 얍!'] },
    { name: 'detective', hat: 'cap', prop: 'magnifier', face: 'think', w: 4, say: ['숫자 속 단서를 찾는 중이에요.'] },
    { name: 'champ', neck: 'medal', prop: 'flag', face: 'star', w: 3, say: ['오늘도 금메달감이에요!'] },
    { name: 'cheer', prop: 'pompom', face: 'glad', w: 4, say: ['힘내라 힘! 응원할게요!'] },
    { name: 'gym', hat: 'cap', prop: 'dumbbell', face: 'grit', w: 3, say: ['하나, 둘! 체력이 국력이에요.'] },
    { name: 'cafe', prop: 'coffee', w: 5, say: ['커피 한 잔 어때요?'], when: x => x.hour >= 13 && x.hour < 16 ? 3 : 1 },
    { name: 'angel', hat: 'halo', face: 'happy', w: 2 },
    { name: 'sprout', hat: 'sprout', w: 4, say: ['머리에 새싹이 났어요!'] },
    { name: 'hoodie', cloth: 'hoodie', w: 5 },
    { name: 'farmer', hat: 'straw', cloth: 'overalls', prop: 'flower', w: 3 },
    { name: 'painter', hat: 'beret', cloth: 'cardigan', prop: 'brush', w: 3, say: ['오늘은 화가 원이예요.', '숫자도 그림처럼 예쁘게 그려 드릴게요.'] },
    { name: 'runner', hat: 'headband', cloth: 'track', w: 3, say: ['한 바퀴 뛰고 왔어요!'] },
    { name: 'pirate', hat: 'pirate', cloth: 'stripe', prop: 'sword', w: 2, say: ['보물 같은 자료를 찾아 드릴게요!'] },
    { name: 'cowboy', hat: 'cowboy', neck: 'kerchief', cloth: 'plaid', w: 2, say: ['이랴! 오늘도 달려 볼까요?'] },
    { name: 'cyclist', hat: 'helmet', cloth: 'jersey', w: 3, say: ['자전거 타기 좋은 날이에요.'] },
    { name: 'viking', hat: 'viking', prop: 'sword', face: 'grit', w: 2, say: ['용감하게 가 봅시다!'] },
    { name: 'reporter', hat: 'fedora', neck: 'camera', prop: 'clipboard', w: 2, say: ['오늘의 소식을 취재 중이에요.'] },
    { name: 'fisher', hat: 'bucket', cloth: 'denim', prop: 'rod', w: 2, say: ['월척을 낚을 것 같은 예감!'] },
    { name: 'snowday', hat: 'earmuff', neck: 'scarf', cloth: 'heartknit', w: 2, say: ['귀마개 했더니 포근해요.'], when: x => x.cold ? 6 : x.hot ? 0 : 1 },
    { name: 'bee', hat: 'antenna', cloth: 'bee', w: 3, say: ['붕붕~ 꿀벌처럼 부지런히!'] },
    { name: 'mushroom', hat: 'mushroom', w: 3, say: ['버섯 모자 어때요?'] },
    { name: 'halloween', hat: 'pumpkin', prop: 'lollipop', w: 1, say: ['사탕 안 주면 장난칠 거예요!'], when: x => x.month === 10 ? 16 : .5 },
    { name: 'bear', hat: 'bear', cloth: 'sweater', w: 3, say: ['곰돌이 원이예요.'] },
    { name: 'fox', hat: 'fox', neck: 'kerchief', w: 3, say: ['여우처럼 재빠르게 찾아 드릴게요.'] },
    { name: 'sailor', hat: 'sailor', cloth: 'sailor', w: 3, say: ['출항 준비 완료!'] },
    { name: 'police', hat: 'police', cloth: 'officer', neck: 'whistle', w: 2, say: ['안전은 제가 지킬게요!'] },
    { name: 'nurse', hat: 'nurse', neck: 'stetho', w: 2, say: ['건강이 제일이에요. 물 한 잔 드세요.'] },
    { name: 'doctor', cloth: 'labcoat', neck: 'stetho', prop: 'clipboard', w: 2, say: ['숫자 건강검진 해 드릴게요.'] },
    { name: 'princess', hat: 'tiara', cloth: 'dress', neck: 'pearls', w: 2, say: ['오늘은 조금 우아하게!'] },
    { name: 'dj', hat: 'headphones', cloth: 'hoodie', face: 'sing', w: 3, say: ['신나는 노래 듣는 중이에요.'] },
    { name: 'kid', hat: 'propeller', cloth: 'tshirt', prop: 'lollipop', w: 2, say: ['바람개비 모자 썼어요!'] },
    { name: 'seonbi', hat: 'gat', cloth: 'hanbok', prop: 'fan', w: 2, say: ['에헴, 오늘도 평안하신지요.'] },
    { name: 'chick', hat: 'eggshell', face: 'wow', w: 3, say: ['삐약! 방금 깨어났어요.'] },
    { name: 'frog', hat: 'frog', face: 'glad', w: 3, say: ['개굴개굴!'], when: x => x.rain ? 3 : 1 },
    { name: 'unicorn', hat: 'unicorn', cloth: 'rainbow', w: 2, say: ['오늘은 유니콘 원이예요.'] },
    { name: 'tennis', hat: 'visor', cloth: 'tshirt', prop: 'racket', w: 2, say: ['서브 넣습니다, 받아라 얍!'] },
    { name: 'firefighter', hat: 'firefighter', cloth: 'firecoat', w: 2, say: ['급한 불은 제가 끌게요!'] },
    { name: 'hiphop', hat: 'bandana', cloth: 'hoodie', face: 'cool', w: 2, say: ['예~ 오늘 기분 최고!'] },
    { name: 'coder', hat: 'headphones', cloth: 'hoodie', prop: 'laptop', w: 3, say: ['자료를 열심히 정리하는 중이에요.'] },
    { name: 'selfie', prop: 'phone', face: 'kiss', w: 3, say: ['찰칵! 인증샷 한 장.'] },
    { name: 'photographer', hat: 'beret', prop: 'snapcam', w: 2, say: ['웃으세요, 하나 둘 셋!'] },
    { name: 'rocker', cloth: 'tshirt', prop: 'guitar', face: 'sing', w: 2, say: ['한 곡 들려 드릴까요?'] },
    { name: 'mechanic', hat: 'cap', cloth: 'overalls', prop: 'wrench', w: 3, say: ['설비 점검 다녀왔어요.'] },
    { name: 'inspector', hat: 'hardhat', cloth: 'vest', prop: 'clipboard', w: 3, say: ['점검표 확인 완료!'] },
    { name: 'winner', neck: 'medal', prop: 'trophy', face: 'star', w: 2, say: ['우승은 우리 팀 거예요!'] },
    { name: 'knight', cloth: 'royal', prop: 'sword', w: 2, say: ['제가 지켜 드릴게요!'] },
    { name: 'gardener', hat: 'straw', cloth: 'apron', prop: 'watercan', w: 2, say: ['물 주는 시간이에요.'] },
    { name: 'birthday', hat: 'party', prop: 'cake', w: 2, say: ['오늘 생일인 분, 축하해요!'] },
    { name: 'pizza', hat: 'chef', prop: 'pizza', w: 2, say: ['피자 한 조각 어때요?'], when: x => x.hour >= 11 && x.hour < 13 ? 3 : 1 },
    { name: 'soccer', hat: 'headband', cloth: 'jersey', prop: 'ball', w: 3, say: ['슛~ 골인!'] },
    { name: 'singer', neck: 'bowtie', prop: 'mic', face: 'sing', w: 2, say: ['아아, 마이크 테스트!'] },
    { name: 'carrot', hat: 'bunny', prop: 'carrot', w: 2, say: ['당근 먹고 힘낼게요.'] },
    { name: 'lantern', cloth: 'hanbok', prop: 'lantern', w: 2, say: ['청사초롱 들고 마중 나왔어요.'], when: x => x.hour >= 18 || x.hour < 6 ? 2 : 1 },
    { name: 'commuter', cloth: 'suit', neck: 'tie', prop: 'briefcase', w: 3, say: ['출근 완료! 오늘도 잘 부탁드려요.'], when: x => x.hour >= 7 && x.hour < 10 ? 3 : 1 },
    { name: 'shopper', neck: 'pearls', prop: 'bag', w: 2, say: ['필요한 것만 샀어요, 정말이에요.'] },
    { name: 'accountant', neck: 'lanyard', cloth: 'cardigan', prop: 'calc', w: 3, say: ['계산은 저한테 맡기세요.'] },
    { name: 'analyst', cloth: 'suit', prop: 'chart', w: 3, say: ['그래프가 쭉쭉 올라가길!'] },
    { name: 'writer', hat: 'beret', prop: 'pencil', face: 'think', w: 2, say: ['보고서 초안 쓰는 중이에요.'] },
    { name: 'plant', cloth: 'apron', prop: 'pot', w: 2, say: ['화분이 쑥쑥 자라요.'] },
    { name: 'sweet', prop: 'donut', face: 'tongue', w: 3, say: ['도넛 하나 드실래요?'], when: x => x.hour >= 14 && x.hour < 17 ? 2 : 1 },
    { name: 'carpenter', hat: 'hardhat', cloth: 'plaid', prop: 'hammer', w: 2, say: ['뚝딱뚝딱 고치는 중!'] },
    { name: 'romantic', neck: 'bowtie', prop: 'bouquet', face: 'love', w: 2, say: ['꽃처럼 좋은 하루 되세요.'] },
    { name: 'postman', hat: 'cap', cloth: 'denim', prop: 'mail', w: 2, say: ['편지 왔어요!'] },
    { name: 'delivery', hat: 'cap', cloth: 'vest', prop: 'box', w: 3, say: ['택배 왔습니다~'] },
    { name: 'idea', prop: 'bulb', face: 'wow', w: 3, say: ['좋은 생각이 떠올랐어요!'] },
    { name: 'announcer', neck: 'lanyard', prop: 'megaphone', w: 2, say: ['알립니다! 오늘도 화이팅!'] },
    { name: 'rich', hat: 'tophat', prop: 'coin', w: 2, say: ['매출 대박 나세요!'] },
    { name: 'stargazer', hat: 'beanie', prop: 'telescope', w: 1, say: ['별 보러 나왔어요.'], when: x => x.hour >= 19 || x.hour < 5 ? 4 : 1 },
    { name: 'cleaner', hat: 'bandana', cloth: 'apron', prop: 'broom', w: 2, say: ['깨끗하게 정리 중이에요.'] },
    { name: 'witch', hat: 'wizard', prop: 'broom', w: 2, say: ['빗자루 타고 왔어요!'], when: x => x.month === 10 ? 4 : 1 },
    { name: 'astronaut', hat: 'antenna', cloth: 'space', w: 2, say: ['우주에서도 응원할게요!'] },
    { name: 'ninja', hat: 'headband', cloth: 'ninja', w: 2, say: ['슉슉! 빠르게 찾아 드릴게요.'] },
    { name: 'taekwondo', hat: 'headband', cloth: 'dobok', face: 'grit', w: 2, say: ['태권! 기합 넣고 갑니다.'] },
    { name: 'hero', cloth: 'hero', face: 'cool', w: 2, say: ['도움이 필요하면 불러 주세요!'] },
    { name: 'camper', hat: 'cap', cloth: 'camo', w: 2, say: ['캠핑 가고 싶은 날이에요.'] },
    { name: 'tuxedo', hat: 'fedora', cloth: 'tuxedo', neck: 'bowtie', w: 2, say: ['오늘은 격식 있게.'] },
    { name: 'polka', hat: 'ribbon', cloth: 'polka', w: 3 },
    { name: 'denim', hat: 'bucket', cloth: 'denim', w: 3 },
    { name: 'rainbow', cloth: 'rainbow', prop: 'pinwheel', w: 2, say: ['알록달록한 하루 보내세요.'] },
    { name: 'kitty', hat: 'cat', neck: 'bell', face: 'cat', w: 3, say: ['딸랑딸랑, 야옹!'] },
    { name: 'blossom', hat: 'flower', neck: 'corsage', cloth: 'dress', w: 2, say: ['꽃단장하고 왔어요.'], when: x => x.month >= 3 && x.month <= 5 ? 3 : 1 },
  ];
  window.WonCloset = { FACES, MARKS, HATS, NECKS, CLOTHES, CLOTH_COLORS, PROPS, OUTFITS };
})();

// 원이 입체 모델(WebGL): 첫 화면의 큰 원이를 그림 여러 겹이 아니라 실제 3D 모형으로 그린다.
// 머리(구)·눈·볼·입·헤드셋(밴드·귀마개·마이크)을 도형으로 만들고 빛을 계산해, 고개를 돌리면 옆모습이 보인다.
// 외부 라이브러리 없이 WebGL만 쓴다. WebGL을 못 쓰는 브라우저에서는 붙지 않고 기존 CSS 원이가 그대로 보인다.
// 몸통·팔·발도 도형으로 그린다: 머리 아래에 작은 몸이 붙고, 팔은 동작에 따라 흔들기·만세·손 흔들기를 하고 발은 걸을 때 번갈아 든다.
// 캔버스는 머리 칸보다 아래로 길다(won.css .won-canvas). 가로 기준 크기는 그대로 두고 세로만 늘려 머리 위치·크기는 전과 같다.
// 모자·옷(옷장)은 기존 SVG가 그대로 위에 얹힌다. 걷기·뛰기 같은 이동은 기존 CSS가 캔버스째 움직인다.
(() => {
  const VS = 'attribute vec3 aP,aN;uniform mat4 uPV,uM;uniform mat3 uN;varying vec3 vN,vW;'
    + 'void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=uN*aN;gl_Position=uPV*w;}';
  // uK = (정반사 세기, 광택, 가장자리 빛 세기, 투명도)
  const FS = 'precision mediump float;varying vec3 vN,vW;uniform vec3 uC,uRim,uEye;uniform vec4 uK;'
    + 'void main(){vec3 n=normalize(vN),v=normalize(uEye-vW),l=normalize(vec3(-.5,.72,.62)),l2=normalize(vec3(.75,-.3,.5));'
    + 'float ndl=dot(n,l),w=max(ndl,0.)*.5+.5*(ndl*.5+.5),fill=max(dot(n,l2),0.)*.14;'
    + 'float s=pow(max(dot(n,normalize(l+v)),0.),uK.y)*uK.x,f=pow(1.-max(dot(n,v),0.),2.6)*uK.z;'
    + 'vec3 amb=mix(vec3(.66,.76,.98),vec3(1.),n.y*.5+.5)*.42;'
    + 'vec3 c=uC*(amb+w*.74+fill)+vec3(s)+uRim*f;gl_FragColor=vec4(min(c,vec3(1.))*uK.w,uK.w);}';

  // ── 도형 ──
  const sphere = (lon, lat) => {
    const p = [], idx = [];
    for (let j = 0; j <= lat; j++) { const a = Math.PI * j / lat; for (let i = 0; i <= lon; i++) { const b = 2 * Math.PI * i / lon; p.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); } }
    for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) { const k = j * (lon + 1) + i; idx.push(k, k + 1, k + lon + 1, k + 1, k + lon + 2, k + lon + 1); }
    return { p, n: p.slice(), idx };
  };
  const norm = v => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // 점들을 따라가는 둥근 관. ref는 관의 진행 방향과 나란해지지 않는 기준 축(나란해지면 관이 꼬인다)
  const tube = (pts, r, ref, seg = 10) => {
    const p = [], n = [], idx = [];
    pts.forEach((c, i) => {
      const a0 = pts[Math.max(0, i - 1)], a1 = pts[Math.min(pts.length - 1, i + 1)], t = norm([a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]]);
      const a = norm(cross(t, ref)), b = cross(t, a);
      for (let k = 0; k <= seg; k++) { const th = 2 * Math.PI * k / seg, x = Math.cos(th), y = Math.sin(th), d = [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]; p.push(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r); n.push(d[0], d[1], d[2]); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) { const q = i * (seg + 1) + k; idx.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
    return { p, n, idx };
  };
  const onHead = (x, y) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];   // 머리(반지름 1) 앞면 위의 점
  const BAND = []; for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28; BAND.push([1.075 * Math.cos(a), 1.075 * Math.sin(a) - .02, -.03]); }
  const SMILE = []; for (let i = 0; i <= 14; i++) { const u = -1 + i / 7, q = onHead(.25 * u, -.27 - .115 * (1 - u * u)); SMILE.push([q[0], q[1], q[2] + .012]); }
  const BOOM = []; for (let i = 0; i <= 14; i++) { const t = i / 14, m = 1 - t, A = [.99, -.22, .14], B = [.98, -.82, .78], C = [.4, -.6, .9]; BOOM.push([m * m * A[0] + 2 * m * t * B[0] + t * t * C[0], m * m * A[1] + 2 * m * t * B[1] + t * t * C[1], m * m * A[2] + 2 * m * t * B[2] + t * t * C[2]]); }

  // ── 행렬 (열 우선 4x4) ──
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const trans = (x, y, z) => { const m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const scl = (x, y, z) => { const m = ident(); m[0] = x; m[5] = y; m[10] = z; return m; };
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a), m = ident(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a), m = ident(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const rotZ = a => { const c = Math.cos(a), s = Math.sin(a), m = ident(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
  const persp = (fov, near, far) => { const f = 1 / Math.tan(fov / 2), m = new Array(16).fill(0); m[0] = f; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far); return m; };
  const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const tone = h => { h = String(h || ''); if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return /^#[0-9a-f]{6}$/i.test(h) ? hex(h) : null; };   // 옷 색(없거나 모르는 표기면 null)

  const DIST = 10.2, FOV = 28 * Math.PI / 180;
  const MOVE = ['hop', 'run', 'crawl', 'high', 'waddle', 'slide', 'shuffle', 'skip', 'tiptoe', 'bounce'];   // 발을 번갈아 드는 이동 동작
  const WHITE = hex('#F7FAFF'), BLUE = hex('#2A66D9'), NAVY = hex('#14306E'), DARK = hex('#17366F'), PINK = hex('#FF7896'), RIM = hex('#8FB5FF');

  let broken = false;   // WebGL을 못 쓰는 브라우저: 다시 시도하지 않는다
  // 그림으로 남겨 둔 원이를 원래(CSS) 상태로
  const unstill = w => {
    w._still = false; w.classList.remove('won-still', 'won-gl');
    for (const c of w.querySelectorAll('canvas.won-canvas')) c.remove();
    for (const q of ['.won-prop', '.won-hat > g', '.won-neck']) { const e = w.querySelector(q); if (e) e.removeAttribute('transform'); }
    const nk = w.querySelector('.won-neck'); if (nk) nk.parentNode.removeAttribute('clip-path');
  };
  const attach = w => {
    if (w._gl) return true;
    if (broken) return false;
    if (w._still) unstill(w);
    const head = w.querySelector('.won-head'), fx = head && head.querySelector('.won-fx');
    if (!head) return false;
    const cv = document.createElement('canvas'); cv.className = 'won-canvas';
    const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) { broken = true; return false; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    const U = {}; for (const k of ['uPV', 'uM', 'uN', 'uC', 'uRim', 'uEye', 'uK']) U[k] = gl.getUniformLocation(pr, k);
    const aP = gl.getAttribLocation(pr, 'aP'), aN = gl.getAttribLocation(pr, 'aN');
    const mesh = g => { const o = { n: g.idx.length };
      o.p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.p); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.p), gl.STATIC_DRAW);
      o.nn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.nn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.n), gl.STATIC_DRAW);
      o.i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.idx), gl.STATIC_DRAW); return o; };
    const M = { ball: mesh(sphere(40, 28)), band: mesh(tube(BAND, .078, [0, 0, 1])), smile: mesh(tube(SMILE, .036, [0, 1, 0], 8)), boom: mesh(tube(BOOM, .03, [0, 1, 0], 8)) };
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aN);
    gl.uniform3f(U.uEye, 0, 0, DIST); gl.uniform3fv(U.uRim, RIM);
    let asp = 0, PV = ident();   // 캔버스 가로/세로. 바뀌면 투영을 다시 잡는다
    head.insertBefore(cv, fx || null);
    w.classList.add('won-gl'); w._gl = true;

    let headM = ident(), bodyM = ident();
    // 몸 쪽 물체 그리기: 기준 행렬 B(몸) 아래에서 위치·회전 L, 크기 sc
    const part = (m, color, k, B, L, sc) => {
      const R = mul(B, L), model = mul(R, scl(sc[0], sc[1], sc[2]));
      gl.uniformMatrix4fv(U.uM, false, model);
      gl.uniformMatrix3fv(U.uN, false, [R[0] / sc[0], R[1] / sc[0], R[2] / sc[0], R[4] / sc[1], R[5] / sc[1], R[6] / sc[1], R[8] / sc[2], R[9] / sc[2], R[10] / sc[2]]);
      gl.uniform3fv(U.uC, color); gl.uniform4fv(U.uK, k);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nn); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    };
    // 3D 위치(행렬의 이동 성분)를 옷장 그림 좌표로: 머리 칸이 0~100, 캔버스는 그 칸의 -35%부터 가로 170%·세로 240%, 머리는 (50%, 54%)를 중심으로 1.2배
    const toView = m => { const x = m[12], y = m[13], z = m[14], cw = PV[3] * x + PV[7] * y + PV[11] * z + PV[15];
      const nx = (PV[0] * x + PV[4] * y + PV[8] * z + PV[12]) / cw, ny = (PV[1] * x + PV[5] * y + PV[9] * z + PV[13]) / cw;
      return [50 + (-35 + 170 * (nx + 1) / 2 - 50) * 1.2, 54 + (-35 + 240 * (1 - ny) / 2 - 54) * 1.2]; };
    const arm = [.4, 0, .4, 0];   // 팔 각도(오른팔 벌림, 오른팔 앞뒤, 왼팔 벌림, 왼팔 앞뒤): 목표로 부드럽게 따라간다
    // 물체 하나 그리기: 머리 기준 위치 pos, 제자리 회전(ry, rx), 크기 s. 법선은 회전만 적용하고 크기로 나눈다
    const draw = (m, color, k, pos, s, ry, rx) => {
      let L = pos ? trans(pos[0], pos[1], pos[2]) : ident(), R = headM;
      if (ry) { L = mul(L, rotY(ry)); R = mul(R, rotY(ry)); }
      if (rx) { L = mul(L, rotX(rx)); R = mul(R, rotX(rx)); }
      const sc = s || [1, 1, 1], model = mul(mul(headM, L), scl(sc[0], sc[1], sc[2]));
      gl.uniformMatrix4fv(U.uM, false, model);
      gl.uniformMatrix3fv(U.uN, false, [R[0] / sc[0], R[1] / sc[0], R[2] / sc[0], R[4] / sc[1], R[5] / sc[1], R[6] / sc[1], R[8] / sc[2], R[9] / sc[2], R[10] / sc[2]]);
      gl.uniform3fv(U.uC, color); gl.uniform4fv(U.uK, k);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nn); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let yaw = 0, pitch = 0, spinAt = -9, wasSpin = false, gone = 0, dead = false, t0 = performance.now();
    // 끄기: 캔버스를 떼고 CSS 원이로 되돌린다 (답변이 지나간 원이, 그래픽 장치를 잃었을 때)
    // keep: 방금 그린 모습을 그림 한 장으로 남기고 끈다(지나간 답변의 원이: 몸·소품·모자 위치는 그대로 두고 그래픽 장치만 돌려준다)
    const stop = keep => {
      if (dead) return;
      const cb = w._onStill; w._onStill = null; w._freeze = false;
      if (keep === true) {
        let ok = false;
        try { const st = document.createElement('canvas'); st.className = 'won-canvas'; st.width = cv.width; st.height = cv.height; st.getContext('2d').drawImage(cv, 0, 0); cv.replaceWith(st); ok = true; } catch (e) {}
        if (ok) {
          dead = true; w._gl = false; w._glStop = null; w._still = true; w.classList.add('won-still');
          const ext = gl.getExtension('WEBGL_lose_context'); if (ext && !gl.isContextLost()) ext.loseContext();
          if (cb) cb();
          return;
        }
      }
      dead = true; w._gl = false; w._glStop = null; w.classList.remove('won-gl'); cv.remove();
      if (fx) { fx.style.translate = ''; fx.style.visibility = ''; }
      const hp = w.querySelector('.won-prop'); if (hp) hp.removeAttribute('transform');
      const ht = w.querySelector('.won-hat > g'); if (ht) ht.removeAttribute('transform');
      const nk = w.querySelector('.won-neck'); if (nk) { nk.removeAttribute('transform'); nk.parentNode.removeAttribute('clip-path'); }
      const ext = gl.getExtension('WEBGL_lose_context'); if (ext && !gl.isContextLost()) ext.loseContext();
      if (cb) cb();
    };
    w._glStop = stop;
    cv.addEventListener('webglcontextlost', () => stop());
    const frame = now => {
      if (dead) return;
      if (!w.isConnected) { if (!gone) gone = now; if (now - gone > 4000) return stop(); requestAnimationFrame(frame); return; }   // 잠깐 떼었다 붙이는 경우는 기다린다
      gone = 0;
      if (!cv.isConnected) { stop(); attach(w); return; }   // 옷을 갈아입히며 머리 안이 다시 그려졌다
      requestAnimationFrame(frame);
      if (document.hidden || !cv.clientWidth) return;
      const dpr = Math.min(2, devicePixelRatio || 1), px = Math.round(cv.clientWidth * dpr), py = Math.round(cv.clientHeight * dpr);
      if (cv.width !== px || cv.height !== py) { cv.width = px; cv.height = py; }
      gl.viewport(0, 0, cv.width, cv.height);
      const a = px / py;
      if (a !== asp) {   // 세로로 긴 캔버스: 가로 배율은 그대로, 머리가 위쪽 정사각형 한가운데 오도록 화면을 올린다
        asp = a; const pm = persp(FOV, 1, 40); pm[5] *= a; pm[9] = -(1 - a);
        PV = mul(pm, trans(0, 0, -DIST)); gl.uniformMatrix4fv(U.uPV, false, PV);
      }
      const t = (now - t0) / 1000, gait = w.dataset.gait || '', cl = w.classList, mc = w.parentElement && w.parentElement.classList, custom = !!(fx && fx.firstChild);
      // 고개: 마우스를 따라가거나(won3d.js gaze가 --lx/--ly를 준다), 쉬는 동안 천천히 둘러본다
      let ty = 0, tp = 0;
      if (cl.contains('won-track')) { ty = (parseFloat(w.style.getPropertyValue('--lx')) || 0) * .5; tp = (parseFloat(w.style.getPropertyValue('--ly')) || 0) * .28; }
      else if (!calm) { ty = Math.sin(t * .55) * .4 + Math.sin(t * .23) * .12; tp = Math.sin(t * .4) * .1; }
      if (custom) { ty *= .4; tp *= .4; }   // 특별한 표정은 평면 그림이라 고개를 덜 돌린다
      yaw += (ty - yaw) * .12; pitch += (tp - pitch) * .12;
      // 동작에 딸린 고갯짓: 끄덕임·도리도리·두리번·갸웃·생각 중
      let ay = 0, ap = 0, roll = 0;
      if (!calm) {
        if (gait === 'dance') { ay = Math.sin(t * 7.8) * .22; roll = Math.sin(t * 7.8) * .1; }
        else if (gait === 'yes') ap = Math.sin(t * 10.5) * .26;
        else if (gait === 'no') ay = Math.sin(t * 12.6) * .42;
        else if (gait === 'search') { ay = Math.sin(t * 2.6) * .6; ap = -.08; }
        else if (gait === 'wink') roll = -.12;
        else if (gait === 'sleep') { ap = .3; roll = -.1; }
        if (mc && mc.contains('won-wait')) { ay = Math.sin(t * 2.4) * .45; ap = -.16; }
      }
      const spinning = cl.contains('won-poke') || !!(mc && mc.contains('won-arrive'));   // 누르거나 답이 도착하면 실제로 한 바퀴 돈다
      if (spinning && !wasSpin) spinAt = t; wasSpin = spinning;
      const sp = (t - spinAt) / 1.1, spin = sp >= 0 && sp < 1 && !calm ? (1 - Math.pow(1 - sp, 3)) * 2 * Math.PI : 0;
      const Y = yaw + ay + spin, P = pitch + ap;
      headM = mul(mul(mul(trans(0, -.09, 0), rotY(Y)), rotX(P)), rotZ(roll - yaw * .16));
      if (fx) { fx.style.translate = custom ? `${(.33 * Math.sin(Y) * Math.cos(P)).toFixed(3)}em ${(.33 * Math.sin(P)).toFixed(3)}em` : ''; fx.style.visibility = custom && Math.cos(Y) < .15 ? 'hidden' : ''; }
      // 몸: 머리보다 덜 돌고, 한 바퀴 돌 때는 같이 돈다. 숨 쉬듯 살짝 오르내린다
      const moving = MOVE.includes(gait), bob = calm ? 0 : Math.sin(t * 2.1) * .012;
      bodyM = mul(mul(trans(0, -.09 + bob, 0), rotY(yaw * .45 + ay * .35 + spin)), rotZ(roll * .5));
      // 팔 목표 각도: 벌림(0 = 아래로 늘어뜨림, 클수록 옆·위로), 앞뒤 흔들기
      let rA = .4 + Math.sin(t * 1.7) * .05, rS = 0, lA = .4 + Math.sin(t * 1.7 + 1) * .05, lS = 0;
      if (!calm) {
        if (gait === 'dance') { rA = 1.9 + Math.sin(t * 7.8) * .55; lA = 1.9 - Math.sin(t * 7.8) * .55; }
        else if (gait === 'laugh' || gait === 'grow') { rA = 2.45 + Math.sin(t * 11) * .12; lA = 2.45 - Math.sin(t * 11) * .12; }   // 만세
        else if (gait === 'wink') { rA = 2.4 + Math.sin(t * 9) * .32; }                                                        // 손 흔들기
        else if (gait === 'yes') { rA = .75; lA = .75; }
        else if (gait === 'no') { rA = 1.15 + Math.sin(t * 12.6) * .15; lA = 1.15 - Math.sin(t * 12.6) * .15; }
        else if (gait === 'search') { rA = 1.5; rS = -1.1; }                                                                   // 이마에 손
        else if (gait === 'sleep') { rA = .14; lA = .14; }
        else if (gait === 'stretch') { rA = 2.8; lA = 2.8; }
        else if (moving) { rS = Math.sin(t * 9) * .75; lS = -rS; rA = .3; lA = .3; }                                           // 걸을 때 앞뒤로
        if (mc && mc.contains('won-wait')) { rA = 1.25; rS = -1.35; lA = .3; lS = 0; }                                         // 생각 중: 턱에 손
        if (spin) { rA = 1.45; lA = 1.45; rS = lS = 0; }
      }
      // 손에 든 것이 있으면 오른팔은 그것을 드는 자세로 둔다(우산·풍선은 높이, 막대·컵은 옆에, 가방은 아래로)
      const hold = a < .95 ? w.querySelector('.won-prop[data-hx]') : null;
      if (hold) { const ps = hold.dataset.pose, wob = calm ? 0 : Math.sin(t * 1.7) * .03; if (ps === 'up') { rA = 2.5 + wob; rS = 0; } else if (ps === 'hang') { rA = 1.3 + wob; rS = moving && !calm ? Math.sin(t * 9) * .12 : 0; } else { rA = 1.5 + wob; rS = -.25; } }
      const tg = [rA, rS, lA, lS]; for (let i = 0; i < 4; i++) arm[i] += (tg[i] - arm[i]) * .16;
      // 모자: 옷장 그림은 지름 100짜리 공(중심 50,50)에 맞춰 그려져 있다. 입체 머리(중심 50,52.8 · 반지름 40.1)와 헤드셋 밴드를 덮을 만큼만 줄여 씌우고,
      // 고개를 돌리거나 기울이면 정수리 위치와 기울기를 따라간다
      const hat = a < .95 ? w.querySelector('.won-hat > g') : null;
      if (hat) {
        const p0 = toView(mul(trans(0, -.09, 0), trans(0, .85, .3))), p1 = toView(mul(headM, trans(0, .85, .3)));
        const deg = -(roll - yaw * .16) * 180 / Math.PI, back = Math.cos(Y) < -.2;
        hat.setAttribute('transform', `translate(${(p1[0] - p0[0]).toFixed(2)} ${(p1[1] - p0[1]).toFixed(2)}) rotate(${deg.toFixed(2)} 50 52.8) translate(50 50.5) scale(${back ? -.92 : .92} .92) translate(-50 -50)`);
      }
      // 표정
      const happy = gait === 'laugh' || gait === 'grow', blinkT = (t % 4.2) / 4.2, blink = !calm && blinkT > .93 ? Math.abs(blinkT - .965) / .035 : 1;
      const big = cl.contains('face-big') ? 1.28 : 1, eyeL = happy ? .26 : blink, eyeR = happy || gait === 'wink' ? .26 : blink;
      const open = gait === 'laugh' ? .55 + .45 * Math.abs(Math.sin(t * 12)) : gait === 'grow' ? .8 : 0;
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND); gl.depthMask(true);
      draw(M.ball, WHITE, [.5, 46, .5, 1]);                                                     // 머리
      draw(M.ball, BLUE, [.55, 36, .45, 1], [-1.02, -.03, 0], [.17, .31, .28]);                 // 귀마개
      draw(M.ball, BLUE, [.55, 36, .45, 1], [1.02, -.03, 0], [.17, .31, .28]);
      draw(M.band, BLUE, [.55, 40, .4, 1]);                                                     // 밴드
      draw(M.boom, BLUE, [.4, 30, .3, 1]);                                                      // 마이크 대
      draw(M.ball, BLUE, [.7, 50, .4, 1], BOOM[BOOM.length - 1], [.08, .08, .08]);
      // 몸통·가슴 표지·팔·손·발 (캔버스가 아래로 긴 경우: 첫 화면의 큰 원이와 지금 답변의 원이)
      if (a < .95) {
      const shirt = tone(w.dataset.cloth), top = shirt || WHITE, neck = w.querySelector('.won-neck');
      part(M.ball, top, [.4, 40, .5, 1], bodyM, trans(0, -1.5, 0), [.8, .66, .7]);                    // 통통한 배 (옷을 입으면 옷 색)
      if (!shirt && !neck) part(M.ball, BLUE, [.6, 40, .4, 1], bodyM, trans(0, -1.38, .655), [.16, .16, .06]);   // 맨몸일 때만 가슴 표지
      if (neck) {   // 목에 건 것(사원증·넥타이·목도리): 머리 턱이 아니라 몸통 가슴에 건다. 몸이 도는 만큼 같이 움직인다
        const small = ['tie', 'bowtie', 'medal', 'corsage'].includes(neck.dataset.name);   // 작은 것은 제 크기로, 목을 두르는 것은 몸 폭에 맞춰 줄인다
        if (small && shirt) part(M.ball, WHITE, [.3, 30, .3, 1], bodyM, trans(0, -1.26, .52), [.3, .4, .16]);   // 넥타이·나비넥타이 뒤의 흰 셔츠 앞섶
        const q = toView(mul(bodyM, trans(0, -1.2, .6))), k = small ? 1 : .7;
        neck.setAttribute('transform', `translate(${(q[0] - k * 50).toFixed(2)} ${(q[1] - k * 88).toFixed(2)}) scale(${k})`);
        if (!neck.parentNode.hasAttribute('clip-path')) neck.parentNode.setAttribute('clip-path', 'url(#won-neck-clip)');
      }
      for (const sx of [1, -1]) {
        const A = sx > 0 ? arm[0] : arm[2], S = sx > 0 ? arm[1] : arm[3];
        const sh = mul(mul(trans(sx * .7, -1.2, 0), rotX(S)), rotZ(sx * A));
        part(M.ball, top, [.4, 40, .5, 1], bodyM, mul(sh, trans(0, -.24, 0)), [.18, .3, .18]);      // 팔
        const hm = mul(bodyM, mul(sh, trans(0, -.54, 0)));
        part(M.ball, BLUE, [.55, 36, .45, 1], bodyM, mul(sh, trans(0, -.54, 0)), [.2, .2, .2]);    // 손
        if (sx > 0 && hold) {   // 든 것의 손잡는 자리를 화면에 보이는 손 위치에 맞춘다
          const q = toView(hm), k = .78, Y = q[1] - (hold.dataset.pose === 'up' ? 13 : 0);   // 우산·풍선은 자루를 조금 아래에서 쥔다(얼굴을 가리지 않게)
          hold.setAttribute('transform', `translate(${(q[0] - k * hold.dataset.hx).toFixed(2)} ${(Y - k * hold.dataset.hy).toFixed(2)}) scale(${k})`);
        }
        const step = moving && !calm ? Math.sin(t * 9 + (sx > 0 ? 0 : Math.PI)) : 0;
        part(M.ball, BLUE, [.55, 36, .45, 1], bodyM, trans(sx * .34, -2.1 + Math.max(0, step) * .13, .12 + step * .1), [.27, .16, .36]);   // 발
      }
      }
      if (!cl.contains('no-eye')) for (const [sx, e] of [[-1, eyeL], [1, eyeR]]) {
        const q = onHead(sx * .3, .11 + (happy ? .03 : 0)), ry = Math.atan2(q[0], q[2]), rx = -Math.asin(q[1]);
        draw(M.ball, NAVY, [1, 90, .25, 1], [q[0] * .965, q[1] * .965, q[2] * .965], [.118 * big, .158 * big * e, .06], ry, rx);   // 눈
        if (e > .5) draw(M.ball, WHITE, [0, 1, 0, 1], [q[0] + .028 * big, q[1] + .062 * big, q[2] + .03], [.036 * big, .036 * big, .02], ry, rx);   // 눈의 빛
      }
      if (!cl.contains('no-mouth')) {
        if (open > .05) { const q = onHead(0, -.36); draw(M.ball, DARK, [.2, 20, 0, 1], [q[0], q[1], q[2] * .985], [.19, .15 * open, .05], 0, -Math.asin(q[1])); }
        else { draw(M.smile, DARK, [.25, 24, 0, 1]); for (const q of [SMILE[0], SMILE[SMILE.length - 1]]) draw(M.ball, DARK, [.25, 24, 0, 1], q, [.036, .036, .036]); }
      }
      gl.enable(gl.BLEND); gl.depthMask(false);                                                 // 볼: 반투명이라 마지막에
      const blush = happy || gait === 'dance' || gait === 'wink' || cl.contains('cheek-1') ? .72 : .46;
      for (const sx of [-1, 1]) { const q = onHead(sx * .56, -.2); draw(M.ball, PINK, [0, 1, 0, blush], [q[0] * 1.004, q[1] * 1.004, q[2] * 1.004], [.15, .085, .012], Math.atan2(q[0], q[2]), -Math.asin(q[1])); }
      gl.depthMask(true);
      if (w._freeze) stop(true);   // 같은 그리기 안에서 옮겨야 그림이 남아 있다
    };
    requestAnimationFrame(frame);
    return true;
  };
  // 지나간 답변의 원이: 3D로 한 번 그려 그림으로 남긴다. 그래픽 장치 수에 한도가 있어 한 번에 하나씩 차례로 한다
  const queue = []; let busy = false;
  const pump = () => {
    while (!busy && queue.length) {
      const w = queue.shift(); w._q = false;
      if (!w.isConnected || w._still || w._gl) continue;
      if (!attach(w)) continue;
      busy = true; w._freeze = true; w._onStill = () => { busy = false; pump(); };
    }
  };
  const still = w => {
    if (w._still) { if (w.querySelector('canvas.won-canvas')) return; unstill(w); }   // 안이 다시 그려져 그림이 사라졌으면 다시 만든다
    if (w._gl) { w._freeze = true; return; }
    if (!w._q) { w._q = true; queue.push(w); }
    pump();
  };
  window.WonGL = { attach, still, detach: w => { if (w._glStop) w._glStop(); else if (w._still) unstill(w); } };
})();

// 원이 입체 캐릭터: 답변 머리 아이콘과 첫 화면 그림을 여러 겹으로 만든 구(球)로 바꾼다.
(() => {
  // 인사말은 그릴 때마다 window.WON_LINES 에서 읽는다(화면 언어가 바뀌어도 맞게).
  const LINES0 = ['안녕하세요. 원이라고 해요~', '변압기 상태·알람, 편하게 물어보세요!', '수소·메탄·온도·유면 자료를 찾아 바로 알려 드릴게요.', '헤헤, 간지러워요~'];
  const L = k => (window.WON_LINES || LINES0)[k] || LINES0[k];
  let n = 0;
  // 구글 캘린더 일정 (5분 동안 다시 쓰고, 2주 치를 읽는다)
  const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const WEEK = '일월화수목금토';
  const day = iso => { const d = new Date(iso + 'T00:00:00'); return `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEK[d.getDay()]})`; };
  let cache = null, cacheAt = 0;
  const schedule = async fresh => {
    if (!fresh && cache && Date.now() - cacheAt < 5 * 60e3) return cache;
    try { const r = await Promise.resolve({ ok: false })   /* MECL: 캘린더 일정 없음 */; if (!r.ok) return null; cache = await r.json(); cacheAt = Date.now(); } catch (e) { return null; }
    return cache;
  };
  // 다가오는 일정 알림: 시작 30분 전·10분 전에 원이가 화면 오른쪽 아래에서 알려 준다 (대화 중에도)
  const STEPS = [30, 10];
  const told = new Set((() => { try { return JSON.parse(sessionStorage.getItem('won-told') || '[]'); } catch (e) { return []; } })());
  const remember = k => { told.add(k); try { sessionStorage.setItem('won-told', JSON.stringify([...told].slice(-200))); } catch (e) {} };
  const toast = text => {
    let t = document.getElementById('won-remind');
    if (!t) {
      t = document.createElement('div'); t.id = 'won-remind'; t.setAttribute('role', 'status');
      t.innerHTML = '<span class="won-remind-icon" aria-hidden="true"></span><span class="won-remind-text"></span><button type="button" class="won-remind-close" aria-label="닫기">×</button>';
      t.querySelector('button').onclick = () => { t.hidden = true; };
      document.body.append(t);
    }
    // 질문 칸 바로 위 오른쪽에 띄운다. 보이는 동안 질문 칸 위치(첫 화면 가운데 ↔ 대화 중 아래)를 따라간다
    const place = () => {
      const c = document.querySelector('#chat-page:not([hidden]) .composer, .composer'), r = c && c.getBoundingClientRect();
      if (!r || !r.height) { t.style.top = ''; t.style.left = ''; return; }
      const w = t.offsetWidth, h = t.offsetHeight;
      t.style.top = Math.max(8, Math.round(r.top - h - 10)) + 'px';
      t.style.left = Math.round(innerWidth < 761 ? Math.max(12, r.left) : Math.max(r.left, r.right - w)) + 'px';
      if (innerWidth < 761) t.style.width = Math.round(Math.min(innerWidth - 24, r.width)) + 'px'; else t.style.width = '';
    };
    clearInterval(t._follow); t._follow = setInterval(() => { if (t.hidden) clearInterval(t._follow); else place(); }, 300);
    t.querySelector('.won-remind-text').textContent = text; t.hidden = false;
    place();
    t.classList.remove('won-remind-in'); void t.offsetWidth; t.classList.add('won-remind-in');
    clearTimeout(t._off); t._off = setTimeout(() => { t.hidden = true; }, 60e3);
    const say = document.querySelector('#welcome .won-say'); if (say) say.textContent = text;
  };
  const remind = async () => {
    if (!document.getElementById('messages') || document.hidden) return;
    const d = await schedule(false);
    if (!d || !d.linked || d.error) return;
    const now = new Date();
    for (const i of (d.items || [])) {
      if (i.all_day || i.date !== d.today) continue;
      const [h, m] = i.time.split(':').map(Number), at = new Date(now); at.setHours(h, m, 0, 0);
      const mins = Math.round((at - now) / 60e3);
      if (mins < 0 || mins > STEPS[0]) continue;
      const step = STEPS.filter(s => mins <= s).pop();   // 지금 들어간 가장 짧은 단계
      const key = `${i.date} ${i.time} ${i.title} ${step}`;
      if (told.has(key)) continue;
      STEPS.filter(s => s >= step).forEach(s => remember(`${i.date} ${i.time} ${i.title} ${s}`));
      toast(mins <= 1 ? `지금 ${i.time} · ${i.title} 일정이에요.` : `${mins}분 뒤 ${i.time} · ${i.title} 일정이 있어요.`);
      break;
    }
  };
  setInterval(remind, 60e3); setTimeout(remind, 4000);
  // 깡충 한 번 뛰고 나면 하던 걸음으로 돌아간다
  const poke = w => { w.classList.remove('won-poke'); void w.offsetWidth; w.classList.add('won-poke'); clearTimeout(w._poke); w._poke = setTimeout(() => w.classList.remove('won-poke'), 1300); };
  // 첫 화면 원이의 걸음: 화면(대화 창) 좌우 끝까지 오가며 그때그때 뛰기·달리기·기어가기·높이뛰기·쉬기를 고른다. 속도는 화면 폭에 맞춘다(휴대폰도 같은 느낌).
  // 절반쯤은 옮겨 다니지 않고 제자리에서 논다: 몸이 커지며 활짝 웃기, 깔깔 웃기, 춤추기, 윙크
  // 끝 글자: h=아주 높이 뛴다(무엇이든 쓰거나 들면 안 한다), j=높이 뛰거나 커진다(키 큰 모자·소품과는 안 한다), r=한 바퀴 구른다(소품을 들면 안 한다), f=하늘에 뜬다(우산·풍선·연을 들었을 때만)
  const GAITS = [['hop', 13, .13, 'j'], ['run', 8, .5], ['crawl', 6, .06], ['high', 8, .11, 'jh'], ['rest', 5, 0], ['grow', 9, 0, 'j'], ['laugh', 9, 0], ['dance', 10, 0], ['wink', 7, 0],
    ['roll', 6, .3, 'r'], ['skip', 8, .2], ['slide', 5, .55], ['tiptoe', 5, .07], ['waddle', 7, .1], ['float', 18, .1, 'f'],
    ['spin', 6, 0], ['jelly', 6, 0], ['peek', 5, 0], ['sleep', 3, 0], ['shiver', 2, 0], ['stretch', 4, 0, 'j'], ['sway', 6, 0], ['pulse', 5, 0], ['flip', 5, 0, 'jrh'],
    ['yes', 4, 0], ['no', 3, 0], ['search', 5, 0], ['bounce', 6, 0, 'j'], ['twist', 7, 0], ['shuffle', 7, 0], ['tilt', 5, 0]];
  const times = (cycle, a, b) => cycle * (a + Math.floor(Math.random() * (b - a + 1)));   // 동작 한 바퀴가 끝나는 때에 맞춘다
  const ACTS = { grow: () => 2.6, laugh: () => times(.5, 4, 6), dance: () => times(1.6, 2, 3), wink: () => 1.8,
    spin: () => times(1.2, 1, 2), jelly: () => times(1.4, 1, 2), peek: () => 2.4, sleep: () => times(3.6, 1, 2), shiver: () => 1.7, stretch: () => 2.4, sway: () => times(1.8, 1, 2),
    pulse: () => times(.9, 2, 4), flip: () => times(1.5, 1, 2), yes: () => times(.6, 3, 4), no: () => times(.5, 3, 5), search: () => 2.4, bounce: () => times(1.8, 1, 2),
    twist: () => times(1, 2, 4), shuffle: () => times(1.2, 2, 3), tilt: () => 2.4 };
  // 사람처럼 움직이기(demo 2026-12-20 human1): 차분한 걷기·둘러보기·끄덕임·기지개를 주로 하고, 빙글·젤리·춤 같은 재롱은 거의 안 한다.
  // MECL 은 업무 화면이라 늘 이 방식이다(demo 는 시연 화면에서만).
  const HUMAN_W = { waddle: 16, tiptoe: 12, slide: 11, rest: 12, sway: 11, search: 10, tilt: 8, yes: 7, stretch: 7, peek: 6, run: 5, skip: 5, no: 5, crawl: 3, wink: 3,
    shuffle: 2, sleep: 2, hop: 1, high: 1, grow: 1, laugh: 1, dance: 1, roll: 1, spin: 1, jelly: 1, float: 1, shiver: 1, pulse: 1, flip: 1, bounce: 1, twist: 1 };
  const gaitW = g => HUMAN_W[g[0]] ?? g[1];
  // ── 옷장: 표정·모자·옷·소품을 골라 입힌다 (그림은 won-closet.js) ──
  const C = window.WonCloset || { FACES: {}, MARKS: {}, HATS: {}, NECKS: {}, CLOTHES: {}, CLOTH_COLORS: {}, PROPS: {}, OUTFITS: [{ name: 'plain', w: 1 }] };
  const any = a => a[Math.floor(Math.random() * a.length)];
  // 색은 var()로 두지 않고 글자 그대로 바꿔 넣는다: SVG fill 속성 안의 var()는 브라우저에 따라 검게 칠해진다
  const tint = (svg, colors, cls) => { const k = colors && any(colors); if (k) svg = svg.split('var(--c2)').join(k[1] || k[0]).split('var(--c)').join(k[0]); return `<g${cls ? ` class="${cls}"` : ''}>${svg}</g>`; };
  const POOF = [[6, 8, '#FFD45C'], [94, 4, '#FF8FA8'], [-6, 58, '#7CC4F5'], [106, 54, '#FFD45C'], [50, -14, '#B58CFF']].map(([x, y, c]) => `<path class="won-poof" fill="${c}" d="M${x} ${y - 9}Q${x} ${y} ${x + 9} ${y}Q${x} ${y} ${x} ${y + 9}Q${x} ${y} ${x - 9} ${y}Q${x} ${y} ${x} ${y - 9}Z"/>`).join('');
  const face = (w, name) => {
    if (w._face === name) return;
    w._face = name;
    const f = C.FACES[name] || {}, wr = w._wear || {};
    w.querySelector('.won-fx').innerHTML = (f.eyes || '') + (f.mouth || '') + (f.extra || '');
    w.classList.toggle('no-eye', !!f.eyes); w.classList.toggle('no-mouth', !!f.mouth);
    w.classList.toggle('face-big', !!f.big); w.classList.toggle('face-look', !!f.look);
    w.classList.toggle('cheek-1', f.cheek === 1); w.classList.toggle('cheek-2', f.cheek === 2);
    w.querySelector('.won-gear .won-mark').innerHTML = f.mark && !wr.prop && !wr.tall ? C.MARKS[f.mark] || '' : '';   // 손에 든 것이 있으면 기호는 띄우지 않는다(겹침)
  };
  const wear = (w, o) => {
    const hat = C.HATS[o.hat], neck = C.NECKS[o.neck], prop = C.PROPS[o.prop], cloth = C.CLOTHES[o.cloth];
    w.querySelector('.won-cloth').innerHTML = cloth ? tint(cloth, C.CLOTH_COLORS[o.cloth]) : '';
    const g = w.querySelector('.won-gear .won-wear');
    const cp = w.querySelector('.won-cloth [fill]'); w.dataset.cloth = cp ? cp.getAttribute('fill') : '';   // 옷 색: 입체 원이는 몸통을 이 색으로 입힌다
    w.querySelector('.won-hat').innerHTML = hat ? tint(hat.svg, hat.colors) : '';   // 모자는 머리에 붙인다: 두리번거리거나 고개를 흔들 때 얼굴과 같이 움직인다
    // 목에 거는 것은 입체 원이에서 몸통 가슴으로 내려 건다(won-gl.js). 머리에 가려지는 부분은 잘라낸다(won-neck-clip: 머리 원 바깥만 보임)
    g.innerHTML = (neck ? '<clipPath id="won-neck-clip"><path clip-rule="evenodd" d="M-300 -300H400V500H-300ZM50 13.2a39.6 39.6 0 1 0 .01 0Z"/></clipPath><g class="won-neckclip"><g class="won-neck" data-name="' + o.neck + '">' + tint(neck.svg, neck.colors) + '</g></g>' : '') + (prop ? '<g class="won-prop">' + tint(prop.svg, prop.colors, prop.cls) + '</g>' : '');
    // 손에 든 것의 손잡는 자리와 드는 자세(높이 든다 / 옆에 든다 / 아래로 든다): 입체 원이가 실제 손 위치에 맞춰 든다
    const hold = g.querySelector('.won-prop'), grip = hold && hold.querySelector('.won-hand');
    if (grip) { const hy = +grip.getAttribute('cy'); hold.dataset.hx = grip.getAttribute('cx'); hold.dataset.hy = hy; hold.dataset.pose = prop.tall ? 'up' : hy < 45 ? 'hang' : 'mid'; }
    const sign = g.querySelector('.won-sign-text'); if (sign) sign.textContent = any(prop.texts);
    w._wear = { name: o.name, prop: prop ? o.prop : '', tall: !!((hat && hat.tall) || (prop && prop.tall)), wide: !!(prop && prop.wide), spinless: !!(prop || (hat && hat.tall)), geared: !!(hat || prop), face: o.face || '' };
    w.classList.toggle('won-geared', !!(hat || prop)); w.classList.toggle('won-tallwear', w._wear.tall);
    w._face = null;
  };
  // 차림 고르기: 날씨(비·추위·더위)·시각·달에 따라 무게가 달라지고, 셋에 하나는 옷장에서 아무거나 섞어 입는다
  let WX = {}, lastSmall = '';
  // 대화 답변 옆 작은 원이의 차림: 글을 가리지 않게 손에 든 것과 키 큰 모자는 빼고, 바로 앞 답변과 다른 옷을 입는다
  const pickSmall = () => {
    for (let k = 0; k < 6; k++) {
      const p = pickOutfit({ _wear: { name: lastSmall } }), o = { name: p.name, hat: (C.HATS[p.hat] || {}).tall ? undefined : p.hat, neck: p.neck, cloth: p.cloth, face: p.face };
      if (o.hat || (o.neck && o.cloth) || ((o.neck || o.cloth) && k > 2)) { if (o.name !== 'mix') lastSmall = o.name; return o; }
    }
    return { name: 'tee', cloth: 'tshirt' };
  };
  const dressSmall = (w, swap) => {
    const o = pickSmall(), put = () => { wear(w, o); face(w, o.face && Math.random() < .5 ? o.face : ''); };
    if (!swap || matchMedia('(prefers-reduced-motion: reduce)').matches) return put();
    w.classList.add('won-change'); setTimeout(put, 330); setTimeout(() => w.classList.remove('won-change'), 720);
  };
  const pickOutfit = w => {
    const now = new Date(), ctx = { hour: now.getHours(), month: now.getMonth() + 1, ...(w._wx || WX) };
    const last = (w._wear || {}).name;
    if (Math.random() < .3 && !ctx.rain) {
      const keys = (o, skip) => Object.keys(o).filter(k => !skip.includes(k)), maybe = (a, p) => Math.random() < p ? any(a) : undefined;
      const o = { name: 'mix', hat: maybe(keys(C.HATS, ['santa', 'rainhat', 'nightcap']), .7), neck: maybe(keys(C.NECKS, ctx.hot ? ['scarf'] : []), .4), cloth: maybe(keys(C.CLOTHES, ['santa', 'raincoat', 'pajama']), .5), prop: maybe(keys(C.PROPS, []), .55) };
      if (o.hat || o.neck || o.cloth || o.prop) return o;
    }
    const pool = C.OUTFITS.filter(o => o.name !== last).map(o => [o, o.w * (o.when ? o.when(ctx) : 1)]).filter(x => x[1] > 0);
    let pick = Math.random() * pool.reduce((a, x) => a + x[1], 0);
    return (pool.find(x => (pick -= x[1]) < 0) || pool[0] || [C.OUTFITS[0]])[0];
  };
  const GFACE = { grow: [''], laugh: [''], wink: [''], sleep: ['sleepy'], shiver: ['sweat', 'pout'], pulse: ['love', 'kiss'], flip: ['wow', 'glad'], spin: ['happy', 'dizzy'], roll: ['dizzy'], no: ['pout', 'cry'], yes: ['happy', 'glad'],
    search: ['think'], tilt: ['think', 'shy'], peek: ['shy', 'tongue'], stretch: ['sleepy', 'happy'], run: ['grit', 'glad', ''], high: ['wow', 'glad', ''], dance: ['sing', 'happy', 'cool', ''], twist: ['sing', 'glad', 'star'],
    shuffle: ['sing', 'cool', 'happy'], float: ['happy', 'wow', 'star'], jelly: ['dizzy', 'tongue', 'glad'], bounce: ['glad', 'happy', 'star'] };
  const FREE = ['happy', 'glad', 'star', 'tongue', 'kiss', 'cat', 'shy', 'cool', 'wow', 'love'];
  const faceFor = (gait, wr) => GFACE[gait] ? any(GFACE[gait]) : wr && wr.face && Math.random() < .6 ? wr.face : Math.random() < .45 ? '' : any(FREE);
  const FLY = ['umbrella', 'balloon', 'balloons', 'kite'];
  const roam = w => {
    if (w._roam || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    w._roam = true;
    w._dress = (o, f) => { wear(w, o || {}); face(w, f || ''); };   // 점검용: 차림·표정을 바로 입혀 본다
    let x = 0, last = '', changeIn = 2;
    const step = () => {
      if (!document.body.contains(w)) return;
      const body = w.querySelector('.won-body'), r = w.getBoundingClientRect();
      if (document.hidden || !r.width) return setTimeout(step, 1500);
      const pane = (w.closest('#chat-page') || document.documentElement).getBoundingClientRect();
      const half = (body.offsetWidth || r.width) / 2, mid = r.left + r.width / 2, pad = 58;   // 손에 든 것·기울어지는 몫까지 여유 (제자리에서 갈아입어도 화면 밖으로 안 나가게 늘 같은 폭)
      const min = Math.min(0, pane.left + pad + half - mid), max = Math.max(0, pane.right - pad - half - mid), span = max - min;
      x = Math.max(min, Math.min(max, x));
      if (w._hold) return setTimeout(step, 400);
      // 서너 걸음마다 옷을 갈아입는다: 빙글 돌며 별이 터지는 사이에 바꾼다
      if (--changeIn <= 0) {
        changeIn = 3 + Math.floor(Math.random() * 3);
        const o = pickOutfit(w);
        w.dataset.gait = 'rest'; face(w, ''); w.classList.add('won-change');
        setTimeout(() => { wear(w, o); face(w, o.face || any(['happy', 'glad', 'star'])); if (o.say && (window.WON_LANG || 'ko') === 'ko' && Math.random() < .5 && w._say) w._say(any(o.say)); }, 330);
        setTimeout(() => w.classList.remove('won-change'), 720);
        return setTimeout(step, 2000);
      }
      const wr = w._wear || {}, bad = (g, c) => (g[3] || '').includes(c);
      const pool = GAITS.filter(g => g[0] !== last && !(wr.geared && bad(g, 'h')) && !(wr.tall && bad(g, 'j')) && !(wr.spinless && bad(g, 'r')) && (!bad(g, 'f') || FLY.includes(wr.prop)));
      let pick = Math.random() * pool.reduce((a, g) => a + gaitW(g), 0);
      const [gait, , speed] = pool.find(g => (pick -= gaitW(g)) < 0) || pool[0];
      last = gait;
      let to = x, secs = 1.6 + Math.random() * 2;
      if (speed && span > 20) {
        const far = x < (min + max) / 2 ? max : min;   // 지금 있는 곳에서 먼 쪽 끝
        to = Math.random() < .6 ? far : min + Math.random() * span;
        if (Math.abs(to - x) < span * .15) to = far;
        if (gait === 'crawl') to = x + Math.sign(to - x) * Math.min(Math.abs(to - x), span * .22);   // 기어갈 때는 조금만
        secs = Math.abs(to - x) / (span * speed * (.8 + Math.random() * .5));
        if (secs > 4) { to = x + (to - x) * 4 / secs; secs = 4; }   // 한 번에 너무 오래 옮겨 다니지 않는다
        if (gait === 'high') secs = Math.max(1.3, Math.min(3, Math.round(secs / 1.3)) * 1.3);   // 높이뛰기는 착지에 맞춰 끝낸다
      }
      if (ACTS[gait]) secs = ACTS[gait]();
      w.dataset.gait = gait;
      face(w, faceFor(gait, w._wear));
      w.style.setProperty('--won-dir', to < x ? -1 : 1);
      w.style.setProperty('--won-t', secs.toFixed(2) + 's');
      w.style.setProperty('--won-x', to.toFixed(1) + 'px');
      x = to;
      setTimeout(step, secs * 1000 + 120);
    };
    setTimeout(step, 1800);
    let wide = innerWidth;   // 폭이 바뀌면(회전·창 크기) 가운데로 돌아와 새 폭에서 다시 걷는다. 휴대폰 주소창이 접히는 높이 변화는 무시
    addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; w.style.setProperty('--won-t', '.3s'); w.style.setProperty('--won-x', '0px'); x = 0; });
  };
  const make = big => {
    const w = document.createElement('span');
    w.className = 'won3d' + (big ? ' won-big' : '');
    w.setAttribute('aria-hidden', 'true');
    w.innerHTML = '<span class="won-shadow"></span><span class="won-body"><span class="won-ball"><svg class="won-cloth" viewBox="0 0 100 100"></svg><span class="won-head">'
      + '<span class="won-band"></span><span class="won-ear l"></span><span class="won-ear r"></span>'
      + '<span class="won-face"><span class="won-feat"><i class="won-eye l"></i><i class="won-eye r"></i><i class="won-cheek l"></i><i class="won-cheek r"></i><i class="won-mouth"></i></span><span class="won-spec"></span></span>'
      + '<svg class="won-fx" viewBox="0 0 100 100"></svg><span class="won-mic"></span><svg class="won-gear won-hat" viewBox="0 0 100 100"></svg></span><span class="won-gloss"></span></span>'
      + '<svg class="won-gear" viewBox="0 0 100 100"><g class="won-wear"></g><g class="won-mark"></g>' + POOF + '</svg></span>'
      + (big ? '<span class="won-say">안녕하세요. 원이라고 해요~</span>' : '');
    return w;
  };  window.WonMake = make;

  const dress = box => {
    for (const m of box.querySelectorAll('.message.assistant:not(.has-won)')) { m.classList.add('has-won'); const w = make(false); m.prepend(w); dressSmall(w); }
    const all = box.querySelectorAll('.message.assistant');
    for (const m of all) m.classList.toggle('won-live', m === all[all.length - 1]);
    // 지금 답변의 원이만 3D 모형으로 움직인다(그래픽 장치 수에 한도가 있다). 지나간 답변의 원이는 3D로 그린 모습을 그림 한 장으로 남긴다
    if (window.WonGL) for (const m of all) { const s = m.querySelector(':scope > .won3d'); if (!s) continue; try { m.classList.contains('won-live') ? (s._freeze = false, WonGL.attach(s)) : WonGL.still(s); } catch (e) {} }
    const img = box.querySelector('#welcome img[src*="won"]');
    if (img) { const w = make(true); setTimeout(() => chatter(w), 3000); roam(w); w.removeAttribute('aria-hidden'); w.querySelector('.won-body').setAttribute('aria-hidden', 'true'); w.querySelector('.won-shadow').setAttribute('aria-hidden', 'true'); img.replaceWith(w); if (window.WonGL) { try { WonGL.attach(w); } catch (e) {} } }
  };
  // 첫 화면 혼잣말: 인사 → 날씨 → 비 올 확률 → 최신 뉴스 → 사용 팁을 번갈아 말한다 (마우스를 올리면 멈춤)
  const josa = (w, a, b) => { const c = (w || '').charCodeAt((w || '').length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? a : b); };
  const chatter = async w => {
    if (w._talk) return;
    w._talk = true;
    const say = w.querySelector('.won-say');
    const lines = [{ text: L(0) }];
    try {
      // 날씨·뉴스는 한국어 소식이다: 다른 언어로 볼 때는 말하지 않는다 (인사와 팁만)
      const r = (window.syuI18n && window.syuI18n.lang !== 'ko') ? { ok: false } : { ok: false };
      if (r.ok) {
        const d = await r.json(), x = d.weather;
        if (x) w._wx = WX = { rain: /비|소나기|뇌우/.test(x.sky || '') || x.rain >= 60, cold: /눈/.test(x.sky || '') || (x.temp != null && x.temp <= 5), hot: x.temp >= 27 };
        if (x && x.temp != null) {
          lines.push({ text: `지금 ${josa(x.city, '은', '는')} ${Math.round(x.temp)}°C${x.sky ? ', ' + x.sky : ''}이에요.` });
          if (x.high != null) lines.push({ text: `오늘 ${x.city} 최고 ${Math.round(x.high)}° · 최저 ${Math.round(x.low)}°, 비 올 확률은 ${x.rain ?? 0}%예요.` + (x.rain >= 60 ? ' 우산 꼭 챙기세요! ☂️' : x.low != null && x.low <= 3 ? ' 출퇴근길 따뜻하게 입으세요.' : '') });
        }
        const fc = (x && x.days) || [];
        if (fc[1] && fc[1].high != null) {
          // 내일 날씨와 주간 흐름도 한 줄씩 말한다
          const t = fc[1], md = s => { const d = new Date(s + 'T00:00:00'); return `${d.getDate()}일(${WEEK[d.getDay()]})`; };
          lines.push({ text: `내일 ${josa(x.city, '은', '는')} ${t.sky ? t.sky + ', ' : ''}최저 ${Math.round(t.low)}° · 최고 ${Math.round(t.high)}°, 비 올 확률 ${t.rain ?? 0}%예요.` + (t.rain >= 60 ? ' 내일은 우산 챙기세요! ☂️' : '') });
          const rest = fc.slice(1), wet = rest.filter(d => d.rain >= 60), hi = Math.max(...rest.map(d => d.high)), lo = Math.min(...rest.map(d => d.low));
          lines.push({ text: `앞으로 일주일 ${x.city} 기온은 ${Math.round(lo)}° ~ ${Math.round(hi)}°, ` + (wet.length ? `${wet.slice(0, 3).map(d => md(d.date)).join(' · ')}${wet.length > 3 ? ' 등' : ''}에 비 소식이 있어요.` : '비 소식은 없어요.') + ' "주간 날씨 알려줘"라고 물어보세요.' });
        }
        const SAY = { 속보: '방금 들어온 뉴스예요', 경제: '경제 소식이에요', 산업: '산업 소식이에요' };
        (d.news || []).slice(0, 15).forEach((n, k) => {
          lines.push({ head: SAY[n.kind] || SAY.속보, text: n.title, link: n.link, news: true });
          if (k === 7 && lines[1]) lines.push(lines[1]);   // 뉴스 사이에 날씨 한 번 더
        });
      }
    } catch (e) { /* 날씨·뉴스를 못 가져오면 인사와 팁만 */ }
    try {
      // 구글 캘린더를 연결한 사람: 오늘 일정, 없으면 다가오는 일정을 날씨 다음에 말한다
      const d = await schedule(true);
      if (d && d.linked && !d.error) {
        const now = hm(new Date()), items = d.items || [];
        const today = items.filter(i => i.date === d.today), left = today.filter(i => i.all_day || i.time >= now);
        const later = items.filter(i => i.date > d.today);
        const say = [];
        if (today.length) {
          say.push({ text: left.length ? `오늘 남은 일정이 ${left.length}개 있어요.` : '오늘 일정은 모두 지났어요.' });
          left.slice(0, 4).forEach(i => say.push({ head: i.all_day ? '오늘 종일 일정' : `오늘 ${i.time} 일정`, text: i.title, news: true }));
        } else say.push({ text: '오늘은 캘린더에 잡힌 일정이 없어요.' });
        if (later.length) {
          const f = later[0];
          say.push({ text: `다음 일정은 ${day(f.date)}${f.all_day ? ' 종일' : ' ' + f.time} · ${josa(f.title, '이에요.', '예요.')}` });
          if (later.length > 1) say.push({ text: `앞으로 2주 동안 일정이 ${later.length}개 더 있어요. "다가오는 일정 알려줘"라고 물어보세요.` });
        }
        lines.splice(Math.min(lines.length, 3), 0, ...say);
      }
    } catch (e) { /* 일정을 못 읽으면 말하지 않는다 */ }
    try {
      // 원이가 먼저 챙긴 것: 날씨·뉴스와 같은 말풍선으로, 인사 바로 다음에 (demo /v1/wonyi/summary → MECL /api/ai/summary)
      const r = { ok: false };
      if (r.ok) {
        const s = await r.json();
        // 한참 만에 다시 온 사람에게: 지난번에 보던 것을 기억해 반갑게 이어 준다
        if (s.recall && s.recall.ask) lines.splice(1, 0, { text: `다시 오셨네요. 지난번엔 “${s.recall.ask}” 보고 계셨죠. 이어서 보시겠어요?`, face: 'glad' });
        if (s.pending > 0) lines.splice(1, 0, { text: `먼저 살펴볼 일 ${s.pending}건이 있어요. 아래 ‘먼저 알려 드려요’를 봐 주세요.`, face: 'wow' });
      }
    } catch (e) { /* 못 읽으면 말하지 않는다 */ }
    lines.push({ text: L(1) }, { text: L(2) });
    let i = 0, paused = false;
    w.addEventListener('mouseenter', () => { paused = true; });
    w.addEventListener('mouseleave', () => { paused = false; });
    const show = (line, quiet) => {
      say.replaceChildren();
      // 머리말이 있는 말(뉴스·일정): 윗줄에 머리말, 아랫줄에 내용을 왼쪽으로 줄 맞춰 적는다
      if (line.head) { const h = document.createElement('b'); h.className = 'won-say-head'; h.textContent = line.head; say.append(h); }
      const body = document.createElement(line.link ? 'a' : 'em');
      if (line.link) { body.href = line.link; body.target = '_blank'; body.rel = 'noopener'; }
      if (line.head) body.className = 'won-say-title';
      body.textContent = line.text; say.append(body);
      say.classList.toggle('is-news', !!line.news);
      say.classList.remove('won-say-next'); void say.offsetWidth; say.classList.add('won-say-next');
      if (!quiet) poke(w);
      if (line.face) face(w, line.face);   // 말한 내용에 맞춰 표정으로 반응한다(사람처럼: 반가움·궁금함)
    };
    w._say = text => { if (!paused) show({ text }, true); };
    const timer = setInterval(() => {
      if (!document.body.contains(w)) { clearInterval(timer); return; }
      if (paused || document.hidden) return;
      i = (i + 1) % lines.length; show(lines[i]);
    }, 6500);
  };
  // MECL(Next.js) 판: 채팅 화면은 화면을 옮길 때마다 새로 그려지므로 #messages 가 바뀌면 다시 붙는다(demo 는 한 번만 붙는다)
  let bound = null, obs = null;
  const bind = () => {
    const box = document.getElementById('messages');
    if (!box || box === bound) return;
    bound = box;
    if (obs) obs.disconnect();
    dress(box);
    obs = new MutationObserver(() => dress(box));
    obs.observe(box, { childList: true, subtree: true });
    // 첫 화면 원이를 누르면 깡충 뛴다
    box.addEventListener('click', e => {
      const w = e.target.closest('.won3d.won-big');
      if (!w) return;
      if (e.target.closest('a')) return;   // 뉴스 제목 누르면 기사만 연다
      poke(w);
    });
  };
  const start = () => {
    bind();
    setInterval(bind, 700);
    // 가장 최근 답변 옆의 원이는 30초쯤마다 옷을 갈아입는다 (화면을 안 보고 있거나 답을 쓰는 중이면 쉰다)
    setInterval(() => {
      if (document.hidden || !bound) return;
      const w = bound.querySelector('.message.assistant.won-live > .won3d');
      if (w && w.getBoundingClientRect().width && !w.closest('.message').classList.contains('won-arrive')) dressSmall(w, true);
    }, 30000);
  };
  // 입체감: 원이가 마우스 쪽을 바라본다. 얼굴 부품은 앞으로, 헤드셋·그림자는 뒤로 조금씩 어긋나 둥근 머리처럼 보인다.
  // 첫 화면의 큰 원이와 마지막 답변의 원이만 따라온다. 움직임이 없으면 CSS가 천천히 둘러보게 한다(won-gaze).
  const gaze = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let px = 0, py = 0, raf = 0, idle = 0;
    const apply = () => {
      raf = 0;
      for (const w of document.querySelectorAll('.won3d.won-big, .message.won-live > .won3d')) {
        const r = w.getBoundingClientRect();
        if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260) / d;
        w.classList.add('won-track');
        w.style.setProperty('--lx', (dx * k).toFixed(3));
        w.style.setProperty('--ly', (dy * k).toFixed(3));
      }
    };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
      clearTimeout(idle);
      idle = setTimeout(() => { for (const w of document.querySelectorAll('.won3d.won-track')) { w.classList.remove('won-track'); w.style.removeProperty('--lx'); w.style.removeProperty('--ly'); } }, 4000);
    }, { passive: true });
  };
  gaze();
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
