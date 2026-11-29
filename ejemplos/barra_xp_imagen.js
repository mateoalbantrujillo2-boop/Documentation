/**
 * Barra de XP REAL (no texto) en server forms.
 *
 * "Real" = imagen / píxeles, no caracteres.
 *
 * Hay exactamente 3 formas y solo una va dentro de un form:
 *
 *  A) CustomForm.image(src, pack)  -> barra de imagen DENTRO del form. (este archivo, opción A)
 *     Necesita un resource pack con las texturas: ver ejemplos/pack_xp_bar/
 *     Se cambia la textura con un ObservableString (0%, 5%, ... 100%).
 *
 *  B) Barra del HUD (bottom de la pantalla) con JSON UI + #exp_progress (opción B, abajo).
 *     Es la barra real de XP del juego: texturas vanilla experiencebarfull/empty + clip_ratio.
 *     No va dentro del form: el form es modal y el HUD sigue visible detrás.
 *
 *  C) progress_bar_renderer en JSON UI: mismo resultado que B, pero solo en pantallas propias.
 *
 * Fuera de CustomForm NO existe ningún primitivo de barra en los forms:
 * ActionFormData/ModalFormData solo aceptan texto, botones, sliders, dropdowns, toggles y textField.
 *
 * Refs:
 *   referencia/ScriptAPI/server-ui/CustomForm.md        (image)
 *   referencia/ScriptAPI/server-ui/ImageOptions.md      (width 0..1)
 *   referencia/ScriptAPI/server/Player.md               (level / xpEarnedAtCurrentLevel / totalXpNeededForNextLevel)
 *   referencia/ui/hud_screen.json                       (full_progress_bar + #exp_progress)
 *   referencia/jsonui/JSON UI DOCUMENTATION/Properties/sprite.md (clip_ratio / clip_direction)
 */

import { system } from "@minecraft/server";
import { CustomForm, ObservableString } from "@minecraft/server-ui";

/* ------------------------------------------------------------------ */
/* Progreso                                                            */
/* ------------------------------------------------------------------ */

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

/**
 * El pack trae texturas cada 5% (xpbar_0.png ... xpbar_100.png).
 * @param {number} ratio 0..1
 * @returns {{src: string, porcentaje: number}} porcentaje ya redondeado a múltiplos de 5
 */
export function texturaBarra(ratio) {
  const porcentaje = Math.min(100, Math.max(0, Math.round((ratio * 100) / 5) * 5));
  return { src: `textures/ui/xpbar_${porcentaje}`, porcentaje };
}

/* ------------------------------------------------------------------ */
/* A) Barra de imagen dentro de CustomForm                             */
/* ------------------------------------------------------------------ */

/**
 * @param {import("@minecraft/server").Player} player
 * @param {string} packId UUID raíz del resource pack (manifest.header.uuid)
 *                        o su nombre tal como aparece en el manifiesto.
 *                        Por defecto: el uuid de ejemplos/pack_xp_bar
 */
export function mostrarFormConBarraImagen(
  player,
  packId = "9095f655-c27f-4ea8-b607-32c16b2a5748",
) {
  const p = progresoXp(player);

  // ObservableString -> cambiar la textura repinta la imagen y el label sin reabrir el form.
  const textura = new ObservableString(texturaBarra(p.ratio).src);
  const datos = new ObservableString(`§f${p.actual}§7 / §f${p.total} XP   §7(${p.porcentaje}%)`);

  const form = new CustomForm(player, "§lProgreso de XP")
    .header(`§eNivel ${p.nivel}`)
    // width es relativo al ancho del form: 1 = 100%
    .image(textura, packId, { width: 1 })
    .label(datos)
    .spacer()
    .closeButton();

  const id = system.runInterval(() => {
    if (!form.isShowing()) {
      system.clearRun(id);
      return;
    }
    const q = progresoXp(player);
    textura.setData(texturaBarra(q.ratio).src);
    datos.setData(`§f${q.actual}§7 / §f${q.total} XP   §7(${q.porcentaje}%)`);
  }, 20);

  form.show().finally(() => system.clearRun(id));
}

/* ------------------------------------------------------------------ */
/* B) Barra real del HUD (imagen vanilla, sin pack propio)              */
/* ------------------------------------------------------------------ */

/*
 * Vanilla ya dibuja la barra de XP del jugador con:
 *
 *   hud_screen.json > full_progress_bar
 *     "type": "image",
 *     "texture": "textures/ui/experiencebarfull",
 *     "clip_direction": "left",
 *     "bindings": [{ "binding_name": "#exp_progress", "binding_name_override": "#clip_ratio",
 *                    "binding_type": "global" }]
 *
 * #exp_progress es global y lo actualiza el juego con la XP del jugador.
 * Para moverla/escalarla sin tocar el layout vanilla, en tu RP/ui/hud_screen.json:
 *
 *   {
 *     "namespace": "hud",
 *     "full_progress_bar": {
 *       "size": [ "120%", 4 ],          // ancho/alto de la barra
 *       "offset": [ 0, 30 ],            // subirla por encima del hotbar
 *       "clip_pixelperfect": true
 *     }
 *   }
 *
 * No se puede "meter" esa barra dentro de un form: los forms son pantallas nativas
 * (server_form.json) y no exponen slots de contenido arbitrario.
 */

/* ------------------------------------------------------------------ */
/* Demo: /scriptevent demo:xpbarimagen                                  */
/* ------------------------------------------------------------------ */

system.afterEvents.scriptEventReceive.subscribe((ev) => {
  if (ev.id !== "demo:xpbarimagen") return;

  const jugador = ev.sourceEntity;
  if (!jugador || jugador.typeId !== "minecraft:player") return;

  mostrarFormConBarraImagen(jugador);
});
