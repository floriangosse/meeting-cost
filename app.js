const HOURS_PER_MONTH = 160;
const HOURS_PER_YEAR = 1920;

const defaultValues = { hour: 85, month: 5500, year: 66000 };
const stepsMap = { hour: 5, month: 100, year: 1000 };
const labelsMap = {
    hour: 'Salary / Hour',
    month: 'Salary / Month',
    year: 'Salary / Year'
};

let currency = '€';

const funnyMessages = [
    (cost, duration, attendees) =>
        `🔥 Meeting receipt: ${attendees} people × ${duration} = ${cost} in salary burned. Worth it? [crickets]`,
    (cost, duration, attendees) =>
        `📊 Official damage report: that meeting cost ${cost} across ${attendees} people over ${duration}. Finance has been notified.`,
    (cost, duration, attendees) =>
        `💸 ${duration} of alignment just cost ${cost} in salary. The slides were free. The regret is not.`,
    (cost, duration, attendees) =>
        `🚨 Budget alert: ${attendees} people spent ${duration} in a meeting that cost ${cost}. This has been your fiscal responsibility check.`,
    (cost, duration, attendees) =>
        `📨 FYI: that meeting cost ${cost}. ${attendees} people × ${duration}. This could have been a Slack message. That Slack message could have been nothing.`,
    (cost, duration, attendees) =>
        `🧮 Post-mortem: ${duration}, ${attendees} victims, ${cost} in salary. Agenda items resolved: unclear.`,
    (cost, duration, attendees) =>
        `⏱️ Just clocked ${duration} with ${attendees} people. Tab: ${cost}. Outcomes: TBD. Follow-up meeting: probably.`,
    (cost, duration, attendees) =>
        `💰 ${cost} spent. ${duration} gone. ${attendees} people staring at a screen. No one knows what "next steps" means.`,
    (cost, duration, attendees) =>
        `📉 Investment update: we put ${cost} and ${attendees} people's time into a ${duration} meeting. ROI: unknowable.`,
];

function copyToClipboard(text) {
    return navigator.clipboard.writeText(text);
}

function App(selector) {
    return class App {
        static #instance = null;
        static #selector = selector;

        static get instance() {
            return App.#instance;
        }

        static get selector() {
            return App.#selector;
        }

        static get element() {
            return document.querySelector(App.#selector);
        }

        static bootstrap() {
            if (!this.element || this.instance) {
                return null;
            }

            App.#instance = new this();
        }

        get element() {
            return App.element;
        }
    };
}

// ── Toast ─────────────────────────────────────────────────────────────────────
class ToastApp extends App('[data-app="toast"]') {
    #timer = null;

    show(message) {
        this.element.textContent = message;
        this.element.classList.add('visible');
        clearTimeout(this.#timer);
        this.#timer = setTimeout(
            () => this.element.classList.remove('visible'),
            2000
        );
    }
}

// ── Messages ──────────────────────────────────────────────────────────────────
class MessagesApp extends App('[data-app="messages"]') {
    #templateIndex = 0;
    #cost = '';
    #duration = '';
    #attendees = 0;

    #shareToggle = document.getElementById('shareToggle');
    #sharePanel = document.getElementById('sharePanel');
    #messageText = document.getElementById('messageText');
    #shuffleBtn = document.getElementById('shuffleBtn');
    #copyMsgBtn = document.getElementById('copyMsgBtn');

    constructor() {
        super();
        this.#bindEvents();
    }

    static randomIndex(exclude = -1) {
        let idx;
        do {
            idx = Math.floor(Math.random() * funnyMessages.length);
        } while (idx === exclude && funnyMessages.length > 1);
        return idx;
    }

    get isOpen() {
        return this.#sharePanel.classList.contains('open');
    }

    showToggle() {
        this.#shareToggle.classList.add('visible');
    }

    hideToggle() {
        this.#shareToggle.classList.remove('visible');
        this.#closePanel();
    }

    update(cost, duration, attendees) {
        this.#cost = cost;
        this.#duration = duration;
        this.#attendees = attendees;
        if (this.isOpen) this.#render();
    }

    #render() {
        this.#messageText.textContent = funnyMessages[this.#templateIndex](
            this.#cost, this.#duration, this.#attendees
        );
    }

    #closePanel() {
        this.#sharePanel.classList.remove('open');
        this.#shareToggle.setAttribute('aria-expanded', 'false');
        this.#sharePanel.setAttribute('inert', '');
        this.#shareToggle.textContent = '\ud83d\udce4 Draft a passive-aggressive message';
    }

    #toggle() {
        this.#sharePanel.classList.toggle('open');
        const isOpen = this.isOpen;
        this.#shareToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        this.#sharePanel.toggleAttribute('inert', !isOpen);
        this.#shareToggle.textContent = isOpen
            ? '\u2715 Actually, let\'s not'
            : '\ud83d\udce4 Draft a passive-aggressive message';
        if (isOpen) {
            this.#templateIndex = MessagesApp.randomIndex();
            this.#render();
        }
    }

    #shuffle() {
        this.#templateIndex = MessagesApp.randomIndex(this.#templateIndex);
        this.#render();
    }

    #copy() {
        copyToClipboard(this.#messageText.textContent).then(() =>
            ToastApp.instance?.show('✓ Copied to clipboard!')
        );
    }

    #bindEvents() {
        this.#shareToggle.addEventListener('click', () => this.#toggle());
        this.#shuffleBtn.addEventListener('click', () => this.#shuffle());
        this.#copyMsgBtn.addEventListener('click', () => this.#copy());
    }
}

// ── Notes ──────────────────────────────────────────────────────────────────────
class NotesApp extends App('[data-app="notes"]') {
    constructor() {
        super();
        this.#showRandom();
    }

    #showRandom() {
        const notes = Array.from(this.element.querySelectorAll('.note'));
        const shuffled = notes.sort(() => Math.random() - 0.5);
        shuffled.slice(3).forEach((n) => n.remove());
    }
}

// ── Live page ──────────────────────────────────────────────────────────────────
class LiveApp extends App('[data-app="live"]') {
    #rateMode = 'hour';
    #interval = null;
    #startTime = null;
    #elapsed = 0;
    #running = false;
    #paused = false;

    #rateInput = document.getElementById('rate');
    #attendeesInput = document.getElementById('attendees');
    #costEl = document.getElementById('cost');
    #timerEl = document.getElementById('timer');
    #startBtn = document.getElementById('startBtn');
    #resetBtn = document.getElementById('resetBtn');
    #adjustToggle = document.getElementById('adjustToggle');
    #adjustPanel = document.getElementById('adjustPanel');
    #startDatetime = document.getElementById('startDatetime');
    #hint = document.getElementById('hint');

    constructor() {
        super();
        this.#bindEvents();
        this.#initFromParams();
    }

    get isRunning() {
        return this.#running;
    }

    #toLocalISO(date) {
        const off = date.getTimezoneOffset();
        const local = new Date(date.getTime() - off * 60000);
        return local.toISOString().slice(0, 19);
    }

    #setMode(newMode, skipDefault) {
        this.#rateMode = newMode;
        this.element.querySelectorAll('.pill-toggle button').forEach((b) => {
            const isActive = b.dataset.mode === this.#rateMode;
            b.classList.toggle('active', isActive);
            b.setAttribute('aria-checked', isActive ? 'true' : 'false');
        });
        document.getElementById('rateLabel').textContent =
            labelsMap[this.#rateMode];
        if (!skipDefault) this.#rateInput.value = defaultValues[this.#rateMode];
        this.#rateInput.step = stepsMap[this.#rateMode];
    }

    #tick() {
        this.#elapsed = Date.now() - this.#startTime;
        if (this.#elapsed < 0) this.#elapsed = 0;
        const secs = this.#elapsed / 1000;
        const val = parseFloat(this.#rateInput.value) || 0;
        let hourly = val;
        if (this.#rateMode === 'month') hourly = val / HOURS_PER_MONTH;
        if (this.#rateMode === 'year') hourly = val / HOURS_PER_YEAR;
        const attendees = parseInt(this.#attendeesInput.value) || 0;
        const cost = (hourly / 3600) * secs * attendees;
        this.#costEl.textContent = currency + cost.toFixed(2);
        const hNum = Math.floor(secs / 3600);
        const mNum = Math.floor((secs % 3600) / 60);
        const sNum = Math.floor(secs % 60);
        this.#timerEl.textContent = `${String(hNum).padStart(2, '0')}:${String(mNum).padStart(2, '0')}:${String(sNum).padStart(2, '0')}`;
        let duration;
        if (hNum > 0) duration = mNum > 0 ? `${hNum}h ${mNum}m` : `${hNum}h`;
        else if (mNum > 0) duration = sNum > 0 ? `${mNum}m ${sNum}s` : `${mNum}m`;
        else duration = `${sNum}s`;
        MessagesApp.instance?.update(this.#costEl.textContent, duration, attendees);
    }

    #start(customStartTime) {
        if (customStartTime) {
            this.#startTime = customStartTime;
            this.#startDatetime.value = this.#toLocalISO(
                new Date(this.#startTime)
            );
        } else if (!this.#paused) {
            this.#startTime = Date.now();
            this.#startDatetime.value = this.#toLocalISO(
                new Date(this.#startTime)
            );
        } else {
            this.#startTime = Date.now() - this.#elapsed;
        }
        this.#running = true;
        this.#paused = false;
        this.#startBtn.textContent = 'Stop the Bleeding 🩹';
        this.#startBtn.className = 'btn btn-stop';
        this.#costEl.classList.add('running');
        this.#resetBtn.style.display = 'none';
        MessagesApp.instance?.showToggle();
        this.#adjustToggle.classList.add('visible');
        this.#rateInput.disabled = true;
        this.#attendeesInput.disabled = true;
        this.element
            .querySelectorAll('.pill-toggle button')
            .forEach((b) => (b.disabled = true));
        this.#hint.classList.add('hidden');
        this.#interval = setInterval(() => this.#tick(), 50);
    }

    #stop() {
        this.#running = false;
        this.#paused = true;
        clearInterval(this.#interval);
        this.#elapsed = Date.now() - this.#startTime;
        this.#startBtn.textContent = 'Keep Burning 🔥';
        this.#startBtn.className = 'btn btn-start';
        this.#costEl.classList.remove('running');
        this.#resetBtn.style.display = 'block';
        this.#rateInput.disabled = false;
        this.#attendeesInput.disabled = false;
        this.element
            .querySelectorAll('.pill-toggle button')
            .forEach((b) => (b.disabled = false));
    }

    #toggleMeeting() {
        if (!this.#running) {
            this.#start();
        } else {
            this.#stop();
        }
    }

    #toggleAdjust() {
        this.#adjustPanel.classList.toggle('open');
        const isOpen = this.#adjustPanel.classList.contains('open');
        this.#adjustToggle.setAttribute(
            'aria-expanded',
            isOpen ? 'true' : 'false'
        );
        this.#adjustPanel.toggleAttribute('inert', !isOpen);
        this.#adjustToggle.textContent = isOpen
            ? '✕ Ignorance is bliss'
            : '⏪ It started earlier, sadly';
    }

    refresh() {
        if (this.#running || this.#paused) this.#tick();
        else this.#costEl.textContent = currency + '0.00';
    }

    #reset() {
        this.#elapsed = 0;
        this.#startTime = null;
        this.#paused = false;
        this.#costEl.textContent = currency + '0.00';
        this.#costEl.classList.remove('running');
        this.#timerEl.textContent = '00:00:00';
        this.#startBtn.textContent = 'Start Burning 🔥';
        this.#startBtn.className = 'btn btn-start';
        this.#resetBtn.style.display = 'none';
        MessagesApp.instance?.hideToggle();
        this.#adjustToggle.classList.remove('visible');
        this.#adjustPanel.classList.remove('open');
        this.#adjustPanel.setAttribute('inert', '');
        this.#adjustToggle.setAttribute('aria-expanded', 'false');
        this.#adjustToggle.textContent = '⏪ It started earlier, sadly';
        this.#startDatetime.value = '';
        this.#hint.classList.remove('hidden');
    }

    #bindEvents() {
        this.element.querySelectorAll('.pill-toggle button').forEach((b) => {
            b.addEventListener('click', () => this.#setMode(b.dataset.mode));
        });

        this.#startBtn.addEventListener('click', () => this.#toggleMeeting());
        this.#resetBtn.addEventListener('click', () => this.#reset());
        this.#adjustToggle.addEventListener('click', () =>
            this.#toggleAdjust()
        );
        this.#startDatetime.addEventListener('input', () => {
            if (!this.#startTime && !this.#paused) return;
            const chosen = new Date(this.#startDatetime.value);
            if (isNaN(chosen.getTime())) return;
            if (this.#running) {
                this.#startTime = chosen.getTime();
            } else if (this.#paused) {
                this.#startTime = chosen.getTime();
                this.#elapsed = Date.now() - this.#startTime;
                this.#tick();
            }
        });
    }

    #initFromParams() {
        const params = new URLSearchParams(window.location.search);
        const paramMode = params.get('mode');
        if (paramMode && ['hour', 'month', 'year'].includes(paramMode))
            this.#setMode(paramMode, true);
        const paramRate = params.get('rate');
        if (paramRate && !isNaN(parseFloat(paramRate)))
            this.#rateInput.value = parseFloat(paramRate);
        const paramAttendees = params.get('attendees');
        if (paramAttendees && !isNaN(parseInt(paramAttendees)))
            this.#attendeesInput.value = parseInt(paramAttendees);
        const paramStart = params.get('start');
        if (paramStart) {
            const parsed = new Date(paramStart);
            if (!isNaN(parsed.getTime())) this.#start(parsed.getTime());
        }
    }
}

// ── Manual page ────────────────────────────────────────────────────────────────
class ManualApp extends App('[data-app="manual"]') {
    #rateMode = 'hour';

    #rateInput = document.getElementById('rate');
    #attendeesInput = document.getElementById('attendees');
    #manualCostEl = document.getElementById('manualCost');
    #manualBreakdown = document.getElementById('manualBreakdown');
    #manualHours = document.getElementById('manualHours');
    #manualMinutes = document.getElementById('manualMinutes');

    constructor() {
        super();
        this.#bindEvents();
        this.#initFromParams();
    }

    #setMode(newMode, skipDefault) {
        this.#rateMode = newMode;
        this.element.querySelectorAll('.pill-toggle button').forEach((b) => {
            const isActive = b.dataset.mode === this.#rateMode;
            b.classList.toggle('active', isActive);
            b.setAttribute('aria-checked', isActive ? 'true' : 'false');
        });
        document.getElementById('rateLabel').textContent =
            labelsMap[this.#rateMode];
        if (!skipDefault) this.#rateInput.value = defaultValues[this.#rateMode];
        this.#rateInput.step = stepsMap[this.#rateMode];
        this.#calc();
    }

    #calc() {
        const h = parseFloat(this.#manualHours.value) || 0;
        const m = parseFloat(this.#manualMinutes.value) || 0;
        const totalHours = h + m / 60;
        const val = parseFloat(this.#rateInput.value) || 0;
        let hourly = val;
        if (this.#rateMode === 'month') hourly = val / HOURS_PER_MONTH;
        if (this.#rateMode === 'year') hourly = val / HOURS_PER_YEAR;
        const attendees = parseInt(this.#attendeesInput.value) || 0;
        const cost = hourly * totalHours * attendees;
        this.#manualCostEl.textContent = currency + cost.toFixed(2);
        const perPerson = hourly * totalHours;
        this.#manualBreakdown.textContent = `${currency}${perPerson.toFixed(2)}/victim × ${attendees} people × ${totalHours.toFixed(1)}h`;
        if (cost > 0) {
            MessagesApp.instance?.showToggle();
            let duration;
            if (h > 0 && m > 0) duration = `${h}h ${m}m`;
            else if (h > 0) duration = `${h}h`;
            else duration = `${m}m`;
            MessagesApp.instance?.update(this.#manualCostEl.textContent, duration, attendees);
        } else {
            MessagesApp.instance?.hideToggle();
        }
    }

    #bindEvents() {
        this.element.querySelectorAll('.pill-toggle button').forEach((b) => {
            b.addEventListener('click', () => this.#setMode(b.dataset.mode));
        });
        this.#rateInput.addEventListener('input', () => this.#calc());
        this.#attendeesInput.addEventListener('input', () => this.#calc());
        this.#manualHours.addEventListener('input', () => this.#calc());
        this.#manualMinutes.addEventListener('input', () => this.#calc());
    }

    refresh() {
        this.#calc();
    }

    #initFromParams() {
        const params = new URLSearchParams(window.location.search);
        const paramMode = params.get('mode');
        if (paramMode && ['hour', 'month', 'year'].includes(paramMode))
            this.#setMode(paramMode, true);
        const paramRate = params.get('rate');
        if (paramRate && !isNaN(parseFloat(paramRate)))
            this.#rateInput.value = parseFloat(paramRate);
        const paramAttendees = params.get('attendees');
        if (paramAttendees && !isNaN(parseInt(paramAttendees)))
            this.#attendeesInput.value = parseInt(paramAttendees);
        this.#calc();
    }
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
class TabsApp extends App('[data-app="tabs"]') {
    constructor() {
        super();
        this.#bindEvents();
    }

    #bindEvents() {
        this.element.querySelectorAll('.tab').forEach((tab) => {
            tab.addEventListener('click', (e) => {
                if (LiveApp.instance?.isRunning) e.preventDefault();
            });
        });
    }
}

// ── Bootstrap ──────────────────────────────────────────────────────────────────
ToastApp.bootstrap();
MessagesApp.bootstrap();
NotesApp.bootstrap();
LiveApp.bootstrap();
ManualApp.bootstrap();
TabsApp.bootstrap();

// ── Currency toggle ────────────────────────────────────────────────────────────
const currencyToggleEl = document.getElementById('currencyToggle');
if (currencyToggleEl) {
    currencyToggleEl.addEventListener('click', () => {
        currency = currency === '€' ? '$' : '€';
        currencyToggleEl.textContent = currency;
        currencyToggleEl.setAttribute(
            'aria-label',
            `Switch currency, currently ${currency === '€' ? 'Euro' : 'Dollar'}`
        );
        LiveApp.instance?.refresh();
        ManualApp.instance?.refresh();
    });
}
