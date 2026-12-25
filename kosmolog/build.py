"""Builds index.html from src/. Run: python3 build.py"""
import pathlib
R=pathlib.Path(__file__).parent;r=lambda n:(R/'src'/n).read_text()
head='''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#04060b">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Kosmolog">
<meta name="description" content="Kosmolog puts your own astrophotos at their real place in the universe: a 3D map, a plan for tonight that fits your telescope, and the sky above you.">
<meta property="og:title" content="Kosmolog">
<meta property="og:image" content="https://maxerial-thorsten.github.io/astroraef/kosmolog/icon-512.png">
<meta property="og:description" content="Your own astrophotos, each at its real place in the universe.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-48.png?v=55" sizes="48x48">
<link rel="apple-touch-icon" href="apple-touch-icon.png?v=55">
<title>Kosmolog</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
'''
js='\n'.join(r(n) for n in ['catalog.js','stars.js','core.js','astro.js','map.js','sky.js','app.js'])
(R/'index.html').write_text(head+r('style.css')+'</style>\n</head>\n<body>\n'+r('body.html').replace('/*BOOT*/',r('boot.js'))+'''
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>
<script>
(()=>{
'''+js+'''
})();
</script>
</body>
</html>
''')
