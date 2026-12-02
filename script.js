// =========================================================
// Friends of The Colony Public Library
// Small extras that make the site nicer to use. Every page still
// works without JavaScript; these only add to it.
// =========================================================

// ===== Library hours =====
// The library's weekly hours, used by the "Open now" notes (home, events
// and contact pages) and the hours list on the contact page.
// This is the ONE place to change them by hand. Once the hours are saved
// as the Friends' Business info in Stray Wolf Admin (or the Friends' Client
// Portal), info.js brings those in, along with holidays and special
// closures, and they replace these within a minute of being saved.
// Sunday first. Times use a 24-hour clock ("20:00" is 8 p.m.), and null
// means closed.
const LIBRARY_HOURS = [
    { open: "13:00", close: "17:00" },   // Sunday, 1 to 5 p.m.
    null,                                // Monday, closed
    { open: "10:00", close: "20:00" },   // Tuesday, 10 a.m. to 8 p.m.
    { open: "10:00", close: "20:00" },   // Wednesday
    { open: "10:00", close: "20:00" },   // Thursday
    { open: "10:00", close: "17:00" },   // Friday, 10 a.m. to 5 p.m.
    { open: "10:00", close: "17:00" },   // Saturday
];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEK_ORDER = [2, 3, 4, 5, 6, 0, 1];   // how the list reads: the library's week starts Tuesday

// Right now in The Colony (Central time), wherever the visitor happens to be:
// { date: "2026-11-26", day: 4, minutes: 615 }
function libraryNow() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Chicago",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(new Date());
    const part = (type) => parts.find((p) => p.type === type).value;
    const date = `${part("year")}-${part("month")}-${part("day")}`;
    return { date, day: dayOfDate(date), minutes: (Number(part("hour")) % 24) * 60 + Number(part("minute")) };
}

function dayOfDate(date) {
    return new Date(`${date}T12:00:00Z`).getUTCDay();
}

function addDaysTo(date, n) {
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// "20:00" -> "8 p.m.", "12:00" -> "noon", "09:30" -> "9:30 a.m."
function formatTime(time) {
    const h = Number(time.slice(0, 2));
    const m = time.slice(3);
    if (h === 12 && m === "00") return "noon";
    const hour = h % 12 || 12;
    return `${hour}${m === "00" ? "" : `:${m}`} ${h < 12 ? "a.m." : "p.m."}`;
}

// "1 to 5 p.m." when both are in the afternoon, else "10 a.m. to 8 p.m."
function formatSpan(hours) {
    if (!hours) return "Closed";
    const open = formatTime(hours.open);
    const close = formatTime(hours.close);
    const samePart = open.slice(-4) === close.slice(-4) && !open.includes("noon");
    return `${samePart ? open.slice(0, -5) : open} to ${close}`;
}

// The hours on one date: a holiday or special day if there is one, else that weekday's.
function hoursOnDate(info, date) {
    const special = (info.special || []).find((x) => x.date === date);
    if (special) return special.open ? { open: special.open, close: special.close, name: special.name } : { closed: true, name: special.name };
    const week = info.hours[dayOfDate(date)];
    return week ? { open: week.open, close: week.close } : { closed: true };
}

function libraryStatus(info) {
    const now = libraryNow();
    const today = hoursOnDate(info, now.date);
    if (!today.closed && now.minutes >= toMinutes(today.open) && now.minutes < toMinutes(today.close)) {
        return { open: true, text: `open now until ${formatTime(today.close)}` };
    }
    const closed = today.closed && today.name ? `closed today for ${today.name}` : "closed now";
    if (!today.closed && now.minutes < toMinutes(today.open)) {
        return { open: false, text: `${closed}. Opens today at ${formatTime(today.open)}` };
    }
    for (let i = 1; i <= 14; i++) {
        const date = addDaysTo(now.date, i);
        const next = hoursOnDate(info, date);
        if (!next.closed) {
            const when = i === 1 ? "tomorrow" : DAY_NAMES[dayOfDate(date)];
            return { open: false, text: `${closed}. Opens ${when} at ${formatTime(next.open)}` };
        }
    }
    return null;
}

// Days with the same hours share a row: "Tuesday to Thursday", "Friday and Saturday"
function hourRows(hours) {
    const rows = [];
    WEEK_ORDER.forEach((day) => {
        const span = formatSpan(hours[day]);
        const last = rows[rows.length - 1];
        if (last && last.span === span && WEEK_ORDER.indexOf(day) === WEEK_ORDER.indexOf(last.days[last.days.length - 1]) + 1) last.days.push(day);
        else rows.push({ days: [day], span });
    });
    return rows.map((row) => {
        const first = DAY_NAMES[row.days[0]];
        const lastDay = DAY_NAMES[row.days[row.days.length - 1]];
        const label = row.days.length === 1 ? first : row.days.length === 2 ? `${first} and ${lastDay}` : `${first} to ${lastDay}`;
        return { ...row, label };
    });
}

// Holidays and special days in the next two weeks: "Thursday, November 26: Closed for Thanksgiving"
function specialLines(info) {
    const today = libraryNow().date;
    const until = addDaysTo(today, 14);
    return (info.special || [])
        .filter((x) => x.date >= today && x.date <= until)
        .sort((a, b) => (a.date < b.date ? -1 : 1))
        .map((x) => {
            const when = new Date(`${x.date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
            if (!x.open) return `${when}: Closed${x.name ? ` for ${x.name}` : ""}`;
            return `${when}: Open ${formatSpan(x)}${x.name ? ` (${x.name})` : ""}`;
        });
}

function showLibraryHours(info) {
    if (!info || !Array.isArray(info.hours) || info.hours.length !== 7) return;
    const status = libraryStatus(info);

    document.querySelectorAll("[data-open-status]").forEach((note) => {
        note.classList.remove("is-open", "is-closed");
        if (!status) return;
        // A note can start with words of its own, like "The library is"
        const start = note.dataset.openStatus;
        let text = start ? `${start} ${status.text}` : status.text;
        if (!text.endsWith(".")) text += ".";   // "8 p.m." already ends with one
        note.textContent = text.charAt(0).toUpperCase() + text.slice(1);
        note.classList.add(status.open ? "is-open" : "is-closed");
    });

    // The hours list (Contact page): one row per group of days, today's highlighted
    const list = document.querySelector("[data-hours-list]");
    if (list) {
        const today = libraryNow().day;
        list.replaceChildren(...hourRows(info.hours).map((row) => {
            const item = document.createElement("div");
            item.className = "hours-row";
            const dt = document.createElement("dt");
            dt.textContent = row.label;
            const dd = document.createElement("dd");
            dd.textContent = row.span;
            if (row.days.includes(today)) {
                item.classList.add("today");
                const badge = document.createElement("span");
                badge.className = "today-badge";
                badge.textContent = "Today";
                dt.append(" ", badge);
            }
            item.append(dt, dd);
            return item;
        }));
    }

    // Holidays and special closures coming up
    const special = document.querySelector("[data-hours-special]");
    if (special) {
        const lines = specialLines(info);
        special.querySelector("ul").replaceChildren(...lines.map((text) => {
            const li = document.createElement("li");
            li.textContent = text;
            return li;
        }));
        special.hidden = !lines.length;
    }
}

let libraryInfo = { hours: LIBRARY_HOURS, special: [] };
showLibraryHours(libraryInfo);

// The Friends' Business info (info.js) arrives a moment later, if it's saved
document.addEventListener("sw-info", (event) => {
    const info = event.detail || {};
    libraryInfo = { hours: Array.isArray(info.hours) && info.hours.length === 7 ? info.hours : LIBRARY_HOURS, special: info.special || [] };
    showLibraryHours(libraryInfo);
});

// "Open now" turns over by itself while the page stays open
setInterval(() => showLibraryHours(libraryInfo), 60000);

// ===== Past events (Events page) =====
// Each event card has data-ends="2026-11-14T16:00": the date and time
// it's over, in The Colony's time. Once that time has passed, the card
// hides itself. If every card is hidden, the "No events right now"
// box shows instead. Without JavaScript, every card simply stays.
function centralTimeNow() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Chicago",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(new Date());
    const part = (type) => parts.find((p) => p.type === type).value;
    // Written the same way as data-ends, so the two compare like words
    return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

const eventCards = document.querySelectorAll("[data-ends]");
if (eventCards.length) {
    const now = centralTimeNow();
    eventCards.forEach((card) => {
        if (card.dataset.ends <= now) card.hidden = true;
    });
    const emptyNote = document.querySelector("[data-events-empty]");
    if (emptyNote && [...eventCards].every((card) => card.hidden)) {
        emptyNote.hidden = false;
        // "Last time: ..." from the event that ended most recently
        const last = [...eventCards].sort((a, b) => (a.dataset.ends < b.dataset.ends ? 1 : -1))[0];
        const lastLine = emptyNote.querySelector("[data-last-event]");
        const lastName = last.querySelector("h3");
        const lastDate = last.querySelector("time");
        if (lastLine && lastName && lastDate) {
            lastLine.textContent = `Last time: ${lastName.textContent}, ${lastDate.textContent}.`;
            lastLine.hidden = false;
        }
    }
    addEventData([...eventCards].filter((card) => !card.hidden));
}

// Tells search engines about each upcoming Friends event, so a book sale
// can show in Google's event results. Built from the event cards
// themselves, so it can never disagree with what the page shows.
function addEventData(cards) {
    const events = cards
        .map((card) => {
            const start = card.querySelector("time[datetime]");
            const name = card.querySelector("h3");
            const place = card.querySelector(".event-place");
            if (!start || !name || !place) return null;   // not a dated event (like "Members Get In Free")
            const placeText = place.textContent.trim();
            return {
                "@type": "Event",
                name: name.textContent.trim(),
                startDate: withOffset(start.getAttribute("datetime")),
                endDate: withOffset(card.dataset.ends),
                eventStatus: "https://schema.org/EventScheduled",
                eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
                description: (card.querySelector("h3 + p") || name).textContent.trim(),
                location: {
                    "@type": "Place",
                    name: placeText.split(",")[0],
                    address: { "@type": "PostalAddress", streetAddress: placeText.split(",").slice(1).join(",").trim(), addressLocality: "The Colony", addressRegion: "TX", addressCountry: "US" },
                },
                organizer: { "@type": "NGO", name: "Friends of The Colony Public Library", url: "https://fotcpl.org/" },
            };
        })
        .filter(Boolean);
    if (!events.length) return;
    const data = document.createElement("script");
    data.type = "application/ld+json";
    data.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": events });
    document.head.append(data);
}

// "2026-11-14T09:00" in The Colony's time, plus its offset from UTC
// (-06:00 in winter, -05:00 in summer)
function withOffset(local) {
    const probe = new Date(`${local}:00Z`);
    const name = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", timeZoneName: "shortOffset" })
        .formatToParts(probe)
        .find((p) => p.type === "timeZoneName").value;   // like "GMT-6"
    const hours = Number(name.replace("GMT", "")) || 0;
    const sign = hours < 0 ? "-" : "+";
    return `${local}:00${sign}${String(Math.abs(hours)).padStart(2, "0")}:00`;
}

// ===== Membership tabs (Join page) =====
// Switches between the Individual and Business levels. Without JavaScript,
// both lists simply show one after the other.
document.querySelectorAll("[data-tabs]").forEach((tabs) => {
    const list = tabs.querySelector(".tab-list");
    const buttons = [...list.querySelectorAll(".tab")];
    const panels = buttons.map((button) => document.getElementById(button.dataset.panel));

    // Label everything for screen readers
    list.setAttribute("role", "tablist");
    buttons.forEach((button, i) => {
        button.setAttribute("role", "tab");
        button.setAttribute("aria-controls", panels[i].id);
        panels[i].setAttribute("role", "tabpanel");
        panels[i].setAttribute("aria-labelledby", button.id);
        panels[i].tabIndex = 0;
    });
    tabs.classList.add("tabs-ready");

    function select(index, moveFocus) {
        buttons.forEach((button, i) => {
            const selected = i === index;
            button.setAttribute("aria-selected", selected);
            button.tabIndex = selected ? 0 : -1;   // only the chosen tab is in the Tab order
            panels[i].hidden = !selected;
        });
        if (moveFocus) buttons[index].focus();
    }

    buttons.forEach((button, i) => {
        button.addEventListener("click", () => {
            tabs.classList.add("tabs-switched");   // lets the new list fade in
            select(i, false);
        });

        // Arrow keys move between tabs, Home and End jump to the first and last
        button.addEventListener("keydown", (event) => {
            const keys = {
                ArrowRight: (i + 1) % buttons.length,
                ArrowLeft: (i - 1 + buttons.length) % buttons.length,
                Home: 0,
                End: buttons.length - 1,
            };
            if (event.key in keys) {
                event.preventDefault();
                tabs.classList.add("tabs-switched");
                select(keys[event.key], true);
            }
        });
    });

    // A link to join.html#business opens the Business tab and scrolls to it
    // (style.css leaves room above it, so the tabs stay in view)
    function selectFromAddress() {
        const index = panels.findIndex((panel) => `#${panel.id}` === location.hash);
        if (index === -1) return false;
        select(index, false);
        panels[index].scrollIntoView();
        return true;
    }

    if (!selectFromAddress()) select(0, false);
    window.addEventListener("hashchange", selectFromAddress);
});

// ===== Videos (Gallery page) =====
// Each video shows a preview picture first. The YouTube player loads only
// when you press play, which keeps the page fast and private.
document.querySelectorAll(".video-play").forEach((link) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
        const player = document.createElement("iframe");
        player.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&rel=0`;
        player.title = link.dataset.title;
        player.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
        player.allowFullscreen = true;
        link.replaceWith(player);
        player.focus();
    });
});

// ===== Larger photo view (Gallery page) =====
// Clicking a photo opens it big in a pop-up. Use the arrows, the left and
// right arrow keys, or swipe on a phone to move between photos. Without
// JavaScript, each link still works and simply opens the photo on its own.
const lightbox = document.querySelector(".lightbox");

if (lightbox) {
    const photos = [...document.querySelectorAll(".photo-grid .photo")];
    const bigImage = lightbox.querySelector("img");
    const captionText = lightbox.querySelector(".lightbox-text");
    const counter = lightbox.querySelector(".lightbox-count");
    let current = 0;

    function show(index) {
        current = (index + photos.length) % photos.length;   // wraps around at either end
        const link = photos[current];

        bigImage.classList.add("is-changing");
        bigImage.src = link.href;
        bigImage.alt = link.querySelector("img").alt;
        captionText.textContent = link.dataset.caption;
        counter.textContent = `${current + 1} of ${photos.length}`;

        const done = () => bigImage.classList.remove("is-changing");
        if (bigImage.decode) {
            bigImage.decode().then(done, done);
        } else {
            done();
        }

        // Start loading the photos on either side, so the next one appears quickly
        [current + 1, current - 1].forEach((i) => {
            new Image().src = photos[(i + photos.length) % photos.length].href;
        });
    }

    photos.forEach((link, index) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();   // stay on the page instead of following the link
            show(index);
            lightbox.showModal();
        });
    });

    lightbox.querySelector(".lightbox-prev").addEventListener("click", () => show(current - 1));
    lightbox.querySelector(".lightbox-next").addEventListener("click", () => show(current + 1));

    lightbox.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") show(current - 1);
        if (event.key === "ArrowRight") show(current + 1);
    });

    // Swipe left or right on touch screens
    let touchStartX = null;
    lightbox.addEventListener("touchstart", (event) => {
        touchStartX = event.touches[0].clientX;
    }, { passive: true });
    lightbox.addEventListener("touchend", (event) => {
        if (touchStartX === null) return;
        const distance = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(distance) > 50) show(current + (distance < 0 ? 1 : -1));
        touchStartX = null;
    });

    // Clicking the dark area around the photo closes it
    lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) {
            lightbox.close();
        }
    });
}

// ===== Little moments as things scroll into view =====
// On the About page the "How your support helps" line draws itself in,
// and in the footer the sailboat sails over to the book island. Skipped for anyone
// who has asked their device to reduce motion.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if ("IntersectionObserver" in window && !reduceMotion) {
    const watcher = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("in-view");
                watcher.unobserve(entry.target);
            }
        });
    }, { threshold: 0.35 });

    document.querySelectorAll(".flow, .lake-scene").forEach((item) => {
        item.classList.add("will-reveal");
        watcher.observe(item);
    });
}

// ===== Business Friends (home, About and Join pages) =====
// Builds the business logos from the list in sponsors.js.
//  - Every visit shows a new random order, with Partners and Patrons first.
//  - About page: every business, each linking to its website, plus an
//    open "Your Business Here" spot.
//  - Home page: one row that starts scrolling slowly once there are more
//    logos than fit, with a Pause button. It stays still for anyone who has
//    asked their device to reduce motion, and while someone tabs through
//    the logos with the keyboard.
//  - Join page: a small "Join these local Business Friends" list.
// Without JavaScript these sections stay hidden (see style.css).
const LEVELS = ["Partner", "Patron", "Supporter", "Friend"];
const FEATURED_LEVELS = ["Partner", "Patron"];   // the levels that include logo placement
const SCROLL_SPEED = 30;    // pixels per second
const MIN_TO_SCROLL = 5;    // with fewer logos than this, the row never scrolls

function svgIcon(shapes) {
    return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`;
}

// "patron" and "Patron" both work; anything else counts as no level
function businessLevel(friend) {
    const level = String(friend.level || "").trim().toLowerCase();
    return LEVELS.find((name) => name.toLowerCase() === level) || "";
}

function businessFriendsInOrder() {
    const friends = typeof BUSINESS_FRIENDS === "undefined" ? [] : [...BUSINESS_FRIENDS];
    // Shuffle so every order is equally likely
    for (let i = friends.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [friends[i], friends[j]] = [friends[j], friends[i]];
    }
    // Then higher levels first. Sorting keeps the shuffled order within each level.
    const rank = (friend) => {
        const index = LEVELS.indexOf(businessLevel(friend));
        return index === -1 ? LEVELS.length : index;
    };
    return friends.sort((a, b) => rank(a) - rank(b));
}

function businessCard(friend, withLink) {
    const item = document.createElement("li");
    item.className = "biz";
    const level = businessLevel(friend);
    const featured = FEATURED_LEVELS.includes(level);
    if (featured) item.classList.add("biz-featured");

    const card = document.createElement(withLink && friend.website ? "a" : "div");
    card.className = "biz-card";
    if (card.tagName === "A") {
        card.href = friend.website;
        card.rel = "sponsored";   // tells search engines this is a sponsor's link
    }

    const logoBox = document.createElement("span");
    logoBox.className = "biz-logo";
    const logo = document.createElement("img");
    logo.src = friend.logo;
    logo.alt = "";   // the business name is written out right below
    logo.loading = "lazy";
    logo.decoding = "async";
    logo.addEventListener("error", () => logoBox.remove());   // a missing logo leaves just the name
    logoBox.append(logo);

    const name = document.createElement("span");
    name.className = "biz-name";
    name.textContent = friend.name;
    card.append(logoBox, name);

    if (featured) {
        const badge = document.createElement("span");
        badge.className = "biz-badge";
        badge.textContent = `${level} level`;
        card.append(badge);
    }

    item.append(card);
    return item;
}

// About page: every business, then an open spot for the next one
function buildBusinessWall(spot, friends) {
    const list = document.createElement("ul");
    list.className = "biz-wall";
    friends.forEach((friend) => list.append(businessCard(friend, true)));

    const invite = document.createElement("li");
    invite.className = "biz biz-invite";
    invite.innerHTML = `<a class="biz-card" href="join.html#business">
        <span class="biz-plus">${svgIcon('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>')}</span>
        <span class="biz-name">Your Business Here</span>
        <span class="biz-invite-text">Become a Business Friend</span>
    </a>`;
    list.append(invite);
    spot.append(list);
}

// Join page: names and logos, without links, so businesses stay on the page
function buildBusinessProof(spot, friends) {
    const list = document.createElement("ul");
    list.className = "biz-proof";
    friends.forEach((friend) => list.append(businessCard(friend, false)));
    spot.append(list);
}

// Home page: one row that scrolls once it's too long to fit
function buildBusinessStrip(spot, friends) {
    const viewport = document.createElement("div");
    viewport.className = "biz-marquee";
    const track = document.createElement("div");
    track.className = "biz-track";
    const list = document.createElement("ul");
    list.className = "biz-row";
    friends.forEach((friend) => list.append(businessCard(friend, true)));
    track.append(list);
    viewport.append(track);

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "biz-toggle";
    toggle.hidden = true;
    spot.append(viewport, toggle);

    let copy = null;              // a second copy of the logos makes the loop seamless
    let paused = false;           // the visitor pressed Pause
    let keyboardInside = false;   // someone is tabbing through the logos

    function paintToggle() {
        toggle.innerHTML = paused
            ? `${svgIcon('<polygon points="7 4 19 12 7 20 7 4"/>')} Play<span class="visually-hidden"> the scrolling logos</span>`
            : `${svgIcon('<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>')} Pause<span class="visually-hidden"> the scrolling logos</span>`;
    }

    function update() {
        const items = [...list.children];
        const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
        const rowWidth = items.reduce((sum, item) => sum + item.getBoundingClientRect().width, 0) + gap * (items.length - 1);
        const canScroll = !reduceMotion && items.length >= MIN_TO_SCROLL && rowWidth > viewport.clientWidth;
        const scrolling = canScroll && !keyboardInside;

        toggle.hidden = !canScroll;
        viewport.classList.toggle("is-scrolling", scrolling);
        viewport.classList.toggle("is-paused", scrolling && paused);

        if (scrolling && !copy) {
            copy = list.cloneNode(true);
            copy.setAttribute("aria-hidden", "true");   // screen readers hear the list once
            copy.inert = true;                          // and the Tab key skips it
            copy.querySelectorAll("a").forEach((link) => {
                link.tabIndex = -1;
            });
            track.append(copy);
        } else if (!scrolling && copy) {
            copy.remove();
            copy = null;
        }

        // The same gentle speed, however many logos there are
        const seconds = Math.max(12, Math.round((rowWidth + gap) / SCROLL_SPEED));
        track.style.setProperty("--biz-duration", `${seconds}s`);
    }

    toggle.addEventListener("click", () => {
        paused = !paused;
        paintToggle();
        update();
    });

    // Tabbing to a logo stops the row and lays every logo out, so the
    // highlighted one never slides out of view. (A mouse click doesn't.)
    list.addEventListener("focusin", (event) => {
        if (!event.target.matches(":focus-visible")) return;
        keyboardInside = true;
        update();
        event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    list.addEventListener("focusout", (event) => {
        if (!list.contains(event.relatedTarget)) {
            keyboardInside = false;
            update();
        }
    });

    paintToggle();
    update();

    // Check again whenever the row's width changes (turning a phone, resizing a window)
    let lastWidth = Math.round(viewport.getBoundingClientRect().width);
    new ResizeObserver(([entry]) => {
        const width = Math.round(entry.contentRect.width);
        if (width !== lastWidth) {
            lastWidth = width;
            update();
        }
    }).observe(viewport);
}

document.addEventListener("DOMContentLoaded", () => {
    const spots = document.querySelectorAll("[data-business-friends]");
    const friends = spots.length ? businessFriendsInOrder() : [];
    const builders = { wall: buildBusinessWall, strip: buildBusinessStrip, proof: buildBusinessProof };
    if (!friends.length) return;
    spots.forEach((spot) => builders[spot.dataset.businessFriends]?.(spot, friends));
});

// ===== Back-to-top button =====
// Shows up once you've scrolled down more than a screen and a half.
const backToTop = document.querySelector(".back-to-top");

if (backToTop) {
    let ticking = false;
    window.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            backToTop.classList.toggle("show", window.scrollY > window.innerHeight * 1.5);
            ticking = false;
        });
    }, { passive: true });
}

// ===== Contact form (Contact page) =====
// Sends through SW Core, Stray Wolf's service, which emails the Friends and
// keeps a copy in their Client Portal. The form only shows once it's switched
// on (Testing or On) in Stray Wolf Admin; until then, and if the service can't
// be reached, the page simply shows the email addresses above it.
// SW Core is asked at Stray Wolf's own address, and once more at its Cloudflare
// address when that gives no answer or a page that isn't SW Core's (a filter's
// block page); that one is then used for the rest of the visit.
const contactBox = document.querySelector("[data-contact-form]");
if (contactBox) {
    const FORM_PATH = "/api/form?site=friends-of-the-colony-public-library";
    const FORM_BACKUP = "https://site-notes.jsglisson.workers.dev";
    let formAt = "https://straywolftech.com/core";
    const ask = (init) => {
        const at = formAt;
        return fetch(at + FORM_PATH, init)
            .then((response) => {
                if (at !== FORM_BACKUP && /^text\//i.test(response.headers.get("content-type") || "")) throw response;
                return response;
            })
            .catch((error) => {
                if (at === FORM_BACKUP) throw error;
                return fetch(FORM_BACKUP + FORM_PATH, init).then((response) => { formAt = FORM_BACKUP; return response; });
            });
    };
    const form = contactBox.querySelector("form");
    const status = form.querySelector(".form-status");
    const button = form.querySelector("button[type=submit]");
    const openedAt = Date.now();

    ask()
        .then((response) => (response.ok ? response.json() : null))
        .then((answer) => {
            if (answer && (answer.state === "on" || answer.state === "test")) contactBox.hidden = false;
        })
        .catch(() => {});

    const say = (text, kind) => {
        status.textContent = text;
        status.className = `form-status${kind ? ` is-${kind}` : ""}`;
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const fields = [...form.querySelectorAll("[required]")];
        fields.forEach((field) => field.setAttribute("aria-invalid", String(!field.checkValidity())));
        const firstWrong = fields.find((field) => !field.checkValidity());
        if (firstWrong) {
            const name = form.querySelector(`label[for="${firstWrong.id}"]`).textContent.trim().toLowerCase();
            say(firstWrong.type === "email" && firstWrong.value ? "Please check the email address." : `Please add ${name === "your name" ? "your name" : `your ${name}`}.`, "error");
            firstWrong.focus();
            return;
        }
        const value = (name) => form.elements[name].value.trim();
        const answers = [["Name", value("name")], ["Email", value("email")], ["Topic", value("topic")], ["Message", value("message")]].filter(([, v]) => v);
        button.disabled = true;
        say("Sending...");
        try {
            const response = await ask({
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title: "message", fields: answers, page: location.pathname, ms: Date.now() - openedAt, website: value("website") }),
            });
            const answer = await response.json().catch(() => ({}));
            if (!response.ok || !answer.ok) throw new Error(answer.error || "");
            form.reset();
            fields.forEach((field) => field.removeAttribute("aria-invalid"));
            say("Thank you! Your message is on its way to the Friends.", "sent");
        } catch (error) {
            say(`${error.message || "That didn't go through."} You can also email info@fotcpl.org.`, "error");
        } finally {
            button.disabled = false;
        }
    });
}
