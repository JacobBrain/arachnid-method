/* ============================================
   The AW Method — Connections & Animation
   Pulse mode: a soft light glides along each
   connection line, showing directional flow.
   ============================================ */

const SVG_NS = 'http://www.w3.org/2000/svg';

document.addEventListener('DOMContentLoaded', () => {
    const svg    = document.getElementById('svgLayer');
    const visual = document.getElementById('methodVisual');
    const stages = document.querySelectorAll('.stage');
    const ce     = document.getElementById('clientExpertise');
    const vBar   = document.getElementById('visibilityBar');

    /* ---- Entrance stagger ---- */
    stages.forEach((el, i) => {
        setTimeout(() => {
            el.style.animation = 'slideUp 0.5s cubic-bezier(0.22,1,0.36,1) forwards';
        }, 220 + i * 90);
    });
    setTimeout(() => {
        ce.style.animation = 'slideUp 0.5s cubic-bezier(0.22,1,0.36,1) forwards';
    }, 1050);
    setTimeout(() => {
        vBar.style.animation = 'fadeIn 0.5s ease forwards';
    }, 1200);

    /* ---- Position CE under Growth Model ---- */
    function positionCE() {
        const vr  = visual.getBoundingClientRect();
        const gmR = stages[2].getBoundingClientRect();
        const ceR = ce.getBoundingClientRect();
        ce.style.marginLeft = (gmR.left + gmR.width / 2 - vr.left - ceR.width / 2) + 'px';
    }

    /* ---- Initial draw ---- */
    setTimeout(() => { positionCE(); drawAll(false); }, 1100);
    window.addEventListener('resize', debounce(() => { positionCE(); drawAll(true); }, 200));

    /* ================================================
       DRAW ALL CONNECTIONS
       ================================================ */
    function drawAll(instant) {
        svg.querySelectorAll('.dyn').forEach(el => el.remove());

        const vr  = visual.getBoundingClientRect();
        const pos = el => {
            const r = el.getBoundingClientRect();
            return {
                cx: r.left + r.width / 2 - vr.left,
                cy: r.top  + r.height / 2 - vr.top,
                top: r.top - vr.top,
                bottom: r.bottom - vr.top,
                left: r.left - vr.left,
                right: r.right - vr.left
            };
        };

        const s   = Array.from(stages).map(pos);
        const ceP = pos(ce);

        for (let i = 0; i < s.length - 1; i++) {
            const d = `M${s[i].right + 3} ${s[i].cy} L${s[i+1].left - 3} ${s[i].cy}`;
            draw('forward', d, `fwd-${i}`, instant, 80 + i * 70);
        }

        draw('feedback', feedbackPath(s[5], s[2], 68, 14), 'fb-0', instant, 650);
        draw('feedback', feedbackPath(s[5], s[3], 36, 14), 'fb-1', instant, 820);
        draw('ce', cePath(ceP, s[1], 14), 'ce-0', instant, 1000);
        draw('ce', cePath(ceP, s[3], 14), 'ce-1', instant, 1120);
    }

    /* ================================================
       DRAW A SINGLE CONNECTION + PULSE
       ================================================ */
    function draw(type, d, id, instant, delay) {
        const fwd = type === 'forward';

        const base = makePath(d, {
            id, class: 'dyn',
            stroke:           fwd ? '#0C1B32' : '#ADAEBA',
            'stroke-width':   fwd ? 1.5 : 1.3,
            'stroke-opacity': fwd ? 0.18 : 0.4,
            'stroke-dasharray': fwd ? 'none' : (type === 'feedback' ? '5 3.5' : '4 3'),
            fill: 'none',
            'stroke-linecap': 'round',
            'marker-end': fwd ? 'url(#arrow-fwd)' : 'url(#arrow-fb)'
        });
        svg.appendChild(base);

        if (instant) {
            addPulse(base, type);
            return;
        }

        /* Draw-in */
        const len = base.getTotalLength();
        if (fwd) base.style.strokeDasharray = String(len);
        base.style.strokeDashoffset = String(len);

        const dur = fwd ? 0.4 : (type === 'feedback' ? 0.7 : 0.5);

        setTimeout(() => {
            base.style.transition = `stroke-dashoffset ${dur}s ease-out`;
            base.style.strokeDashoffset = '0';

            setTimeout(() => {
                base.style.transition = 'none';
                if (fwd) base.style.strokeDasharray = 'none';
                base.style.removeProperty('stroke-dashoffset');
                addPulse(base, type);
            }, dur * 1000 + 60);
        }, delay);
    }

    /* ================================================
       PULSE ANIMATION
       A brighter segment glides along the path.
       ================================================ */
    function addPulse(base, type) {
        const len = base.getTotalLength();
        const pulseLen = Math.max(10, len * 0.18);
        const fwd = type === 'forward';

        const pulse = base.cloneNode(false);
        pulse.removeAttribute('id');
        pulse.removeAttribute('marker-end');
        pulse.setAttribute('class', 'dyn');
        pulse.setAttribute('stroke', fwd ? '#8C2433' : '#ADAEBA');
        pulse.setAttribute('stroke-opacity', fwd ? '0.32' : '0.5');
        pulse.setAttribute('stroke-width', fwd ? '2.5' : '2');
        pulse.setAttribute('stroke-linecap', 'round');
        pulse.setAttribute('stroke-dasharray', `${pulseLen} ${len + pulseLen}`);

        svg.appendChild(pulse);

        const duration = fwd ? 3000 : (type === 'feedback' ? 5000 : 4000);

        pulse.animate(
            [
                { strokeDashoffset: String(pulseLen) },
                { strokeDashoffset: String(-(len + pulseLen)) }
            ],
            { duration, iterations: Infinity, easing: 'linear' }
        );
    }

    /* ================================================
       PATH BUILDERS
       ================================================ */
    function feedbackPath(from, to, heightAbove, r) {
        const x1 = from.cx, y1 = from.top;
        const x2 = to.cx,   y2 = to.top;
        const arcY = Math.min(y1, y2) - heightAbove;
        const cr = Math.min(r, Math.abs(x1 - x2) / 2, (y1 - arcY) / 2, (y2 - arcY) / 2);

        return [
            `M ${x1} ${y1}`,
            `L ${x1} ${arcY + cr}`,
            `Q ${x1} ${arcY}, ${x1 - cr} ${arcY}`,
            `L ${x2 + cr} ${arcY}`,
            `Q ${x2} ${arcY}, ${x2} ${arcY + cr}`,
            `L ${x2} ${y2}`
        ].join(' ');
    }

    function cePath(from, to, r) {
        const x1 = from.cx, y1 = from.top;
        const x2 = to.cx,   y2 = to.bottom;
        const dx = Math.abs(x1 - x2);

        if (dx < 15) return `M ${x1} ${y1} L ${x2} ${y2}`;

        const midY = y2 + (y1 - y2) * 0.4;
        const goLeft = x2 < x1;
        const cr = Math.min(r, dx / 2, (y1 - midY) / 2, (midY - y2) / 2);

        return [
            `M ${x1} ${y1}`,
            `L ${x1} ${midY + cr}`,
            `Q ${x1} ${midY}, ${x1 + (goLeft ? -cr : cr)} ${midY}`,
            `L ${x2 + (goLeft ? cr : -cr)} ${midY}`,
            `Q ${x2} ${midY}, ${x2} ${midY - cr}`,
            `L ${x2} ${y2}`
        ].join(' ');
    }

    /* ================================================
       HELPERS
       ================================================ */
    function makePath(d, attrs) {
        const el = document.createElementNS(SVG_NS, 'path');
        el.setAttribute('d', d);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
        return el;
    }

    function debounce(fn, ms) {
        let t;
        return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
    }
});
