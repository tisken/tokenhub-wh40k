# Token Action HUD WH40K RPG

[Token Action HUD](https://github.com/Larkinabout/fvtt-token-action-hud-core) para el sistema no oficial [WH40K RPG](https://github.com/JamesonRGrieve/wh40k-ttrpg-foundry-vtt) de Foundry VTT. Al seleccionar un token aparecen sus tiradas y acciones, sin abrir la ficha. En español y en inglés.

*[English below](#english)*

## Instalación

1. En Foundry, abre **Módulos complementarios > Instalar módulo**.
2. Pega esta dirección en **URL del manifiesto** y pulsa **Instalar**:

   ```
   https://raw.githubusercontent.com/tisken/tokenhub-wh40k/main/module.json
   ```

3. Acepta instalar también **Token Action HUD Core** y **socketlib**, que son necesarios.
4. Activa los tres módulos en tu mundo.

Necesita Foundry 14, WH40K RPG 0.5.1 y Token Action HUD Core 2.1.0, o versiones posteriores.

El idioma es el de Foundry. Para usar el español con Foundry en inglés, cámbialo en **Configurar ajustes > Token Action HUD WH40K RPG > Idioma**.

## Qué muestra

| Pestaña | Personajes y PNJ |
| --- | --- |
| Características | Tiradas de característica y, en Rogue Trader, de adquisición |
| Habilidades | Básicas, avanzadas y especialidades |
| Combate | Ataques, recarga, desencasquillar, campos de fuerza, esquivar y parar, iniciativa, acciones de combate y velocidad de movimiento |
| Poderes | Poderes psíquicos y de Navegante, rituales, órdenes, fenómenos psíquicos y peligros de la Disformidad |
| Inventario | Armas, armaduras, equipo, consumibles, munición y cibernética |
| Talentos y rasgos | Talentos, rasgos, mutaciones, trastornos y heridas críticas |
| Estados | Estados y efectos activos |
| Utilidades | Puntos de Destino y tiradas de miedo, acobardamiento y malignidad |

Las **naves** tienen armas, escudos de vacío, maniobras, acciones prolongadas, embestida y abordaje, impactos críticos y componentes. Los **vehículos** tienen armas, recarga y sus tiradas. Con **varios tokens** seleccionados se tira iniciativa y se ponen o quitan estados a todos a la vez.

## Clics

| Clic | Efecto |
| --- | --- |
| Izquierdo | Tira o usa. En el inventario, equipa, guarda o consume |
| Derecho | Abre la ficha del objeto |
| Alt + izquierdo | Muestra el objeto en el chat |
| Mayús + izquierdo | En un arma o poder psíquico de un personaje, tira el daño. En un campo de fuerza, lo desactiva. En la iniciativa, la vuelve a tirar |

Las acciones de combate gastan su coste, igual que Mayús + clic en la ficha.

## Problemas

Abre una [incidencia](https://github.com/tisken/tokenhub-wh40k/issues) con las versiones de Foundry y del sistema, y con el error que salga en la consola (F12).

---

## English

Token Action HUD for the unofficial WH40K RPG system: select a token and its rolls and actions appear, without opening the sheet.

**Install:** in **Add-on Modules > Install Module**, paste `https://raw.githubusercontent.com/tisken/tokenhub-wh40k/main/module.json` into **Manifest URL**. Token Action HUD Core and socketlib are required. Needs Foundry 14, WH40K RPG 0.5.1 and Token Action HUD Core 2.1.0, or later.

**Clicks:** left-click rolls or uses, and equips or consumes in the inventory. Right-click opens the item. Alt + click shows it in chat. Shift + click on a character's weapon or psychic power rolls damage, on a force field deactivates it, and on initiative rolls it again. Combat actions spend their cost, as Shift + click does on the sheet.

**Language:** follows Foundry, or choose English or Spanish in the module settings.

## Licencia / License

[MIT](LICENSE). Este módulo no incluye texto ni arte de los manuales. No es oficial ni está respaldado por Games Workshop. / This module contains no text or art from the rulebooks. It is unofficial and not endorsed by Games Workshop.
