import type { NeedRepository, NewNeed, StoredNeed } from "../necesidades";

/** Doble del puerto NeedRepository en memoria: guarda las necesidades por proyecto. */
export class RepositorioEnMemoria implements NeedRepository {
  filas: (StoredNeed & { projectId: string })[] = [];
  private siguiente = 1;

  async list(projectId: string) {
    return this.filas.filter((f) => f.projectId === projectId);
  }

  async add(projectId: string, n: NewNeed) {
    const id = `00000000-0000-4000-8000-${String(this.siguiente++).padStart(12, "0")}`;
    this.filas.push({ ...n, id, projectId, accepted: n.accepted ?? true, status: "pendiente" });
    return id;
  }

  async setStatus(projectId: string, id: string, status: StoredNeed["status"]) {
    const fila = this.filas.find((f) => f.projectId === projectId && f.id === id);
    if (fila) fila.status = status;
    return Boolean(fila);
  }

  async remove(projectId: string, id: string) {
    const antes = this.filas.length;
    this.filas = this.filas.filter((f) => !(f.projectId === projectId && f.id === id));
    return this.filas.length < antes;
  }
}
