/**
 * Vistas de las necesidades (RF-06): por departamento, por localización y por jornada de rodaje.
 * Funciones puras: no saben de dónde salen las necesidades (un ejemplo o un proyecto guardado),
 * solo de su escena, su departamento y si ya se tiene.
 */

export interface GroupableNeed {
  sceneId: string;
  category: string;
  obtained: boolean;
}

export interface NeedsProgress {
  obtained: number;
  total: number;
}

export interface NeedGroup<K, T> extends NeedsProgress {
  key: K;
  items: T[];
}

export function needsProgress(needs: readonly GroupableNeed[]): NeedsProgress {
  return { obtained: needs.filter((n) => n.obtained).length, total: needs.length };
}

/** Agrupa respetando el orden de las claves; las claves sin necesidades no salen. */
function group<K, T extends GroupableNeed>(needs: readonly T[], keys: readonly K[], keyOf: (n: T) => K | undefined) {
  const groups: NeedGroup<K, T>[] = [];
  for (const key of keys) {
    const items = needs.filter((n) => keyOf(n) === key);
    if (items.length) groups.push({ key, items, ...needsProgress(items) });
  }
  return groups;
}

/** Por departamento, en el orden dado. Los que no estén en él van al final, por nombre. */
export function needsByCategory<T extends GroupableNeed>(needs: readonly T[], order: readonly string[]) {
  const others = [...new Set(needs.map((n) => n.category))].filter((c) => !order.includes(c)).sort();
  return group(needs, [...order, ...others], (n) => n.category);
}

/** Por sitio real, en el orden en que aparece en el guion. */
export function needsByLocation<T extends GroupableNeed>(
  needs: readonly T[],
  scenes: readonly { id: string; place: string }[],
) {
  const placeOf = new Map(scenes.map((s) => [s.id, s.place]));
  return group(needs, [...new Set(scenes.map((s) => s.place))], (n) => placeOf.get(n.sceneId));
}

/** Por jornada: lo que tiene que estar en el set cada día de rodaje. */
export function needsByDay<T extends GroupableNeed>(
  needs: readonly T[],
  schedule: readonly { number: number; sceneIds: readonly string[] }[],
) {
  const dayOf = new Map(schedule.flatMap((d) => d.sceneIds.map((id) => [id, d.number] as const)));
  return group(
    needs,
    schedule.map((d) => d.number),
    (n) => dayOf.get(n.sceneId),
  );
}
