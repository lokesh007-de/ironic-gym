# IronIc Gym — 3D Website

A single-page 3D gym website built with plain HTML, CSS and JavaScript (no build step).

## Highlights
- Live 3D chrome dumbbell in the hero, rendered with Three.js
- 3D navbar and CSS-3D cards that tilt with the pointer
- Sections: Hero, About, Services, Products, Features, Testimonials, Gallery, FAQ, Contact
- Login / Signup, user dashboard, shopping cart, demo checkout, notifications, search, live chat bot, dark/light mode
- Fully responsive, with reduced-motion support

## Run locally
```bash
python3 -m http.server 3000
```
Then open http://localhost:3000

## Notes
- Accounts, cart and notifications are stored in the browser's localStorage (demo only).
- The payment step is a demo: it validates card details but does not charge anything.
- Demo test card: `4242 4242 4242 4242`, any future expiry, any 3-digit CVC.
