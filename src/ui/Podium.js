import { PRIZES, podiumFor, prizeCollection } from '../game/Prizes.js';

// Small vector illustrations share the bodywork colours and wheel details
// between the race card, countdown, finish and collection.
function wheel(x, r, hub = '#adbfd0') {
  const y = 59 - r;
  return `<g transform="translate(${x} ${y})">
    <circle r="${r}" fill="#0d1118" stroke="#525662" stroke-width="1.4"/>
    <circle r="${r * .60}" fill="#394452" stroke="${hub}" stroke-width="2"/>
    <path d="M0 -6V6M-6 0H6M-4 -4L4 4M-4 4L4 -4" stroke="${hub}" opacity=".75" stroke-width="1.5"/>
    <circle r="2.8" fill="#eff6fc"/></g>`;
}

const bodies = {
  thar: `
    <rect x="4" y="17" width="10" height="25" rx="3" fill="#151b26" stroke="#637181"/>
    <path fill="#212938" d="M12 32V10Q12 6 17 6H71L84 25H13Z"/>
    <path fill="#8ab0bf" d="M16 11H42V24H16ZM48 11H67L77 24H48Z"/>
    <path fill="#cee2ea" d="M19 11H32L21 24H16V17ZM54 11H64L53 24H48V17Z"/>
    <path fill="currentColor" d="M11 25H103L110 29V44H10Z"/>
    <path stroke="#ffaca3" stroke-width="2" d="M13 26H104"/>
    <path fill="#272c37" d="M6 39H115V46H5ZM42 28H52V31H42ZM72 21H81V26H72Z"/>
    <path stroke="#242932" stroke-width="6" fill="none" d="M14 43Q29 16 44 43M75 43Q90 16 105 43"/>
    <path fill="#fff1b8" d="M104 29H111V35H104Z"/>${wheel(29,13)}${wheel(90,13)}`,
  bullet: `${wheel(29,14)}${wheel(93,14)}
    <path fill="none" stroke="#d4e0e8" stroke-width="4" d="M29 45L48 29L61 47H29M93 45L77 9H69M75 26L70 45H55"/>
    <path fill="#222c39" stroke="#84919b" d="M14 32Q25 19 44 30H57V38H40Q32 25 14 32ZM54 31H72V46H54Z"/>
    <path stroke="#b7c2cd" stroke-width="2" d="M56 35H70M56 39H70M56 43H70"/>
    <path stroke="#c6d1db" stroke-width="5" stroke-linecap="round" d="M19 49L63 50"/>
    <path fill="currentColor" stroke="#ffdc97" d="M54 26Q57 15 72 18L77 27Q63 34 54 26ZM82 32Q95 22 108 34Q96 28 82 35Z"/>
    <path stroke="#3e3025" stroke-width="2" d="M61 24H71"/>
    <path fill="#251f1d" stroke="#9e8c70" d="M25 20H53V27H29Z"/>
    <circle cx="85" cy="16" r="5.5" fill="#fff3b9" stroke="#d9a445" stroke-width="2"/>`,
  scooty: `${wheel(32,11)}${wheel(89,11)}
    <path fill="none" stroke="#ced5db" stroke-width="4" d="M89 48L75 11H65M75 11L69 4"/>
    <path fill="currentColor" d="M14 40Q15 26 29 24H48L56 39H71Q79 34 72 16L82 14Q94 31 75 44H46L33 37Z"/>
    <path fill="#266a67" d="M23 32H47L52 40H43ZM50 39H74V43H52Z"/>
    <path fill="#aaffee" d="M16 34L26 26H48L33 28ZM78 18Q88 25 78 35Z"/>
    <rect x="20" y="19" width="31" height="7" rx="3" fill="#322535" stroke="#d9d3cd"/>
    <path fill="currentColor" d="M72 8H86V17H72ZM78 39Q92 25 102 41Q92 37 78 39Z"/>
    <path stroke="#f9ffc5" stroke-width="4" d="M85 9V16"/>
    <path stroke="#d3d6d7" stroke-width="4" stroke-linecap="round" d="M18 50L45 48"/>`,
  tractor: `<path fill="#212731" d="M24 28H93V49H25Z"/>
    <path stroke="#bbc6cd" stroke-width="3" d="M25 6V33H60L55 6H25ZM79 29V10H83"/>
    <path fill="#78aabe" d="M28 8H53L56 24H47L35 19H28Z"/>
    <path fill="currentColor" d="M17 3H63V8H17ZM51 22H99V39H49ZM9 29Q33 3 54 28H48Q34 12 9 31Z"/>
    <path stroke="#ffdf61" stroke-width="3" d="M58 26H96"/>
    <path stroke="#343936" stroke-width="2.5" d="M85 29V37M90 29V37M95 29V37"/>
    ${wheel(32,19,'#ffcd40')}${wheel(90,11,'#ffcd40')}`,
  pickup: `<path fill="currentColor" d="M4 25H42L45 10H72L86 25L111 28L115 45H4Z"/>
    <path fill="#253344" d="M3 23H41V27H3ZM46 13H70L82 26H46ZM2 40H116V46H2Z"/>
    <path fill="#a5cce3" d="M48 14H58V24H48ZM62 14H69L77 24H62Z"/>
    <path stroke="#c4e2ff" stroke-width="1.8" d="M5 29H110"/>
    <path stroke="#fff6d7" stroke-width="5" d="M102 33H112"/>
    ${wheel(26,13)}${wheel(91,13)}`,
  coupe: `<path fill="currentColor" d="M4 30L23 26Q53 2 85 26L108 32L117 44V49H4Z"/>
    <path fill="#354352" d="M31 26Q51 8 78 26ZM5 46H116V50H5ZM39 32L74 34L49 41Z"/>
    <path fill="#8cb6c9" d="M53 17L59 25H74Q65 18 53 17ZM49 17V25H35Q43 18 49 17Z"/>
    <path stroke="#fff8dd" stroke-width="3" d="M96 33L111 37"/>
    ${wheel(26,12)}${wheel(92,12)}`,
};

function art(id) {
  return `<svg aria-hidden="true" viewBox="0 0 120 64" style="color:${PRIZES[id].paint}">
    <ellipse cx="60" cy="57" rx="55" ry="5" fill="#040608" opacity=".65"/>${bodies[id]}</svg>`;
}

const ranks = ['1st', '2nd', '3rd'];
export function showPodiumPrizes(level) {
  const strip = podiumFor(level).map((id, i) =>
    `<span>${art(id)}<span><b>${ranks[i]}</b> ${PRIZES[id].name}</span></span>`).join('');
  document.getElementById('lobby-prizes').innerHTML = strip;
  document.getElementById('countdown-prizes').innerHTML = strip;
}

export function showAward({ lvCfg, playerRank, res, previewMode }) {
  const el = document.getElementById('finish-prize');
  const id = podiumFor(lvCfg.level)[playerRank - 1];
  el.hidden = !id || previewMode;
  if (el.hidden) return;
  el.innerHTML = art(id) + `<span><b>${PRIZES[id].name}</b> · ${res.wonPrize ? 'Added to collection' : 'Already collected'}</span>`;
}

export function openCollection(career) {
  const counts = prizeCollection(career.records);
  const ids = Object.keys(counts);
  document.getElementById('prizes-count').textContent =
    `${ids.filter(id => counts[id]).length} of ${ids.length} vehicles collected`;
  document.getElementById('prizes-grid').innerHTML = ids.map(id => {
    const hint = Array.from({ length: 10 }, (_, n) => n + 1).find(lv => podiumFor(lv).includes(id));
    const label = counts[id] ? `Collected × ${counts[id]}` : `Level ${hint} · ${ranks[podiumFor(hint).indexOf(id)]} place`;
    return `<div class="${counts[id] ? 'earned' : ''}">${art(id)}<strong>${PRIZES[id].name}</strong><small>${label}</small></div>`;
  }).join('');
  document.getElementById('prize-collection').showModal();
}
