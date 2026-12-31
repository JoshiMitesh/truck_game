# Himalayan Truck Drive

A small browser-based 3D driving prototype built with Three.js and Vite. World units are metres. The truck envelope is approximately 7 m long, 2.4 m wide and 3 m tall.

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173.

## Controls

- W / Arrow Up: throttle
- S / Arrow Down: brake
- A / Arrow Left: steer left
- D / Arrow Right: steer right
- C: cycle chase, front and low-wheel cameras

## Structure

- src/settings.js: all graphics and driving settings
- src/vehicle/truck.js: truck body and wheels
- src/world/: road, cliff, sky, lights, vegetation and dhaba
- src/effects/postprocessing.js: isolated post-processing entry point
- src/main.js: input, driving, cameras and render loop

This is a deliberately simple first milestone. Improve one subsystem at a time.
