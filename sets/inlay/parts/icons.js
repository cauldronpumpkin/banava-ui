  // Inlay's icons: an even two-pixel line with small round corners. The icon of what is chosen is solid. In a
  // drawing, what stands before "~" is filled then, what follows it is cut out, and what follows "|" stays a line.
  const ICONS = {
    play: '<path d="M7.5 5.6v12.8a1 1 0 0 0 1.5.9l10.5-6.4a1 1 0 0 0 0-1.8L9 4.7a1 1 0 0 0-1.5.9z"/>~',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.8l4.6 4.6L19 7.6"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    today: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/>~<path d="M3.5 10.3h17M8 14.8h3.5"/>|<path d="M8 2.8V6M16 2.8V6"/>',
    list: '<rect x="3" y="4.5" width="4" height="4" rx="1"/><rect x="3" y="15.5" width="4" height="4" rx="1"/><path d="M11.5 6.5H21M11.5 17.5H21"/>~',
    chart: '<rect x="3.5" y="12" width="4" height="8" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="16.5" y="8.5" width="4" height="11.5" rx="1"/>~',
    settings: '<path d="M2.5 7.5h8M19 7.5h2.5M2.5 16.5H5M13.5 16.5h8"/><rect x="11.5" y="4.5" width="6.5" height="6" rx="1.8"/><rect x="6" y="13.5" width="6.5" height="6" rx="1.8"/>~',
    clock: '<circle cx="12" cy="12" r="8.5"/>~<path d="M12 7.2V12l3.3 2"/>',
    bell: '<path d="M6 10.3a6 6 0 0 1 12 0V14l1.9 2.5a.9.9 0 0 1-.7 1.4H4.8a.9.9 0 0 1-.7-1.4L6 14zM10 21h4"/>~',
    trash: '<path d="M5.8 6.5h12.4l-.8 12a2.2 2.2 0 0 1-2.2 2H8.8a2.2 2.2 0 0 1-2.2-2z"/>~<path d="M10 10.8v5.4M14 10.8v5.4"/>|<path d="M3.5 6.5h17M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6"/>',
    edit: '<path d="M4 20l.8-4.3L15.7 4.8a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.3 19.2z"/>~<path d="M13.3 7.2l3.5 3.5"/>',
    music: '<path d="M9.5 17.5V7a1.5 1.5 0 0 1 1.2-1.5l7-1.5A1.5 1.5 0 0 1 19.5 5.5v10"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/>',
    book: '<path d="M5 6a2.5 2.5 0 0 1 2.5-2.5H19v17H7.5A2.5 2.5 0 0 1 5 18z"/>~<path d="M5 17.7a2.5 2.5 0 0 1 2.5-2H19M9.5 7.8H15"/>',
    beat: '<path d="M9.3 3.5h5.4a1 1 0 0 1 1 .8l3.2 15a1 1 0 0 1-1 1.2H6.1a1 1 0 0 1-1-1.2l3.2-15a1 1 0 0 1 1-.8z"/>~<path d="M6.5 15h11M12 15l4-7.5"/>',
    eye: '<path d="M2.8 12.6a1.2 1.2 0 0 1 0-1.2C5 7.6 8.2 5.7 12 5.7s7 1.9 9.2 5.7a1.2 1.2 0 0 1 0 1.2C19 16.4 15.8 18.3 12 18.3s-7-1.9-9.2-5.7z"/>~<circle cx="12" cy="12" r="2.8"/>',
    left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    up: '<path d="M5.5 14.8L12 8.3l6.5 6.5"/>',
    down: '<path d="M5.5 9.2l6.5 6.5 6.5-6.5"/>',
    more: '<rect x="3.5" y="10.5" width="3" height="3" rx=".8" fill="#000"/><rect x="10.5" y="10.5" width="3" height="3" rx=".8" fill="#000"/><rect x="17.5" y="10.5" width="3" height="3" rx=".8" fill="#000"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.8 4.8"/>',
    home: '<path d="M4 11.2a2.2 2.2 0 0 1 .8-1.7l5.8-5a2.2 2.2 0 0 1 2.8 0l5.8 5a2.2 2.2 0 0 1 .8 1.7v7.1a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 18.3z"/>~<path d="M12 20.5v-5.3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5v-1.2a4.5 4.5 0 0 1 4.5-4.5h6a4.5 4.5 0 0 1 4.5 4.5v1.2z"/>~',
    people: '<circle cx="9" cy="8" r="3.7"/><path d="M2.5 20v-1a4.5 4.5 0 0 1 4.5-4.5h4a4.5 4.5 0 0 1 4.5 4.5v1z"/>~|<path d="M15.8 4.6a3.7 3.7 0 0 1 0 6.8M18.6 14.8A4.5 4.5 0 0 1 21.5 19v1"/>',
    heart: '<path d="M12 20c-5.7-3.8-8.7-7.2-8.7-10.7A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8.7 2.1c0 3.5-3 6.9-8.7 10.7z"/>~',
    star: '<path d="M11.1 4a1 1 0 0 1 1.8 0l2 4.3 4.7.6a1 1 0 0 1 .6 1.7l-3.5 3.2.9 4.7a1 1 0 0 1-1.5 1L12 17.2l-4.1 2.3a1 1 0 0 1-1.5-1l.9-4.7-3.5-3.2a1 1 0 0 1 .6-1.7l4.7-.6z"/>~',
    flag: '<path d="M6 4.5h11.7a.8.8 0 0 1 .7 1.2L16 9.5l2.4 3.8a.8.8 0 0 1-.7 1.2H6z"/>~|<path d="M6 21V3.5"/>',
    tag: '<path d="M3.5 5.5a2 2 0 0 1 2-2h6a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-6 6a2 2 0 0 1-2.8 0l-7-7a2 2 0 0 1-.6-1.4z"/>~<path d="M8.2 8.2h.01"/>',
    folder: '<path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h3a2 2 0 0 1 1.6.8L12 7h6a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/>~<path d="M3.5 11.5h17"/>',
    file: '<path d="M5.5 5.5A2 2 0 0 1 7.5 3.5h6L18.5 8.5v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z"/>~<path d="M9 12.5h6M9 16.3h4"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/>~<path d="M4 16.5l4.3-4 3.7 3.2 3.7-3.7 4.3 3.8M8.5 9h.01"/>',
    camera: '<path d="M3.5 9.5A2.5 2.5 0 0 1 6 7h1.5l1.2-1.9A1.3 1.3 0 0 1 9.8 4.5h4.4a1.3 1.3 0 0 1 1.1.6L16.5 7H18a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/>~<circle cx="12" cy="13" r="3.3"/>',
    mic: '<rect x="8.5" y="3" width="7" height="11.5" rx="3.5"/>~|<path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V21"/>',
    phone: '<path d="M8 3.5H5.8a2 2 0 0 0-2 2.2 16 16 0 0 0 14.5 14.5 2 2 0 0 0 2.2-2V16a1.5 1.5 0 0 0-1.1-1.4l-2.7-.8a1.5 1.5 0 0 0-1.5.4l-1 1.1a12 12 0 0 1-5.5-5.5l1.1-1a1.5 1.5 0 0 0 .4-1.5l-.8-2.7A1.5 1.5 0 0 0 8 3.5z"/>~',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/>~<path d="M3.8 7.5l6.9 5.3a2.2 2.2 0 0 0 2.6 0l6.9-5.3"/>',
    chat: '<path d="M6.5 4.5h11a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-5L8 20.5v-4H6.5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z"/>~<path d="M8 8.8h8M8 12.3h4.5"/>',
    send: '<path d="M20.8 3.9a.8.8 0 0 0-.9-.8L3.7 9a.8.8 0 0 0-.1 1.5l6.6 3.3 3.3 6.6a.8.8 0 0 0 1.5-.1z"/>~<path d="M10.5 13.5l4-4"/>',
    share: '<path d="M12 14.5v-11M7.8 7.5L12 3.5l4.2 4M8 11H7a2 2 0 0 0-2 2v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-1"/>',
    download: '<path d="M12 3.5v11.3M7.5 10.7l4.5 4.3 4.5-4.3M4 17v1.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V17"/>',
    link: '<path d="M10 14l4-4M11.2 6.8l1.7-1.7a4.2 4.2 0 0 1 6 6l-1.7 1.7M12.8 17.2l-1.7 1.7a4.2 4.2 0 0 1-6-6l1.7-1.7"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/>~|<path d="M15.5 5.5A2 2 0 0 0 13.5 3.5h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/>~<path d="M12 14.5v2.2"/>|<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="8.5"/>~<path d="M12 11.5V16M12 8h.01"/>',
    warn: '<path d="M10.6 4.3a1.6 1.6 0 0 1 2.8 0l7.4 13.3a1.6 1.6 0 0 1-1.4 2.4H4.6a1.6 1.6 0 0 1-1.4-2.4z"/>~<path d="M12 9.5v4M12 16.7h.01"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3l2.2 2.1M19.5 4v4.8h-4.8"/>',
    filter: '<path d="M4 5h16l-6 7.3v5.2l-4 2v-7.2z"/>~',
    pin: '<path d="M12 21c-4.5-4.3-7-7.7-7-11a7 7 0 0 1 14 0c0 3.3-2.5 6.7-7 11z"/>~<circle cx="12" cy="10" r="2.3"/>',
    cart: '<path d="M6 7.5h13.5a1 1 0 0 1 1 1.2l-1.2 5.5a2 2 0 0 1-2 1.6H9.2a2 2 0 0 1-2-1.6z"/>~|<path d="M2.8 4h1.7a1 1 0 0 1 1 .8L6 7.5M9.5 19.8h.01M16.5 19.8h.01"/>',
    money: '<rect x="2.8" y="5.5" width="18.4" height="13" rx="2.5"/>~<circle cx="12" cy="12" r="2.6"/>',
    bolt: '<path d="M13.3 2.9L5.2 12.7a.8.8 0 0 0 .6 1.3h5.2l-.9 7 8.7-10a.8.8 0 0 0-.6-1.3h-5.7z"/>~',
    drop: '<path d="M12 3.3c4.2 4.5 6.3 7.9 6.3 10.9a6.3 6.3 0 0 1-12.6 0C5.7 11.2 7.8 7.8 12 3.3z"/>~<path d="M9.2 14.5A2.8 2.8 0 0 0 12 17.3"/>',
    fire: '<path d="M12.5 3c.5 4 6 6 6 11.3a6.5 6.5 0 0 1-13 0c0-2.6 1.3-4.3 2.7-5.6.1 1.6.8 2.7 1.9 3.3C9.7 8.8 10.5 5.5 12.5 3z"/>~',
    moon: '<path d="M20 14.3A8.3 8.3 0 0 1 9.7 4a8.3 8.3 0 1 0 10.3 10.3z"/>~',
    sun: '<circle cx="12" cy="12" r="4"/>~|<path d="M12 2.8v1.7M12 19.5v1.7M2.8 12h1.7M19.5 12h1.7M5.5 5.5l1.2 1.2M17.3 17.3l1.2 1.2M5.5 18.5l1.2-1.2M17.3 6.7l1.2-1.2"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>~',
    stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="2.5"/>~',
    undo: '<path d="M9 5L4.5 9.5 9 14M4.5 9.5H15a5 5 0 0 1 0 10H9.5"/>',
  };
  const sign = (text, weight, solid) => {
    const [shape, rest] = text.split("~"), [cut = "", line = ""] = (rest || "").split("|");
    const svg = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
    if (!solid || rest === undefined) return svg(shape + cut + line);
    return svg(`<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path fill="#fff" stroke="none" d="M0 0h24v24H0z"/>${cut}</mask><g mask="url(#m)" fill="#000">${shape}</g>${line}`);
  };
  /** A CSS image of an icon, for mask. An unknown name draws nothing and says so. */
  const icon = (name, weight = 2, solid = false) => ICONS[name]
    ? `url("data:image/svg+xml,${encodeURIComponent(sign(ICONS[name], weight, solid))}")`
    : (console.error(`No icon is called "${name}"`), "linear-gradient(#0000,#0000)");
  const setIcon = (el, name, weight, solid) => name ? el.style.setProperty("--_icon", icon(name, weight, solid)) : el.style.removeProperty("--_icon");
