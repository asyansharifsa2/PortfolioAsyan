// Minimal custom cursor for standalone gallery pages
(function(){
  // Langsung hentikan script jika perangkat berbasis sentuh / tidak ada hover (HP/Tablet)
  if (window.matchMedia("(hover: none)").matches) {
    return;
  }

  const INTERACTIVE_SEL = "a, button, input, textarea, select, [role='button'], .btn-flat, .proj-cat-card, .gal-item, .toolbar-close";

  // Insert style for circle
  const style = document.createElement('style');
  style.textContent = `
    #Circle {
      position: fixed;
      top: 0;
      left: 0;
      width: 12px;
      height: 12px;
      background-color: #000;
      border: 5px solid #000;
      border-radius: 50%;
      pointer-events: none;
      z-index: 9999;
      transform: translate(0px, 0px);
      margin-left: -6px;
      margin-top: -6px;
      will-change: transform;
      transition: width .18s .18s, height .18s .18s, background-color .2s, border-color .2s;
    }
    #Circle.hover-interactive {
      width: 26px;
      height: 26px;
      background-color: #fff;
      border-color: #000;
    }
    #Circle::after {
      content: "Click!!";
      position: absolute;
      top: -28px;
      left: 20px;
      opacity: 0;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 1px;
      text-transform: lowercase;
      color: black;
      white-space: nowrap;
      padding: 6px 10px;
      background: #fff;
      border-radius: 99px;
      box-shadow: 0 1px 6px rgba(0,0,0,.12);
      transform: translateY(6px) rotate(-6deg) scale(.9);
      transition: opacity .2s, transform .2s;
      pointer-events: none;
    }
    #Circle.hover-interactive::after {
      opacity: 1;
      transform: translateY(0) rotate(-6deg) scale(1);
    }
  `;
  document.head.appendChild(style);

  // Create circle element
  let circle = document.getElementById('Circle');
  if (!circle) {
    circle = document.createElement('div');
    circle.id = 'Circle';
    document.body.appendChild(circle);
  }

  let mouseX = window.innerWidth/2, mouseY = window.innerHeight/2;
  let circleX = mouseX, circleY = mouseY;
  const LERP_SPEED = 0.12;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
  }, { passive: true });

  function tick(){
    circleX += (mouseX - circleX) * LERP_SPEED;
    circleY += (mouseY - circleY) * LERP_SPEED;
    circle.style.transform = `translate(${circleX}px, ${circleY}px)`;
    requestAnimationFrame(tick);
  }
  tick();

  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest(INTERACTIVE_SEL);
    if (target) circle.classList.add('hover-interactive');
  }, { passive: true });
  document.addEventListener('mouseout', (e) => {
    const target = e.target.closest(INTERACTIVE_SEL);
    if (target) circle.classList.remove('hover-interactive');
  }, { passive: true });
})();
