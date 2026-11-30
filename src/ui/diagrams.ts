import type { DiagramKey } from '../types';

export function renderDiagramSvg(key: DiagramKey): string {
  switch (key) {
    case 'pv_isobaric':
      return `<svg viewBox="0 0 260 150" class="thermo-svg" role="img" aria-label="Diagrama P-V proceso isobárico">
        <line x1="35" y1="15" x2="35" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <line x1="35" y1="125" x2="240" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <text x="18" y="25" fill="#e2e8f0" font-size="12" font-weight="bold">P</text>
        <text x="232" y="140" fill="#e2e8f0" font-size="12" font-weight="bold">V</text>
        <rect x="70" y="52" width="120" height="73" fill="rgba(56, 189, 248, 0.25)"/>
        <line x1="70" y1="52" x2="190" y2="52" stroke="#38bdf8" stroke-width="3"/>
        <polygon points="145,47 157,52 145,57" fill="#38bdf8"/>
        <circle cx="70" cy="52" r="4" fill="#facc15"/><text x="64" y="42" fill="#facc15" font-size="11">1</text>
        <circle cx="190" cy="52" r="4" fill="#facc15"/><text x="186" y="42" fill="#facc15" font-size="11">2</text>
        <text x="102" y="94" fill="#7dd3fc" font-size="12" font-weight="bold">W = P·ΔV</text>
        <text x="65" y="140" fill="#cbd5e1" font-size="11">V₁</text>
        <text x="185" y="140" fill="#cbd5e1" font-size="11">V₂</text>
      </svg>`;

    case 'pv_isothermal':
      return `<svg viewBox="0 0 260 150" class="thermo-svg" role="img" aria-label="Diagrama P-V isotérmico">
        <line x1="35" y1="15" x2="35" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <line x1="35" y1="125" x2="240" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <text x="18" y="25" fill="#e2e8f0" font-size="12" font-weight="bold">P</text>
        <text x="232" y="140" fill="#e2e8f0" font-size="12" font-weight="bold">V</text>
        <path d="M 65 32 Q 115 80 205 104 L 205 125 L 65 125 Z" fill="rgba(74, 222, 128, 0.2)"/>
        <path d="M 65 32 Q 115 80 205 104" fill="none" stroke="#4ade80" stroke-width="3"/>
        <circle cx="65" cy="32" r="4" fill="#facc15"/><text x="72" y="34" fill="#facc15" font-size="11">1 (T=cte)</text>
        <circle cx="205" cy="104" r="4" fill="#facc15"/><text x="200" y="96" fill="#facc15" font-size="11">2</text>
        <text x="105" y="116" fill="#86efac" font-size="11">PV = cte</text>
      </svg>`;

    case 'pv_adiabatic':
      return `<svg viewBox="0 0 260 150" class="thermo-svg" role="img" aria-label="Comparación isotérmica vs adiabática en P-V">
        <line x1="35" y1="15" x2="35" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <line x1="35" y1="125" x2="240" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <text x="18" y="25" fill="#e2e8f0" font-size="12" font-weight="bold">P</text>
        <text x="232" y="140" fill="#e2e8f0" font-size="12" font-weight="bold">V</text>
        <path d="M 65 32 Q 120 70 205 88" fill="none" stroke="#4ade80" stroke-width="2.5" stroke-dasharray="5,3"/>
        <path d="M 65 32 Q 110 88 205 112" fill="none" stroke="#fb923c" stroke-width="3"/>
        <circle cx="65" cy="32" r="4" fill="#facc15"/>
        <text x="135" y="65" fill="#4ade80" font-size="11">Isotérmica (PV=cte)</text>
        <text x="125" y="112" fill="#fb923c" font-size="11">Adiabática (PV^k=cte)</text>
      </svg>`;

    case 'ts_dome':
      return `<svg viewBox="0 0 260 150" class="thermo-svg" role="img" aria-label="Campana de saturación T-s">
        <line x1="35" y1="15" x2="35" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <line x1="35" y1="125" x2="240" y2="125" stroke="#94a3b8" stroke-width="2"/>
        <text x="18" y="25" fill="#e2e8f0" font-size="12" font-weight="bold">T</text>
        <text x="232" y="140" fill="#e2e8f0" font-size="12" font-weight="bold">s</text>
        <path d="M 60 120 Q 125 22 195 120" fill="rgba(56, 189, 248, 0.16)" stroke="#38bdf8" stroke-width="3"/>
        <circle cx="127" cy="46" r="4" fill="#f472b6"/>
        <text x="104" y="34" fill="#f472b6" font-size="10">Punto Crítico</text>
        <line x1="80" y1="86" x2="174" y2="86" stroke="#facc15" stroke-width="2"/>
        <text x="98" y="80" fill="#facc15" font-size="10">Mezcla (0 &lt; x &lt; 1)</text>
        <text x="42" y="75" fill="#93c5fd" font-size="9">Líq.</text>
        <text x="188" y="75" fill="#fca5a5" font-size="9">Vapor</text>
      </svg>`;

    case 'turbine':
      return `<svg viewBox="0 0 260 140" class="thermo-svg" role="img" aria-label="Esquema de turbina">
        <polygon points="75,45 185,22 185,112 75,89" fill="rgba(251, 146, 60, 0.25)" stroke="#fb9236" stroke-width="3"/>
        <line x1="30" y1="67" x2="75" y2="67" stroke="#38bdf8" stroke-width="3"/>
        <line x1="185" y1="67" x2="230" y2="67" stroke="#93c5fd" stroke-width="3"/>
        <line x1="130" y1="34" x2="130" y2="14" stroke="#facc15" stroke-width="3"/>
        <text x="26" y="56" fill="#38bdf8" font-size="11">1 (h₁, P₁ alta)</text>
        <text x="188" y="56" fill="#93c5fd" font-size="11">2 (h₂ baja)</text>
        <text x="138" y="22" fill="#facc15" font-size="11" font-weight="bold">Ẇ_T (sale)</text>
        <text x="104" y="72" fill="#fed7aa" font-size="12" font-weight="bold">TURBINA</text>
      </svg>`;

    case 'compressor':
      return `<svg viewBox="0 0 260 140" class="thermo-svg" role="img" aria-label="Esquema de compresor">
        <polygon points="75,22 185,45 185,89 75,112" fill="rgba(96, 165, 250, 0.25)" stroke="#60a5fa" stroke-width="3"/>
        <line x1="30" y1="67" x2="75" y2="67" stroke="#93c5fd" stroke-width="3"/>
        <line x1="185" y1="67" x2="230" y2="67" stroke="#f87171" stroke-width="3"/>
        <line x1="130" y1="12" x2="130" y2="34" stroke="#facc15" stroke-width="3"/>
        <text x="24" y="56" fill="#93c5fd" font-size="11">1 (P₁ baja)</text>
        <text x="188" y="56" fill="#fca5a5" font-size="11">2 (P₂ alta)</text>
        <text x="138" y="24" fill="#facc15" font-size="11" font-weight="bold">Ẇ_C (entra)</text>
        <text x="92" y="72" fill="#dbeafe" font-size="11" font-weight="bold">COMPRESOR</text>
      </svg>`;

    case 'pump':
      return `<svg viewBox="0 0 260 140" class="thermo-svg" role="img" aria-label="Esquema de bomba hidráulica">
        <circle cx="130" cy="72" r="32" fill="rgba(56, 189, 248, 0.22)" stroke="#38bdf8" stroke-width="3"/>
        <line x1="35" y1="72" x2="98" y2="72" stroke="#38bdf8" stroke-width="3"/>
        <line x1="162" y1="72" x2="225" y2="72" stroke="#60a5fa" stroke-width="3"/>
        <line x1="130" y1="18" x2="130" y2="40" stroke="#facc15" stroke-width="3"/>
        <text x="30" y="60" fill="#bae6fd" font-size="11">1 Líq. (P₁)</text>
        <text x="172" y="60" fill="#93c5fd" font-size="11">2 Líq. (P₂)</text>
        <text x="138" y="28" fill="#facc15" font-size="11">Ẇ_B = ṁ·v·ΔP</text>
        <text x="108" y="76" fill="#e0f2fe" font-size="11" font-weight="bold">BOMBA</text>
      </svg>`;

    case 'nozzle':
      return `<svg viewBox="0 0 260 140" class="thermo-svg" role="img" aria-label="Esquema de tobera">
        <polygon points="65,30 195,52 195,88 65,110" fill="rgba(52, 211, 153, 0.22)" stroke="#34d399" stroke-width="3"/>
        <line x1="25" y1="70" x2="65" y2="70" stroke="#94a3b8" stroke-width="3"/>
        <line x1="195" y1="70" x2="240" y2="70" stroke="#facc15" stroke-width="4"/>
        <polygon points="232,64 244,70 232,76" fill="#facc15"/>
        <text x="24" y="56" fill="#cbd5e1" font-size="11">V₁ ≈ 0, h₁</text>
        <text x="180" y="42" fill="#facc15" font-size="11" font-weight="bold">V₂ alta</text>
        <text x="98" y="74" fill="#a7f3d0" font-size="12" font-weight="bold">TOBERA</text>
      </svg>`;

    case 'throttle':
      return `<svg viewBox="0 0 260 140" class="thermo-svg" role="img" aria-label="Válvula de estrangulamiento">
        <line x1="30" y1="70" x2="230" y2="70" stroke="#94a3b8" stroke-width="10"/>
        <polygon points="112,48 148,92 148,48 112,92" fill="#f472b6" stroke="#fdf2f8" stroke-width="2"/>
        <text x="34" y="52" fill="#fca5a5" font-size="11">P₁ alta, h₁</text>
        <text x="166" y="52" fill="#93c5fd" font-size="11">P₂ baja, h₂ = h₁</text>
        <text x="72" y="118" fill="#f9a8d4" font-size="11">Proceso isentálpico (irreversible)</text>
      </svg>`;

    case 'carnot':
      return `<svg viewBox="0 0 260 150" class="thermo-svg" role="img" aria-label="Ciclo y máquina térmica de Carnot">
        <rect x="85" y="12" width="90" height="24" rx="4" fill="#dc2626"/>
        <text x="102" y="28" fill="#fff" font-size="11" font-weight="bold">Foco T_H</text>
        <circle cx="130" cy="75" r="22" fill="#1e293b" stroke="#facc15" stroke-width="3"/>
        <text x="120" y="79" fill="#facc15" font-size="12" font-weight="bold">MT</text>
        <line x1="130" y1="36" x2="130" y2="53" stroke="#f87171" stroke-width="3"/>
        <text x="138" y="48" fill="#fca5a5" font-size="10">Q_H</text>
        <line x1="152" y1="75" x2="215" y2="75" stroke="#facc15" stroke-width="3"/>
        <text x="162" y="68" fill="#fde047" font-size="11" font-weight="bold">W_neto</text>
        <line x1="130" y1="97" x2="130" y2="114" stroke="#60a5fa" stroke-width="3"/>
        <text x="138" y="108" fill="#93c5fd" font-size="10">Q_L</text>
        <rect x="85" y="114" width="90" height="24" rx="4" fill="#2563eb"/>
        <text x="103" y="130" fill="#fff" font-size="11" font-weight="bold">Foco T_L</text>
      </svg>`;
  }
}
