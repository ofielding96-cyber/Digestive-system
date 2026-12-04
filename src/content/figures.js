// Inline SVG figures for questions (schematic, not to scale). Text labels never rely on colour alone.

export const FIG_SYSTEM = `<svg viewBox="0 0 320 360" role="img" aria-label="Simplified diagram of the digestive system with six structures labelled A to F" class="fig">
<rect width="320" height="360" fill="#0f1c26"/>
<g fill="none" stroke="#e9c6b8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">
<path d="M160 20 C160 40 160 50 160 70 L160 120"/>
</g>
<path d="M160 118 C190 112 222 128 222 152 C222 178 196 190 170 186 C152 184 146 172 150 160" fill="#c9827a" stroke="#f0d2c6" stroke-width="2"/>
<path d="M96 120 C130 100 168 106 176 126 C160 140 120 150 92 146 Z" fill="#8a4a3a" stroke="#d9a08c" stroke-width="2"/>
<ellipse cx="134" cy="150" rx="10" ry="7" fill="#7a8a40" stroke="#c8d08a" stroke-width="2"/>
<path d="M176 198 C196 194 220 198 232 192" fill="none" stroke="#d6b090" stroke-width="12" stroke-linecap="round"/>
<g fill="none" stroke="#e7b9a0" stroke-width="9" stroke-linecap="round">
<path d="M150 186 C130 196 128 214 150 216 C176 218 196 214 196 232 C196 250 160 248 146 248 C126 248 120 266 142 270 C170 274 196 268 196 286"/>
</g>
<path d="M104 300 L100 206 C100 196 106 190 116 190 L236 190 C246 190 250 196 250 206 L250 290 C250 304 232 306 220 300" fill="none" stroke="#b98c74" stroke-width="16" stroke-linejoin="round" opacity="0.85"/>
<path d="M200 296 C190 310 180 316 170 322 L170 344" fill="none" stroke="#a8786a" stroke-width="12" stroke-linecap="round"/>
<g font-family="system-ui,sans-serif" font-size="15" font-weight="700" fill="#ffffff">
<line x1="160" y1="90" x2="60" y2="80" stroke="#7fe6dc" stroke-width="1.5"/><text x="40" y="84">A</text>
<line x1="210" y1="150" x2="270" y2="130" stroke="#7fe6dc" stroke-width="1.5"/><text x="276" y="134">B</text>
<line x1="110" y1="128" x2="40" y2="140" stroke="#7fe6dc" stroke-width="1.5"/><text x="22" y="144">C</text>
<line x1="226" y1="194" x2="282" y2="176" stroke="#7fe6dc" stroke-width="1.5"/><text x="288" y="180">D</text>
<line x1="170" y1="232" x2="64" y2="232" stroke="#7fe6dc" stroke-width="1.5"/><text x="44" y="236">E</text>
<line x1="250" y1="250" x2="292" y2="262" stroke="#7fe6dc" stroke-width="1.5"/><text x="296" y="266">F</text>
</g></svg>`;

// pH vs rate (amylase). Illustrative data.
const pts = [[4, 0.006], [5, 0.014], [6, 0.025], [7, 0.033], [8, 0.02], [9, 0.009]];
const X = (p) => 50 + (p - 3) * 40, Y = (r) => 200 - r * 4800;
export const FIG_PH_GRAPH = `<svg viewBox="0 0 330 240" role="img" aria-label="Illustrative data, not real results. Line graph of rate of reaction against pH for amylase. Rate rises from pH 4 to a peak at pH 7 (0.033 per second) then falls to pH 9." class="fig">
<rect width="330" height="240" fill="#0f1c26"/>
<g stroke="#4a6274" stroke-width="1">${[0, 0.01, 0.02, 0.03, 0.04].map(r => `<line x1="50" x2="310" y1="${Y(r)}" y2="${Y(r)}"/>`).join('')}</g>
<g stroke="#cfe" stroke-width="1.5"><line x1="50" y1="200" x2="310" y2="200"/><line x1="50" y1="200" x2="50" y2="${Y(0.04)}"/></g>
<g font-family="system-ui,sans-serif" font-size="11" fill="#d8e6ee">${[3, 4, 5, 6, 7, 8, 9].map(p => `<text x="${X(p) - 3}" y="216">${p}</text>`).join('')}
${[0, 0.01, 0.02, 0.03, 0.04].map(r => `<text x="8" y="${Y(r) + 4}">${r.toFixed(2)}</text>`).join('')}
<text x="160" y="234">pH</text><text x="4" y="12">Rate (1/time) in s⁻¹</text><text x="322" y="12" text-anchor="end" font-style="italic" fill="#f2c46d">Illustrative data</text></g>
<polyline fill="none" stroke="#2fd3c2" stroke-width="2.5" points="${pts.map(([p, r]) => `${X(p)},${Y(r)}`).join(' ')}"/>
${pts.map(([p, r]) => `<rect x="${X(p) - 4}" y="${Y(r) - 4}" width="8" height="8" fill="#fff" stroke="#2fd3c2"/>`).join('')}
</svg>`;

// Temperature vs rate. Illustrative.
const tp = [[10, 0.2], [20, 0.42], [30, 0.72], [37, 0.95], [45, 0.6], [55, 0.12], [60, 0.02]];
const XT = (t) => 50 + t * 4.2, YT = (r) => 200 - r * 170;
export const FIG_TEMP_GRAPH = `<svg viewBox="0 0 330 240" role="img" aria-label="Illustrative data, not real results. Line graph of relative rate of an enzyme reaction against temperature. Rate rises to a peak at about 37 degrees Celsius then falls steeply to almost zero by 60 degrees." class="fig">
<rect width="330" height="240" fill="#0f1c26"/>
<g stroke="#cfe" stroke-width="1.5"><line x1="50" y1="200" x2="310" y2="200"/><line x1="50" y1="200" x2="50" y2="20"/></g>
<g font-family="system-ui,sans-serif" font-size="11" fill="#d8e6ee">${[0, 10, 20, 30, 40, 50, 60].map(t => `<text x="${XT(t) - 6}" y="216">${t}</text>`).join('')}
<text x="130" y="234">Temperature / °C</text><text x="4" y="12">Relative rate</text><text x="322" y="12" text-anchor="end" font-style="italic" fill="#f2c46d">Illustrative data</text></g>
<polyline fill="none" stroke="#2fd3c2" stroke-width="2.5" points="${tp.map(([t, r]) => `${XT(t)},${YT(r)}`).join(' ')}"/>
${tp.map(([t, r]) => `<circle cx="${XT(t)}" cy="${YT(r)}" r="4" fill="#fff" stroke="#2fd3c2"/>`).join('')}
</svg>`;
