# Barra de XP en JSON UI (sin DDUI)

Respuesta corta: **sí, en JSON UI se puede hacer una barra real sin `CustomForm`, pero
no "partiendo strings" ni por un canal de texto desde scripts**. Se hace por dos vías:

| Vía | Cómo | ¿Sirve dentro de un form? |
|---|---|---|
| **Geometría** (recomendada) | `size: ["100% * #exp_progress", ...]` en un panel/imagen que crece | No (HUD / pantallas propias) |
| **Recorte** (`clip_ratio`) | textura fija + `#clip_ratio` (lo que hace el juego) | No |
| Texto con glifos | `texture` + `font_type` propio, o `%.ns` sobre un string | Solo en labels, y muy limitado |

## Por qué "partir strings" no funciona

La doc en `referencia/jsonui/General/Introduction/string_formatting.md` solo permite:

- `%.ns` → recorta a los primeros *n bytes*
- `%0ns` → devuelve el string completo o `0` según su longitud
- `%n.xs`, `%-n.xs`, `%ns`, `%-ns` → relleno con espacios

**No hay** `split`, `substr`, `length`, `charAt`, `replace` ni bucles.
Y `variables.requires` no acepta `#bindings`
(`referencia/jsonui/JSON UI DOCUMENTATION/Properties Additional Information/variables_property.md`),
así que no se pueden generar `n` glifos de forma condicional a partir de un número.

## Por qué no hay canal de texto script → JSON UI

Las bindings `#...` las rellena el motor con datos del juego. En `referencia/ScriptAPI/server-ui/`
solo existe `UIRawMessage` (texto interpolado) y en `referencia/ScriptAPI/server/` no hay ninguna
API para escribir bindings de JSON UI. `ScreenDisplay.setActionBar(...)` pinta en un chat/overlay,
no alimenta una binding. Así que lo más cercano a "canal de texto" es
`type: label` con `text: "#alguna_binding_de_string"` — y las de string son de
título/cuerpo/hover, no un string que puedas componer.

## Lo que sí es nativo y gratis: `#exp_progress`

`referencia/ui/hud_screen.json` ya define:

```json
"full_progress_bar": {
  "type": "image",
  "texture": "textures/ui/experiencebarfull",
  "clip_direction": "left",
  "bindings": [{ "binding_name": "#exp_progress",
                 "binding_name_override": "#clip_ratio",
                 "binding_type": "global" }]
}
```

Es una binding global con la XP del jugador (0..1), la escribe el motor y **no hace falta script**.
La consumes en cualquier elemento del HUD. Esto es exactamente "barra real" sin DDUI.

## Archivos

- `barra_xp_hud.json` — dos ejemplos sobre el namespace `hud`:
  - `full_progress_bar`: agrandar la barra vanilla (recorte).
  - `xp_bar_vector`: **barra nueva** dibujada con `size: ["100% * #exp_progress", "100%"]`
    (geometría, no clip) encima del hotbar.

## Instalación

1. Copia el JSON en `RP/ui/` (ej. `RP/ui/hud_screen.json` o uno propio + `_ui_defs.json`).
2. Para superponer un control nuevo al HUD, el dueño del archivo manda: en el namespace `hud`
   se sobreescribe el elemento existente, y para añadir uno propio se inyecta en
   `hud.root_panel`/`hud.hud_content` con `"controls": [...]`.
3. Las bindings `#exp_progress` funcionan sin Beta APIs.

## Limitación honesta

Nada de esto aparece **dentro** de un `server form`: `server_form.json` es una pantalla nativa
cerrada. Un form modal además tapa el HUD. Para una barra visible junto al form, la única vía
es `CustomForm.image()` (DDUI, `ejemplos/barra_xp_imagen.js`).
