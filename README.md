# Christmas in a Box

A 3D Christmas gift you open in the browser. It's Christmas Eve, and a wrapped box is waiting on a small wooden table.

1. Pull the bow to untie the ribbon.
2. Push the lid up to open it.
3. The box unfolds like a paper flower, and the gifts settle onto the table.
4. Pick up each gift and play with it. Each one ends with a handwritten note:
   - **Snow globe:** shake it.
   - **Music box:** turn the crank.
   - **Instant photo:** shake it until it develops.
   - **Rocket the plush tarantula:** give him a squeeze.
   - **Cocoa mug:** stir it, then drop in marshmallows.
5. After the last gift, a closing letter appears.

It works on phones and computers: drag and tap with a finger or a mouse. The Enter key also moves through the opening steps.

## Make it yours

- **Words:** every name and message is in [`js/content.js`](js/content.js).
- **Photo:** add a picture named `assets/photo.jpg` and it appears in the instant photo. Without one, the photo shows a drawn winter scene instead.

## Run it

This is a static site with no build step. Three.js is included in `vendor/three`, so nothing loads from outside except the Google fonts.

- **GitHub Pages:** go to Settings → Pages, choose "Deploy from a branch," pick `main` and `/ (root)`, then save.
- **On your computer:** serve the folder with any local web server, for example `python3 -m http.server`, and open `http://localhost:8000`. Opening `index.html` directly from disk won't work, because browsers block JavaScript modules on `file://` pages.

## Coming next

The "send one back" side, where you wrap your own box: pick gifts, write on them, wrap and tape the box, tie the ribbon, sign the tag, and get a link and a QR code.

Three.js is MIT licensed; see `vendor/three/LICENSE`.
