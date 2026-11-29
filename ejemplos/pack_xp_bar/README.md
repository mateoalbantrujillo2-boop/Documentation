# Pack de texturas: barra de XP cada 5%

Texturas listas para `CustomForm.image()` (barra de imagen real dentro de un form)
o para JSON UI propio.

```
pack_xp_bar/
└── RP/
    ├── manifest.json
    └── textures/
        └── ui/
            ├── xpbar_0.png
            ├── xpbar_5.png
            ├── ...            (cada 5%)
            └── xpbar_100.png
```

- 512×32 px, marco negro, fondo gris y relleno con color según el %:
  verde ≥ 66%, amarillo 33–65%, rojo < 33%.
- Se estiran sin problema: en JSON UI usa `tiled: false` (por defecto).

## Uso con ScriptAPI

```js
import { texturaBarra } from "./barra_xp_imagen.js";

const { src } = texturaBarra(0.42);      // -> "textures/ui/xpbar_40"
form.image(src, "9095f655-c27f-4ea8-b607-32c16b2a5748", { width: 1 });
```

El segundo argumento de `image()` es el **pack** que contiene la textura
(`imagePackId`), y la ruta va **sin** `textures/`… no: va con la ruta completa
dentro del pack, sin extensión: `textures/ui/xpbar_40`.

## Uso en JSON UI propio

```json
"xp_bar_fill": {
  "type": "image",
  "texture": "textures/ui/xpbar_40",
  "size": [ "100%", 8 ],
  "clip_direction": "left",
  "clip_ratio": 0.4
}
```

## Regenerar las texturas

```bash
python3 -c "from PIL import Image"
# script en ejemplos/pack_xp_bar/generar_texturas.py
python3 ejemplos/pack_xp_bar/generar_texturas.py
```
