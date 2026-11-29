const wrappers = [...document.querySelectorAll('.action-wrapper')];
const byName = Object.fromEntries(wrappers.map(wrapper => [wrapper.dataset.action, wrapper]));
const animationTimers = new WeakMap();
const videoUrl = 'https://www.youtube.com/watch?v=NyPf5ipLFkU';

let activeName = null;
let transitionTimer = null;
let pendingName = null;

function animateButton(wrapper, turningOn) {
    const button = wrapper.querySelector('.action-button');

    clearTimeout(animationTimers.get(button));

    button.classList.remove('pop-on', 'pop-off', 'flash');
    void button.offsetWidth;

    button.classList.add(turningOn ? 'pop-on' : 'pop-off', 'flash');

    animationTimers.set(button, setTimeout(() => {
        button.classList.remove('pop-on', 'pop-off', 'flash');
    }, 500));
}

function resetPanels(wrapper) {
    wrapper.querySelectorAll('.menu-panel').forEach(panel => {
        panel.hidden = panel.dataset.panel !== 'root';
    });
}

function setOpen(wrapper, open, animate = true) {
    const button = wrapper.querySelector('.action-button');
    const menu = wrapper.querySelector('.action-menu');

    wrapper.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));

    if (animate) animateButton(wrapper, open);

    if (!open) resetPanels(wrapper);

    if (open && wrapper.dataset.action === 'save') {
        document.querySelector('#watch-later').checked = true;
    }
}

function cancelPending() {
    clearTimeout(transitionTimer);
    transitionTimer = null;
    pendingName = null;
}

function closeActive() {
    cancelPending();

    if (activeName) {
        setOpen(byName[activeName], false);
        activeName = null;
    }
}

wrappers.forEach(wrapper => {
    wrapper.querySelector('.action-button').addEventListener('click', () => {
        const name = wrapper.dataset.action;

        cancelPending();

        if (activeName === name) {
            closeActive();
            return;
        }

        if (activeName) {
            setOpen(byName[activeName], false);
            activeName = null;
            pendingName = name;

            transitionTimer = setTimeout(() => {
                if (pendingName !== name) return;

                pendingName = null;
                transitionTimer = null;

                setOpen(wrapper, true);
                activeName = name;
            }, 500);
        } else {
            setOpen(wrapper, true);
            activeName = name;
        }
    });
});

/* --------------------------------
   CLICK OUTSIDE TO CLOSE
-------------------------------- */

document.addEventListener('pointerdown', event => {
    if (!activeName && !pendingName) return;

    const withinControl = wrappers.some(wrapper => {
        const button = wrapper.querySelector('.action-button');
        const menu = wrapper.querySelector('.action-menu');

        return button.contains(event.target) || menu.contains(event.target);
    });

    if (!withinControl) closeActive();
});

/* --------------------------------
   ESCAPE KEY TO CLOSE
-------------------------------- */

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeActive();
});

/* --------------------------------
   NESTED DROPDOWN PANELS
-------------------------------- */

for (const name of ['share', 'options']) {
    const wrapper = byName[name];

    wrapper.querySelectorAll('[data-open-panel]').forEach(button => {
        button.addEventListener('click', () => {
            const target = button.dataset.openPanel;

            wrapper.querySelectorAll('.menu-panel').forEach(panel => {
                panel.hidden = panel.dataset.panel !== target;
            });
        });
    });

    wrapper.querySelectorAll('.menu-back').forEach(button => {
        button.addEventListener('click', () => resetPanels(wrapper));
    });
}

/* --------------------------------
   DOWNLOAD QUALITY SELECTION
-------------------------------- */

const qualityInputs = [...document.querySelectorAll('input[name="quality"]')];

qualityInputs.forEach(input => input.addEventListener('change', () => {
    if (input.checked) {
        qualityInputs.forEach(other => {
            if (other !== input) other.checked = false;
        });
    }
}));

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

    copyConfirmation.classList.remove('bounce');
    void copyConfirmation.offsetWidth;
    copyConfirmation.replaceChildren();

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

    copyConfirmation.classList.add('bounce');
});