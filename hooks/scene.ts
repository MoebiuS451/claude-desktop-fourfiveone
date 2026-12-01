// Still picture shown without the shader (Reduce Motion, an app without shaders, a
// refused shader): low flames along the bottom, drawn in vector. It follows the
// app's mode: a blue-black night, or a page scorched along its lower edge. The
// shader reads its ground (a corner of this picture) to know which mode the app
// shows, since it has no other way to learn it.
export const FIRE_STILL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<style>
.ground { fill: #05070c }
.char { opacity: 0 }
@media (prefers-color-scheme: light) { .ground { fill: #efe7d6 } .char { opacity: 1 } }
</style>
<defs>
<linearGradient id="heat" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff8a2a" stop-opacity="0.55"/><stop offset="0.35" stop-color="#c2410c" stop-opacity="0.18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3c4"/><stop offset="0.25" stop-color="#ffb648"/><stop offset="0.6" stop-color="#e2531a" stop-opacity="0.8"/><stop offset="1" stop-color="#7a1606" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<rect class="ground" x="-800" y="-450" width="3200" height="1800"/>
<rect x="-800" y="560" width="3200" height="340" fill="url(#heat)"/>
<path class="char" d="M-800 900 L-800 872 Q-400 862 0 870 T800 866 T1600 872 T2400 868 L2400 900 Z" fill="#1a110b"/>
<path d="M-800 900 C-700 820 -660 860 -600 780 C-560 850 -500 820 -440 900 Z M-120 900 C-60 760 0 840 60 700 C110 820 170 780 230 900 Z M300 900 C360 800 420 850 470 740 C520 830 580 800 640 900 Z M700 900 C760 780 830 840 880 690 C930 810 1000 770 1060 900 Z M1120 900 C1180 800 1240 850 1290 760 C1340 840 1400 810 1460 900 Z M1500 900 C1560 790 1630 840 1680 720 C1730 820 1800 790 1860 900 Z M1900 900 C1960 820 2020 850 2070 770 C2110 840 2170 820 2230 900 Z" fill="url(#flame)" filter="url(#soft)"/>
<rect x="-800" y="866" width="3200" height="3" fill="#ffb14a" opacity="0.8" filter="url(#soft)"/>
</svg>`
