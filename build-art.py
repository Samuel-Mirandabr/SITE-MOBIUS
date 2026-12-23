from pathlib import Path
import math
s = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" fill="none">
<defs>
<linearGradient id="metal" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#777b79"/><stop offset=".18" stop-color="#343a39"/><stop offset=".45" stop-color="#141817"/><stop offset=".7" stop-color="#303634"/><stop offset="1" stop-color="#080a09"/></linearGradient>
<linearGradient id="seat" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffae5e"/><stop offset=".3" stop-color="#df762f"/><stop offset=".8" stop-color="#9d411c"/><stop offset="1" stop-color="#542810"/></linearGradient>
<radialGradient id="rubber"><stop offset=".68" stop-color="#171a19"/><stop offset=".76" stop-color="#080a09"/><stop offset=".88" stop-color="#272b29"/><stop offset=".96" stop-color="#131615"/><stop offset="1" stop-color="#353936"/></radialGradient>
<linearGradient id="battery" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#414744"/><stop offset=".3" stop-color="#202523"/><stop offset="1" stop-color="#0b0d0c"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<ellipse cx="455" cy="486" rx="392" ry="15" fill="#000" opacity=".7" filter="url(#blur)"/>
''']
def wheel(x,y):
    s.append(f'<g transform="translate({x} {y})">')
    s.append('<circle r="110" fill="url(#rubber)" stroke="#404440" stroke-width="1.5"/><circle r="88" fill="#131716" stroke="#5c625d" stroke-width="3"/><circle r="82" fill="#1b201e" stroke="#353b37" stroke-width="2"/>')
    for i in range(64):
        a=i*360/64
        s.append(f'<path d="M -3 -102 L 3 -106 L 7 -101" stroke="#454943" stroke-width="2.2" opacity=".75" transform="rotate({a})"/>')
    for i in range(32):
        a=i*360/32
        s.append(f'<path d="M 0 -82 L 11 -8" stroke="#656b65" stroke-width="1.2" opacity=".8" transform="rotate({a})"/>')
    s.append('<circle r="31" stroke="#747a73" stroke-width="6"/><circle r="24" stroke="#454b46" stroke-width="2"/>')
    for i in range(12):
        s.append(f'<circle cx="0" cy="-31" r="2.1" fill="#171b18" transform="rotate({i*30})"/>')
    s.append('<circle r="12" fill="url(#metal)" stroke="#71776f" stroke-width="2"/><circle r="4" fill="#969b90"/></g>')
wheel(164,369)
wheel(730,369)
s.append('''
<!-- rear mudguard and rack -->
<path d="M 63 324 Q 103 234 199 258 Q 228 266 247 288" stroke="#0c0e0d" stroke-width="13" stroke-linecap="round"/>
<path d="M 63 320 Q 103 230 199 254 Q 228 262 247 284" stroke="#424743" stroke-width="3"/>
<path d="M 76 279 L 229 279 L 246 300 M 92 280 L 164 369 M 220 279 L 164 369" stroke="#282e2a" stroke-width="7" stroke-linejoin="round"/>
<path d="M 77 275 L 229 275" stroke="#515650" stroke-width="3"/>
<!-- rear triangle -->
<g stroke-linecap="round" stroke-linejoin="round">
<path d="M 164 369 L 341 224 L 391 372 L 164 369" stroke="#080a09" stroke-width="20"/>
<path d="M 164 369 L 341 224 L 391 372 L 164 369" stroke="url(#metal)" stroke-width="14"/>
<path d="M 166 365 L 337 226" stroke="#62675e" stroke-width="2"/>
<!-- main frame -->
<path d="M 341 224 L 553 202 L 578 261 L 391 372 L 341 224" stroke="#090b0a" stroke-width="31"/>
<path d="M 341 224 L 553 202 L 578 261 L 391 372 L 341 224" stroke="url(#metal)" stroke-width="24"/>
<path d="M 347 215 L 546 194" stroke="#62695e" stroke-width="3"/>
<path d="M 393 357 L 563 249" stroke="#51594f" stroke-width="3"/>
<!-- battery housing -->
<path d="M 390 237 Q 391 226 403 222 L 535 211 L 550 242 L 423 324 Q 408 329 404 314 Z" fill="url(#battery)" stroke="#555b52" stroke-width="2"/>
<path d="M 405 240 L 523 227 L 530 239 L 425 307 Z" stroke="#363d36" stroke-width="2"/>
<path d="M 423 285 L 491 241" stroke="#62675d" stroke-width="1.5" opacity=".6"/>
<text x="439" y="268" transform="rotate(-31 439 268)" fill="#ed792d" font-family="Arial,sans-serif" font-style="italic" font-size="18" font-weight="bold">Mobius</text>
<!-- saddle post and saddle -->
<path d="M 341 225 L 325 178" stroke="#151917" stroke-width="13"/>
<path d="M 337 217 L 323 181" stroke="#656b61" stroke-width="3"/>
<path d="M 256 168 Q 272 157 303 160 L 361 167 Q 376 169 379 177 Q 377 185 364 186 L 281 184 Q 258 182 256 168Z" fill="url(#seat)" stroke="#7e411e" stroke-width="2"/>
<path d="M 264 168 Q 288 161 310 165 L 361 172" stroke="#ffc17c" stroke-width="2" opacity=".7"/>
<path d="M 274 180 Q 316 187 366 181" stroke="#703516" stroke-width="2"/>
<!-- suspension spring -->
<path d="M 270 291 L 319 248" stroke="#111512" stroke-width="12"/>
<path d="M 270 291 L 319 248" stroke="#8b8e80" stroke-width="3"/>
<path d="M 272 280 l 12 6 -4 -13 14 5 -5 -13 15 5 -5 -13 14 5 -4 -12 10 4" stroke="#555c50" stroke-width="4"/>
<!-- head tube and fork -->
<path d="M 553 201 L 578 260" stroke="#0b0d0c" stroke-width="26"/>
<path d="M 553 201 L 578 260" stroke="url(#metal)" stroke-width="19"/>
<path d="M 578 257 L 730 369" stroke="#101311" stroke-width="20"/>
<path d="M 578 257 L 730 369" stroke="url(#metal)" stroke-width="13"/>
<path d="M 586 258 L 686 333" stroke="#92998b" stroke-width="4"/>
<path d="M 630 290 L 723 359" stroke="#292f29" stroke-width="16"/>
<path d="M 634 291 L 720 355" stroke="#4b5248" stroke-width="3"/>
<!-- stem handlebars -->
<path d="M 552 201 L 539 158 L 575 135" stroke="#101411" stroke-width="13"/>
<path d="M 552 198 L 540 159 L 574 136" stroke="#51584c" stroke-width="4"/>
<path d="M 538 151 L 566 133 Q 580 124 592 130 L 622 139" stroke="#121612" stroke-width="10"/>
<path d="M 541 147 L 569 131 Q 580 126 592 132 L 614 138" stroke="#62695c" stroke-width="2"/>
<path d="M 600 133 L 627 141" stroke="#292e27" stroke-width="13"/>
<path d="M 589 135 Q 632 193 575 242" stroke="#343a32" stroke-width="2"/>
<!-- lamp -->
<path d="M 578 210 L 602 211" stroke="#242923" stroke-width="7"/>
<path d="M 601 198 Q 619 197 620 212 Q 619 224 603 224 L 597 218 L 597 204Z" fill="url(#metal)" stroke="#53594d" stroke-width="2"/>
<path d="M 616 202 Q 624 210 616 220" stroke="#e4c899" stroke-width="3"/>
<!-- front fender -->
<path d="M 631 309 Q 707 240 791 277 Q 819 289 835 315" stroke="#101310" stroke-width="13"/>
<path d="M 631 305 Q 707 236 791 273 Q 819 285 835 311" stroke="#42483f" stroke-width="3"/>
<!-- drivetrain -->
<path d="M 162 359 L 385 345 Q 416 350 417 373 Q 410 400 383 398 L 161 379Z" stroke="#0a0c0a" stroke-width="7"/>
<path d="M 163 359 L 386 347 M 162 379 L 383 396" stroke="#656958" stroke-width="2" stroke-dasharray="3 3"/>
<circle cx="391" cy="372" r="26" fill="url(#metal)" stroke="#626958" stroke-width="3"/>
<circle cx="391" cy="372" r="18" stroke="#444a40" stroke-width="3"/>
<path d="M 391 372 L 418 398" stroke="#73796a" stroke-width="7"/>
<path d="M 405 400 L 435 400" stroke="#171b16" stroke-width="9"/>
<circle cx="391" cy="372" r="5" fill="#929888"/>
<path d="M 365 380 L 350 446" stroke="#262c24" stroke-width="6"/>
</g>
</svg>''')
Path('public/bike.svg').write_text(''.join(s), encoding='utf-8')

# Color study for the second illustrative card.
variant = ''.join(s).replace('#777b79', '#84917c').replace('#343a39', '#43513e').replace('#141817', '#243024').replace('#303634', '#344431')
variant = variant.replace('#ffae5e', '#77766b').replace('#df762f', '#454840').replace('#9d411c', '#282b25').replace('#542810', '#171a16')
Path('public/bike-olive.svg').write_text(variant, encoding='utf-8')
