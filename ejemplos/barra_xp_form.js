/**
 * Barra de progreso de XP en un "server form" (@minecraft/server-ui).
 *
 * 1) mostrarActionForm(player)  -> barra de bloques con §color dentro de header/label.
 *                                  Estable en ActionFormData y ModalFormData.
 * 2) mostrarCustomForm(player)  -> barra "real": un slider DESHABILITADO cuyo valor es la XP.
 *                                  Requiere CustomForm (DDUI, beta) y se auto-actualiza
 *                                  mientras el form está abierto (ObservableNumber).
 *
 * Docs de referencia de este repo:
 *   referencia/ScriptAPI/server-ui/CustomForm.md
 *   referencia/ScriptAPI/server-ui/ActionFormData.md
 *   referencia/ScriptAPI/server-ui/ObservableNumber.md
 *   referencia/ScriptAPI/server-ui/SliderOptions.md  (disabled)
 *   referencia/ScriptAPI/server/Player.md            (level / xpEarnedAtCurrentLevel / totalXpNeededForNextLevel)
 */

import { system } from "@minecraft/server";
import { ActionFormData, CustomForm, ObservableNumber, ObservableString } from "@minecraft/server-ui";

/* ------------------------------------------------------------------ */
/* Datos de XP                                                         */
/* ------------------------------------------------------------------ */

/**
 * Progreso real dentro del nivel actual (0..1).
 * Las propiedades de Player pueden lanzar error, de ahí el try/catch.
 * @param {import("@minecraft/server").Player} player
 * @returns {{nivel:number, actual:number, total:number, ratio:number, porcentaje:number}}
 */
export function progresoXp(player) {
  try {
    const nivel = player.level ?? 0;
    const actual = player.xpEarnedAtCurrentLevel ?? 0;
    const total = Math.max(1, player.totalXpNeededForNextLevel ?? 1);
    const ratio = Math.min(1, Math.max(0, actual / total));
    return { nivel, actual, total, ratio, porcentaje: Math.floor(ratio * 100) };
  } catch {
    return { nivel: 0, actual: 0, total: 1, ratio: 0, porcentaje: 0 };
  }
}

/* ------------------------------------------------------------------ */
/* Barra de texto                                                      */
/* ------------------------------------------------------------------ */

/**
 * @param {number} ratio 0..1
 * @param {number} ancho celdas de la barra (10-30 queda bien en móvil)
 * @returns {string} p. ej. "§a████████§8░░░░░░░░§r"
 */
export function barra(ratio, ancho = 20) {
  const r = Math.min(1, Math.max(0, ratio));
  const llenos = Math.round(r * ancho);
  return `§a${"█".repeat(llenos)}§8${"░".repeat(ancho - llenos)}§r`;
}

/** Versión con degradado (verde -> amarillo -> rojo) según el % */
export function barraColor(ratio, ancho = 20) {
  const r = Math.min(1, Math.max(0, ratio));
  const llenos = Math.round(r * ancho);
  const color = r < 0.33 ? "§c" : r < 0.66 ? "§e" : "§a";
  return `${color}${"█".repeat(llenos)}§8${"░".repeat(ancho - llenos)}§r`;
}

/* ------------------------------------------------------------------ */
/* 1) ActionFormData — lo más compatible                               */
/* ------------------------------------------------------------------ */

/**
 * @param {import("@minecraft/server").Player} player
 */
export function mostrarActionForm(player) {
  const { nivel, actual, total, ratio, porcentaje } = progresoXp(player);

  const form = new ActionFormData()
    .title("§lProgreso de XP")
    .header(`§eNivel ${nivel}`)
    // label con la barra + cifras. Puedes poner varias líneas en un mismo label con "\n".
    .label(`${barra(ratio)}\n§f${actual}§7 / §f${total} XP   §7(${porcentaje}%)`)
    .divider()
    .button("Actualizar")  // selection 0
    .button("Cerrar");     // selection 1

  form.show(player).then((res) => {
    if (res.canceled) return;
    if (res.selection === 0) mostrarActionForm(player); // re-render con la XP nueva
  });
}

/* ------------------------------------------------------------------ */
/* 2) CustomForm (DDUI) — barra real y refresco en vivo                 */
/* ------------------------------------------------------------------ */

/**
 * @param {import("@minecraft/server").Player} player
 * @param {number} anchoBarra celdas de la barra de texto que acompaña al slider
 */
export function mostrarCustomForm(player, anchoBarra = 24) {
  const { nivel, total, ratio } = progresoXp(player);

  // Observables: el formulario ya abierto se repinta cuando cambian.
  const valorBarra = new ObservableNumber(Math.floor(ratio * total)); // 0 .. total
  const textoBarra = new ObservableString("");

  const pintarTexto = (x) => {
    const p = progresoXp(x);
    textoBarra.setData(`${barraColor(p.ratio, anchoBarra)}\n§f${p.actual}§7 / §f${p.total} XP   §7(${p.porcentaje}%)`);
    valorBarra.setData(Math.round(p.ratio * p.total));
  };
  pintarTexto(player);

  const form = new CustomForm(player, "§lProgreso de XP")
    .header(`§eNivel ${nivel}`)
    // El slider ES la barra: min 0, max = XP para subir de nivel, y disabled.
    .slider("§aXP", valorBarra, 0, total, { disabled: true, step: 1 })
    .label(textoBarra)
    .divider()
    .closeButton();

  // Refresco cada segundo mientras esté visible. Quita el intervalo si no lo quieres.
  const id = system.runInterval(() => {
    if (!form.isShowing()) {
      system.clearRun(id);
      return;
    }
    pintarTexto(player);
  }, 20);

  form.show().finally(() => system.clearRun(id));
}

/* ------------------------------------------------------------------ */
/* Demo: /scriptevent demo:xpbar                                         */
/* ------------------------------------------------------------------ */

system.afterEvents.scriptEventReceive.subscribe((ev) => {
  if (ev.id !== "demo:xpbar") return;

  const jugador = ev.sourceEntity;
  if (!jugador || jugador.typeId !== "minecraft:player") return;

  try {
    mostrarCustomForm(jugador);
  } catch {
    // Si CustomForm no está disponible (sin Beta APIs) caemos a ActionFormData.
    mostrarActionForm(jugador);
  }
});
