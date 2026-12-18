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
5. After the last gift, a closing letter appears, with a photo taped to it.

Photos of the two of you are all over the room: in picture frames on the wall and as round ornaments on the tree. Tap any of them to see it up close, then flip through the rest. Once the gifts are out, the **Our photos** button moves the camera in for a closer look at the wall and the tree. On a phone, drag sideways to look along the wall.

It works on phones and computers: drag and tap with a finger or a mouse. The Enter key also moves through the opening steps. In the photo viewer, the arrow keys flip photos and Escape closes it.

## Make it yours

- **Words:** every name, message and photo caption is in [`js/content.js`](js/content.js).
- **Instant photo:** `assets/photo.jpg` is the picture that develops in the instant photo and is taped to the closing letter. A square picture works best. Without one, the instant photo shows a drawn winter scene instead.
- **Room photos:** the pictures in `assets/photos/` are listed under `photos` in `js/content.js`. The first four hang in frames on the wall, and every one becomes an ornament on the tree. To use a different picture, put it in `assets/photos/` and change its `src` and `caption`. Each `ornament` setting chooses what shows in the small round ornament: how far across and down the middle of the crop is, and how much of the photo it takes (each from 0 to 1). Keep photos around 1600 pixels on the long side so the page loads quickly.

## Run it

This is a static site with no build step. Three.js is included in `vendor/three`, so nothing loads from outside except the Google fonts.

- **GitHub Pages:** go to Settings → Pages, choose "Deploy from a branch," pick `main` and `/ (root)`, then save.
- **On your computer:** serve the folder with any local web server, for example `python3 -m http.server`, and open `http://localhost:8000`. Opening `index.html` directly from disk won't work, because browsers block JavaScript modules on `file://` pages.

## Coming next

The "send one back" side, where you wrap your own box: pick gifts, write on them, wrap and tape the box, tie the ribbon, sign the tag, and get a link and a QR code.

Three.js is MIT licensed; see `vendor/three/LICENSE`.
