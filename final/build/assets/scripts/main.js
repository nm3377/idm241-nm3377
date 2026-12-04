const wrappers = [...document.querySelectorAll('.action-wrapper')];
const byName = Object.fromEntries(wrappers.map(wrapper => [wrapper.dataset.action, wrapper]));

const animationTimers = new WeakMap();
const panelTimers = new WeakMap();
const resetTimers = new WeakMap();

const videoUrl = 'https://www.youtube.com/watch?v=NyPf5ipLFkU';

let activeName = null;

const duration = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500;


/* --------------------------------
   BUTTON ANIMATIONS
-------------------------------- */

function animateButton(wrapper, turningOn) {
    const button = wrapper.querySelector('.action-button');

    clearTimeout(animationTimers.get(button));

    button.classList.remove('pop-on', 'pop-off', 'flash');

    void button.offsetWidth;

    button.classList.add(
        turningOn ? 'pop-on' : 'pop-off',
        'flash'
    );

    animationTimers.set(button, setTimeout(() => {
        button.classList.remove('pop-on', 'pop-off', 'flash');
    }, duration()));
}


/* --------------------------------
   RESET SUBMENU PANELS
-------------------------------- */

function resetPanels(wrapper) {
    wrapper.querySelectorAll('.option-selected').forEach(button => {
        button.classList.remove('option-selected');
    });

    wrapper.querySelectorAll('.menu-panel').forEach(panel => {
        panel.classList.remove('panel-enter', 'panel-exit');

        panel.inert = false;
        panel.hidden = panel.dataset.panel !== 'root';
    });
}


/* --------------------------------
   OPEN / CLOSE MENU
-------------------------------- */

function setOpen(wrapper, open, animate = true) {
    const button = wrapper.querySelector('.action-button');
    const menu = wrapper.querySelector('.action-menu');

    clearTimeout(resetTimers.get(wrapper));
    clearTimeout(panelTimers.get(wrapper));

    panelTimers.delete(wrapper);

    wrapper.classList.toggle('is-open', open);

    button.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));

    menu.inert = !open;

    if (animate) {
        animateButton(wrapper, open);
    }

    if (!open) {

        /* Prevent interaction while the menu fades out */

        wrapper.querySelectorAll('.menu-panel').forEach(panel => {
            panel.inert = true;
        });

        /* Reset only after the closing animation finishes */

        resetTimers.set(wrapper, setTimeout(() => {
            resetPanels(wrapper);
        }, duration()));

    } else {

        resetPanels(wrapper);

    }

    if (open && wrapper.dataset.action === 'save') {
        document.querySelector('#watch-later').checked = true;
    }
}


/* --------------------------------
   CLOSE ACTIVE MENU
-------------------------------- */

function closeActive() {
    if (activeName) {
        setOpen(byName[activeName], false);

        activeName = null;
    }
}


/* --------------------------------
   BUTTON CLICK HANDLERS
   AND MUTUAL EXCLUSIVITY
-------------------------------- */

wrappers.forEach(wrapper => {

    wrapper.querySelector('.action-button').addEventListener('click', () => {

        const name = wrapper.dataset.action;

        /* Click OFF */

        if (activeName === name) {
            closeActive();
            return;
        }

        /* Close the previously active menu */

        if (activeName) {
            setOpen(byName[activeName], false);
        }

        /*
           Open the new menu immediately.

           Both menus animate simultaneously,
           rather than waiting for one another.
        */

        setOpen(wrapper, true);

        activeName = name;

    });

});


/* --------------------------------
   CLICK OUTSIDE TO CLOSE
-------------------------------- */

document.addEventListener('pointerdown', event => {

    if (!activeName) return;

    const withinControl = wrappers.some(wrapper => {

        const button = wrapper.querySelector('.action-button');

        return button.contains(event.target);

    });

    const activeMenu = byName[activeName].querySelector('.action-menu');

    const withinMenu = activeMenu.contains(event.target);

    if (!withinControl && !withinMenu) {
        closeActive();
    }

});


/* --------------------------------
   ESCAPE KEY TO CLOSE
-------------------------------- */

document.addEventListener('keydown', event => {

    if (event.key === 'Escape') {
        closeActive();
    }

});


/* --------------------------------
   SIMULTANEOUS SUBMENU CROSSFADE
-------------------------------- */

function switchPanel(wrapper, target, trigger) {

    if (!wrapper.classList.contains('is-open') ||
        panelTimers.has(wrapper)) return;

    const current = wrapper.querySelector(
        '.menu-panel:not([hidden]):not(.panel-exit)'
    );

    const next = [...wrapper.querySelectorAll('.menu-panel')].find(
        panel => panel.dataset.panel === target
    );

    if (!current || !next || current === next) return;


    /* Begin fading out the outgoing panel */

    current.classList.remove('panel-enter');
    current.classList.add('panel-exit');

    current.inert = true;

    if (trigger.matches('.menu-option')) {
        trigger.classList.add('option-selected');
    }


    /* Simultaneously reveal and fade in the incoming panel */

    next.hidden = false;
    next.inert = false;

    next.classList.remove('panel-exit', 'panel-enter');

    void next.offsetWidth;

    next.classList.add('panel-enter');

    wrapper.querySelector('.action-menu').scrollTop = 0;


    /* Clean up after the shared 0.5-second animation */

    panelTimers.set(wrapper, setTimeout(() => {

        panelTimers.delete(wrapper);

        trigger.classList.remove('option-selected');

        current.hidden = true;
        current.inert = false;

        current.classList.remove('panel-exit');

        next.classList.remove('panel-enter');

    }, duration()));

}


/* --------------------------------
   SHARE AND MORE OPTIONS SUBMENUS
-------------------------------- */

for (const name of ['share', 'options']) {

    const wrapper = byName[name];

    wrapper.querySelectorAll('[data-open-panel]').forEach(button => {

        button.addEventListener('click', () => {

            switchPanel(
                wrapper,
                button.dataset.openPanel,
                button
            );

        });

    });


    /* Back buttons */

    wrapper.querySelectorAll('.menu-back').forEach(button => {

        button.addEventListener('click', () => {

            switchPanel(wrapper, 'root', button);

        });

    });

}


/* --------------------------------
   DOWNLOAD QUALITY SELECTION
-------------------------------- */

const qualityInputs = [
    ...document.querySelectorAll('input[name="quality"]')
];

qualityInputs.forEach(input => {

    input.addEventListener('change', () => {

        if (input.checked) {

            qualityInputs.forEach(other => {

                if (other !== input) {
                    other.checked = false;
                }

            });

        }

    });

});


/* --------------------------------
   COPY LINK
-------------------------------- */

const copyConfirmation = document.querySelector('.copy-confirmation');

document.querySelector('#copy-link').addEventListener('click', async () => {

    let copied = false;

    try {

        if (!navigator.clipboard?.writeText) {
            throw new Error('Clipboard unavailable');
        }

        await navigator.clipboard.writeText(videoUrl);

        copied = true;

    } catch {

        document.querySelector('#video-link').select();

    }


    /* Reset the previous confirmation animation */

    copyConfirmation.classList.remove('bounce');

    void copyConfirmation.offsetWidth;

    copyConfirmation.replaceChildren();


    /* Display confirmation and checkmark */

    if (copied) {

        const check = document.createElement('span');

        check.className = 'copy-check';
        check.textContent = '✓';

        copyConfirmation.append(
            check,
            document.createTextNode('Link copied')
        );

    } else {

        copyConfirmation.textContent = 'Select and copy the link above';

    }


    /* Play the confirmation bounce animation */

    copyConfirmation.classList.add('bounce');

});