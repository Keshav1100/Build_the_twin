# Build The Twin staff UI for Figma

The ZIP contains nine desktop screens from the staff portal draft. The captures show the demo with synthetic cases.

## Import as editable Figma frames

1. Extract the ZIP and open a Figma Design file in the desktop app.
2. Choose **Plugins → Development → Import plugin from manifest**.
3. Select `plugin/manifest.json` and run **Build The Twin Staff UI Import**.
4. Figma creates a page named **Staff portal** with the nine editable frames. Use **Save local copy** in Figma if you need a native .fig file.

The importer creates editable text, rectangles and vector icons. It uses the supplied logo as an image layer. The frames represent static states, with fixed positions and no prototype links. Use the PNGs in `previews/` for an exact visual reference or drag them directly onto the Figma canvas.

## Screens

1. Maker case queue
2. Maker findings and checks
3. Checker case queue
4. Checker decision
5. Identity review
6. Resolve a possible match
7. Audit history
8. Read-only case history
9. Branch workload
