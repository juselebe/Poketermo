import type { TopicId } from '../types';

export interface FormulaEntry {
  title: string;
  equation: string;
  notes: string;
}

export interface FormulaSection {
  topic: TopicId;
  title: string;
  summary: string;
  items: FormulaEntry[];
}

export const THERMO_CONSTANTS: FormulaEntry[] = [
  {
    title: 'Constante universal de los gases',
    equation: 'R_u = 8.314 kJ/(kmol·K) = 8.314 kPa·m³/(kmol·K)',
    notes: 'Relación con la constante particular: R = R_u / M.',
  },
  {
    title: 'Constante del aire (gas ideal)',
    equation: 'R_aire = 0.287 kJ/(kg·K),  c_p = 1.005 kJ/(kg·K),  c_v = 0.718 kJ/(kg·K),  k = 1.4',
    notes: 'Válido cerca de temperatura ambiente (300 K).',
  },
  {
    title: 'Escala absoluta y conversiones clave',
    equation: 'T(K) = T(°C) + 273.15   |   1 kJ/kg = 1000 m²/s²   |   1 kPa·m³ = 1 kJ',
    notes: 'Siempre usar Kelvin en leyes de gases, entropía y eficiencia de Carnot.',
  },
];

export const FORMULA_SECTIONS: FormulaSection[] = [
  {
    topic: 'ley_cero_primera',
    title: 'Ley Cero y Primera Ley (Sistemas Cerrados)',
    summary: 'Conservación de energía en masa de control fija y convención de signos.',
    items: [
      {
        title: 'Primera Ley en sistema cerrado',
        equation: 'ΔE = Q − W   (con ΔU = Q − W si ΔEC = ΔEP = 0)',
        notes: 'Q > 0 si entra calor al sistema; W > 0 si el sistema realiza trabajo sobre el entorno.',
      },
      {
        title: 'Trabajo de frontera móvil',
        equation: 'W_b = ∫ P dV',
        notes: 'Isobárico: W_b = P(V₂ − V₁). Isocórico: W_b = 0.',
      },
      {
        title: 'Energía interna y entalpía (gas ideal)',
        equation: 'Δu = c_v·ΔT   |   Δh = c_p·ΔT   |   c_p − c_v = R   |   k = c_p / c_v',
        notes: 'Para gases ideales, u y h dependen únicamente de la temperatura.',
      },
      {
        title: 'Calor sensible (sólidos/líquidos)',
        equation: 'Q = m · c · ΔT',
        notes: 'Para sustancias incompresibles c_p ≈ c_v = c (agua líquida ≈ 4.18 kJ/(kg·K)).',
      },
    ],
  },
  {
    topic: 'gases_ideales_reales',
    title: 'Gases Ideales y Gases Reales',
    summary: 'Ecuaciones de estado, factor de compresibilidad y estados correspondientes.',
    items: [
      {
        title: 'Ecuación de gas ideal',
        equation: 'P·V = n·R_u·T = m·R·T   |   P·v = R·T',
        notes: 'Aproximación válida a bajas presiones (P_R ≪ 1) y altas temperaturas (T_R ≫ 1).',
      },
      {
        title: 'Factor de compresibilidad Z',
        equation: 'Z = (P·v) / (R·T) = v_real / v_ideal',
        notes: 'Z = 1 para gas ideal. Z < 1 dominan atracciones moleculares; Z > 1 domina el volumen molecular.',
      },
      {
        title: 'Propiedades reducidas',
        equation: 'P_R = P / P_cr   |   T_R = T / T_cr',
        notes: 'Principio de estados correspondientes: distintos gases a igual (P_R, T_R) tienen similar Z.',
      },
      {
        title: 'Ecuación de Van der Waals',
        equation: '(P + a / v²)(v − b) = R·T',
        notes: 'a corrige fuerzas de atracción intermolecular; b corrige el volumen excluido por las moléculas.',
      },
    ],
  },
  {
    topic: 'procesos_fases',
    title: 'Procesos Termodinámicos y Cambios de Fase',
    summary: 'Procesos politrópicos/adiabáticos, campana de saturación y calidad de vapor.',
    items: [
      {
        title: 'Proceso isotérmico (gas ideal)',
        equation: 'P₁V₁ = P₂V₂   |   W_b = m·R·T·ln(V₂ / V₁) = P₁V₁·ln(P₁ / P₂)',
        notes: 'Como ΔT = 0, ΔU = 0 y Q = W_b.',
      },
      {
        title: 'Proceso adiabático reversible (isentrópico)',
        equation: 'P·V^k = cte   |   T₂/T₁ = (V₁/V₂)^(k−1) = (P₂/P₁)^((k−1)/k)',
        notes: 'Q = 0, por lo que W = −ΔU = m·c_v·(T₁ − T₂) = (P₁V₁ − P₂V₂)/(k − 1).',
      },
      {
        title: 'Calidad (título) en mezcla líquido-vapor',
        equation: 'x = m_vapor / m_total   (0 ≤ x ≤ 1)',
        notes: 'Propiedad promedio: y = y_f + x · y_fg, donde y_fg = y_g − y_f (aplica a v, u, h, s).',
      },
    ],
  },
  {
    topic: 'flujo_estacionario',
    title: 'Volúmenes de Control: Flujo Estacionario',
    summary: 'Balance de masa y energía en turbinas, compresores, bombas, toberas y válvulas.',
    items: [
      {
        title: 'Balance general de energía (FE)',
        equation: 'q̇ − ẇ = ṁ · [(h₂ − h₁) + (V₂² − V₁²)/2 + g(z₂ − z₁)]',
        notes: 'Conservación de masa: ṁ = ρ·A·V = A·V / v = cte.',
      },
      {
        title: 'Turbina y Compresor (adiabáticos)',
        equation: 'Ẇ_T = ṁ(h₁ − h₂)   |   Ẇ_C,entrada = ṁ(h₂ − h₁)',
        notes: 'Eficiencia isentrópica: η_T = (h₁ − h₂)/(h₁ − h₂s),  η_C = (h₂s − h₁)/(h₂ − h₁).',
      },
      {
        title: 'Bomba (flujo incompresible)',
        equation: 'w_B ≈ v · (P₂ − P₁)   |   Ẇ_B = ṁ · v · (P₂ − P₁) / η_B',
        notes: 'El volumen específico v del líquido es muy pequeño (~0.001 m³/kg en agua), por eso requiere poco trabajo.',
      },
      {
        title: 'Tobera y Difusor',
        equation: 'V₂ = √(V₁² + 2(h₁ − h₂))   (si V₁ ≈ 0: V₂ = √(2000 · Δh[kJ/kg]))',
        notes: 'Tobera: acelera el fluido bajando P y h. Difusor: desacelera el fluido subiendo P y h.',
      },
      {
        title: 'Válvula de estrangulamiento e Intercambiador',
        equation: 'Estrangulamiento: h₁ = h₂ (proceso irreversible)   |   Intercambiador: ṁ₁(h₁e − h₁s) = ṁ₂(h₂s − h₂e)',
        notes: 'En estrangulamiento ΔP < 0, w = 0, q ≈ 0 y s₂ > s₁.',
      },
    ],
  },
  {
    topic: 'segunda_ley_entropia',
    title: 'Segunda Ley de la Termodinámica y Entropía',
    summary: 'Dirección de los procesos, reversibilidad y principio de incremento de entropía.',
    items: [
      {
        title: 'Definición y desigualdad de Clausius',
        equation: 'dS ≥ δQ / T   |   S_gen = ΔS_sistema + ΔS_entorno ≥ 0',
        notes: 'S_gen = 0 en proceso reversible; S_gen > 0 en proceso real (irreversible); S_gen < 0 es imposible.',
      },
      {
        title: 'Cambio de entropía de un depósito térmico',
        equation: 'ΔS_depósito = Q / T_depósito',
        notes: 'T siempre en Kelvin. Q positivo si entra calor al depósito, negativo si sale.',
      },
      {
        title: 'Cambio de entropía (gas ideal, calores constantes)',
        equation: 'Δs = c_v·ln(T₂/T₁) + R·ln(v₂/v₁) = c_p·ln(T₂/T₁) − R·ln(P₂/P₁)',
        notes: 'Si el proceso es adiabático y reversible (isentrópico), Δs = 0.',
      },
    ],
  },
  {
    topic: 'ciclos_maquinas',
    title: 'Ciclos de Potencia, Refrigeración y Carnot',
    summary: 'Máquinas térmicas, refrigeradores, bombas de calor y ciclos ideales.',
    items: [
      {
        title: 'Máquina térmica y límite de Carnot',
        equation: 'η_th = W_neto / Q_H = 1 − Q_L / Q_H   |   η_Carnot = 1 − T_L / T_H',
        notes: 'Temperaturas T_L y T_H obligatoriamente en Kelvin (K).',
      },
      {
        title: 'Refrigerador y Bomba de calor',
        equation: 'COP_R = Q_L / W_neto   |   COP_BC = Q_H / W_neto = COP_R + 1',
        notes: 'Máximo teórico (Carnot): COP_R,max = T_L/(T_H − T_L),  COP_BC,max = T_H/(T_H − T_L).',
      },
      {
        title: 'Ciclos ideales principales',
        equation: 'Rankine (vapor: bomba-caldera-turbina-condensador)  |  Brayton (gas)  |  Otto: η = 1 − 1/r^(k−1)',
        notes: 'r = V_max / V_min es la relación de compresión en el ciclo Otto; en Brayton r_p = P_2 / P_1.',
      },
    ],
  },
];
