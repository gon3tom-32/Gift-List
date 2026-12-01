# Tap a gift picture to see it larger

**What:** gift pictures on cards are cropped squares, and the one on the gift page is small. Tapping either opens the whole picture full screen, with the gift's name under it, so you can tell which gift it is. Tap anywhere, press Escape or use the Close button to go back. Tapping the rest of a card still opens the gift.

**How:** `GiftPhoto` takes an optional `zoomName`; when set, the picture is a button that opens `PhotoViewer` (a `<dialog>` shown with `showModal`, so it stacks above the gift sheet and Escape closes only the viewer). It reuses the signed URL already loaded for the thumbnail.

**Code:** `src/components/GiftPhoto.tsx`, `src/components/PhotoViewer.tsx`, used in `src/components/Cards.tsx` and `src/sheets/GiftSheet.tsx`. Styles at the end of `src/styles.css` (`.photo-zoom`, `.photo-viewer`).

**Pitfalls:** the picture button sits above the card's "stretched" open button (z-index), so keep it above if the card layout changes. Pictures are resized to 1200 px wide at upload, so that is the largest size shown. Gifts with no picture show the "add a picture" prompt and have no viewer.
