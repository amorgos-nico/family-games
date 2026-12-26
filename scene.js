// The picture at the top changes with the time of year.
{
  const now = new Date(), m = now.getMonth() + 1, d = now.getDate();
  const wanted = new URLSearchParams(location.search).get("season");
  const names = ["christmas", "winter", "spring", "summer", "autumn"];
  window.SEASON = names.includes(wanted) ? wanted :
    m === 12 || (m === 1 && d <= 6) ? "christmas" : m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "autumn";
  const P = {
    christmas: { sky: ["#13264a", "#4d6fa3"], far: "#a9c0dc", mid: "#dce8f4", near: "#ffffff", tree: "#1f6b48", shade: "#164e35", wall: "#b5613c", roof: "#f4f8fc", hello: "Merry Christmas" },
    winter: { sky: ["#6fa3cf", "#e4eef6"], far: "#b9cfe2", mid: "#dbe7f1", near: "#ffffff", tree: "#3b6f62", shade: "#2b5349", wall: "#a8623f", roof: "#f4f8fc", hello: "Hello" },
    spring: { sky: ["#8ed3f2", "#e9f7ee"], far: "#a9d89a", mid: "#86c66b", near: "#62ad4c", tree: "#f6a8c2", shade: "#e58bab", wall: "#f3e2c0", roof: "#b4543a", hello: "Hello" },
    summer: { sky: ["#35b3e6", "#c9eefa"], far: "#8cc97a", mid: "#6bb457", near: "#4d9a43", tree: "#2f7d3e", shade: "#246331", wall: "#fff3d6", roof: "#d0583a", hello: "Hello" },
    autumn: { sky: ["#f2b56b", "#fde8c4"], far: "#d9a25a", mid: "#c47f36", near: "#a9622a", tree: "#d9601f", shade: "#b24a14", wall: "#ead3a8", roof: "#6d3a26", hello: "Hello" },
  }[window.SEASON];
  document.documentElement.dataset.season = window.SEASON;
  const S = window.SEASON, snow = S === "christmas" || S === "winter", field = getComputedStyle(document.documentElement).getPropertyValue("--field");
  document.querySelector("meta[name=theme-color]").content = field.trim();
  const dots = (n, f) => Array.from({ length: n }, (_, i) => f(i, (i * 73 + 19) % 400, (i * 47 + 11) % 190)).join("");
  const fir = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="-8" width="8" height="12" fill="#5a3a28"/>${[[34, 0], [27, -20], [19, -38]].map(([w, t]) =>
    `<path d="M0 ${t - 34}L${w} ${t - 6}Q0 ${t + 2} ${-w} ${t - 6}Z" fill="${P.tree}"/><path d="M0 ${t - 34}L${w} ${t - 6}Q${w / 2} ${t - 1} 2 ${t - 2}Z" fill="${P.shade}"/>`).join("")}</g>`;
  const round = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 4L-2-34H3L5 4Z" fill="#6b4630"/><circle cx="-13" cy="-42" r="18" fill="${P.tree}"/><circle cx="13" cy="-42" r="19" fill="${P.shade}"/><circle cx="0" cy="-58" r="20" fill="${P.tree}"/></g>`;
  const tree = snow ? fir : round;
  const lights = `<path d="M-10 10Q100 52 205 14T420 16" fill="none" stroke="#0c1a33" stroke-width="2"/>` + [[24, 26], [62, 33], [100, 34], [140, 29], [178, 21], [222, 13], [262, 12], [302, 17], [342, 22], [382, 20]]
    .map(([x, y], i) => `<ellipse cx="${x}" cy="${y + 6}" rx="4.5" ry="6.5" fill="${["#ffd34d", "#ff5a4f", "#5fd08a", "#6cc3ff"][i % 4]}"/>`).join("");
  const baubles = [[-14, -10], [10, -14], [-6, -30], [9, -36], [0, -52], [20, -9]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${["#ffd34d", "#e33d3d", "#8fd3ff"][i % 3]}"/>`).join("");
  const snowman = `<g transform="translate(62 236)"><ellipse cx="4" cy="2" rx="26" ry="5" fill="#c9d9ea"/><circle cy="-16" r="19" fill="#fff"/><path d="M6-34A19 19 0 0 1 6 2A24 24 0 0 0 6-34" fill="#d5e2f0"/><circle cy="-45" r="13" fill="#fff"/><path d="M-12-37Q0-29 12-37L12-32Q0-25-12-32Z" fill="#d43a3a"/><rect x="-10" y="-70" width="20" height="14" rx="2" fill="#26304a"/><rect x="-15" y="-58" width="30" height="4" rx="2" fill="#26304a"/><circle cx="-4" cy="-48" r="1.7"/><circle cx="5" cy="-48" r="1.7"/><path d="M0-45L13-42L0-41Z" fill="#f08a2c"/><circle cy="-20" r="1.8"/><circle cy="-11" r="1.8"/></g>`;
  const front = {
    christmas: `<g transform="translate(338 238) scale(1.5)">${fir(0, 0, 1)}${baubles}<path d="M0-84l3 7 7 .6-5.400 4.800 1.700 7-6.300-3.800-6.300 3.800 1.700-7-5.400-4.800 7-.6z" fill="#ffd34d"/></g>${snowman}`,
    winter: snowman + fir(340, 238, 1.4),
    spring: round(338, 238, 1.4) + dots(16, (i, x) => `<g transform="translate(${x} ${222 + (i * 13) % 26})"><path d="M0 0V9" stroke="#2f7d3e" stroke-width="2"/><circle r="4" fill="${["#ffd23f", "#fff", "#e8557f"][i % 3]}"/></g>`),
    summer: round(338, 238, 1.4) + `<g transform="translate(70 238)"><path d="M0 0V-58" stroke="#8a5a34" stroke-width="4"/><path d="M-44-50Q0-104 44-50Z" fill="#fff"/><path d="M-44-50Q-22-94 0-77Q-14-68-15-50ZM15-50Q14-68 0-77Q22-94 44-50Z" fill="#e8483a"/><path d="M-34 0h28l12-16" fill="none" stroke="#fff" stroke-width="4"/></g>`,
    autumn: round(338, 238, 1.4) + [[50, 236, 1], [78, 240, .75], [100, 238, .55]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="-12" rx="20" ry="14" fill="#ec7a1c"/><ellipse cy="-12" rx="9" ry="14" fill="#f79539"/><path d="M0-25q1-6 5-8" stroke="#4d6b2a" stroke-width="4" fill="none"/></g>`).join("") + dots(12, (i, x, y) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.300" transform="rotate(${i * 40} ${x} ${y})" fill="${i % 2 ? "#d9601f" : "#a83d14"}"/>`),
  }[S];
  window.HELLO = P.hello;
  window.SCENE = `<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${P.sky[0]}"/><stop offset="1" stop-color="${P.sky[1]}"/></linearGradient></defs>
  <rect y="-400" width="400" height="402" fill="${P.sky[0]}"/><rect width="400" height="250" fill="url(#sky)"/>
  ${S === "christmas" ? `<circle cx="318" cy="66" r="22" fill="#fdf3cf"/><circle cx="327" cy="60" r="20" fill="#28406b"/>` : `<circle cx="312" cy="58" r="25" fill="${S === "summer" ? "#ffd23f" : "#fff3c4"}"/><g fill="#fff" opacity=".9"><path d="M60 70q4-16 20-12q10-16 26-3q16-2 14 15z"/><path d="M200 44q3-11 14-8q8-10 18-1q11 0 10 9z"/></g>`}
  <path d="M0 168Q70 118 150 156T300 140T400 158V250H0Z" fill="${P.far}"/>${tree(34, 168, .55)}${tree(66, 160, .45)}${tree(262, 156, .5)}
  <path d="M0 196Q110 150 220 188T400 178V250H0Z" fill="${P.mid}"/>${tree(118, 186, .7)}
  <g transform="translate(200 196)"><rect x="-34" y="-34" width="68" height="40" fill="${P.wall}"/><path d="M10-34H34V6H10Z" fill="#0002"/><rect x="14" y="-70" width="11" height="22" fill="${P.wall}"/><path d="M-44-32L0-66L44-32Z" fill="${P.roof}"/><path d="M0-66L44-32H22Z" fill="#0002"/><rect x="-7" y="-18" width="14" height="24" rx="6" fill="#7c2a20"/><rect x="-27" y="-23" width="14" height="13" rx="2" fill="#ffd97a"/><rect x="13" y="-23" width="14" height="13" rx="2" fill="#ffd97a"/><path d="M-20-23v13M-27-16.500h14M20-23v13M13-16.500h14" stroke="${P.wall}" stroke-width="1.600"/></g>
  <path d="M0 222Q120 188 240 216T400 208V250H0Z" fill="${P.near}"/>${front}
  ${snow ? `<g fill="#fff">${dots(34, (i, x, y) => `<circle cx="${x}" cy="${y}" r="${1.200 + i % 3 * .7}" opacity=".9"/>`)}</g>` : ""}${S === "christmas" ? lights : ""}</svg>`;
}
