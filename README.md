# TizenTube Parental
Experimental modification of [reisxd/TizenTube](https://github.com/reisxd/TizenTube) 1.15.2 (f99945a), modified 2026-12-30. GPL-3.0-only.

Open TizenTube settings immediately after installing to create a four-digit PIN. Use left/right and OK. Back erases a digit or cancels. The PIN protects settings only. Clearing site storage resets it. Requires Web Crypto. Shorts filtering depends on YouTube metadata and may miss videos. The original app and other clients remain unrestricted. DIAL is omitted. Untested on hardware.

Source and original notices are in source/. From source/ run sh build-parental.sh and node prepare-preview.mjs to reproduce the preview in dist/preview/.
