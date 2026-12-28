// Five illuminated marginalia. The plate is purely decorative, so the
// destination and its purpose remain readable without SVG or colour.
const engravings = {
  orrery: `
    <g transform="translate(62 41)">
      <path d="M-23 37h46l-4-5h-38zM-8 32l6-11h4l6 11" fill="#70513d"/>
      <circle r="29" stroke-dasharray="1 5"/>
      <circle r="24" fill="#352635"/>
      <ellipse rx="37" ry="10" transform="rotate(-25)" stroke-width="2"/>
      <ellipse rx="12" ry="26" transform="rotate(36)"/>
      <circle r="13" fill="currentColor" opacity=".18" stroke="none"/>
      <path d="M0-18V18M-18 0h36M-11-11l22 22M-11 11l22-22"/>
      <circle r="8" fill="#ffbf56" stroke="#fff9ce"/>
      <circle r="4.7" fill="#fff3be" stroke="none"/>
      <circle cx="-30" cy="8" r="3" fill="#7f4548"/>
      <circle cx="26" cy="-15" r="4" fill="#8d6435"/>
    </g>`,
  healer: `
    <g fill="#0b3444">
      <path d="M14 77q8-9 20-11l7-10 7 11 3 8m30-3 10-18 3 10 6-5 12 17"/>
      <ellipse cx="64" cy="73" rx="37" ry="6" fill="#16606d"/>
      <path d="M52 72l9-15h7l9 15zM35 51q28 29 58 0z"/>
      <ellipse cx="64" cy="51" rx="29" ry="5" fill="#499b99"/>
      <path d="M51 53q-1 6-2 16m10-17v16m13-15v8m9-8 2 17M54 54v8m30-9 1 11" stroke="#a9fffb" stroke-width="2"/>
      <path d="M42 44q4-10 12-2m21-2q9-12 13 3M64 11c-2 9-12 16-12 24a12 12 0 0 0 24 0c0-8-11-18-12-24Z" fill="#1ba59b"/>
      <path d="M64 25q-11 12 0 16" stroke="#d5fff0" stroke-width="3"/>
    </g>`,
  archivist: `
    <path d="M20 43q23-2 39 10l33-12 8 27-37 8-37-6z" fill="#251834"/>
    <path d="M59 47q-16-14-34-11l7 28q14 0 30 9 10-9 33-11l-7-30Q74 33 59 47Z" fill="#654777"/>
    <path d="M59 47l3 26M34 43q11 0 20 7m-18 0q9 1 16 6m-14 0 9 3m20-10q11-9 18-8m-16 14 17-7m-16 12 13-6"/>
    <path d="M60 5l3 12 10 4-10 3-3 14-4-14-9-3 9-4Z" fill="#ffe6be"/>
    <path d="m38 12 2 5 6 3-6 2-2 5-2-5-5-2 5-3Zm43 7v10m-5-5h10" fill="currentColor"/>`,
  bed: `
    <path d="M47 9a18 18 0 1 0 20 24A19 19 0 0 1 47 9Z" fill="#ffedb0" stroke="#fffade"/>
    <path d="M70 11v11m-5-5h10m-44 4v7m-4-3h8"/>
    <path d="M29 66V39q4-6 8 0v9q8-6 18 2h29V37q4-7 8 0v31Z" fill="#172343"/>
    <path d="M50 48q19-5 35 3v12H50ZM34 52q2-14 16-5l-1 6Z" fill="#5869ad"/>
    <path d="M29 56h23v4h32v-3h8v11H29Zm0 12v7h4l2-7m51 0 2 7h4v-7" fill="#222749"/>
    <path d="M54 47v16l13 6 13-6V48m-13 2 2 5 4 1-4 2-2 5-2-5-4-2 4-1z" fill="#263673"/>`,
  door: `
    <path fill="#201d2c" d="M25 78V41Q25 19 60 3q35 16 35 38v37ZM14 78V22L4 28v50m102 0V22l10 6v50"/>
    <path d="M34 76V41Q34 23 60 11q26 12 26 30v35" fill="#bd7037"/>
    <path d="M42 75V43q0-17 18-24 18 7 18 24v32Z" fill="#ffdc8a"/>
    <path d="M51 75V46q0-8 9-15 9 7 9 15v29Z" fill="#fff6ce"/>
    <path d="M34 40l16 6v29l-16-4Zm52 0L70 46v29l16-4Z" fill="#563238"/>
    <path d="m38 46 8 3v20l-8-1ZM82 46l-8 3v20l8-1ZM23 77h74m-79 5h84M26 37h-8v32h7m69-32h8v32h-7"/>
    <path d="M60 10l4 8-4 9-4-9Z" fill="#fff9e4"/>`,
}
export function hallPlate(id) {
  return `<svg class="hallPlate" viewBox="0 0 120 86" aria-hidden="true" stroke-width="1.35">
    <path opacity=".23" d="M9 73 56 6l55 66M3 60l59-21 58 16M6 76h114"/>
    <path d="M16 27v8m-4-4h8m79-10v8m-4-4h8M22 12v4m-2-2h4m71 29h6m-3-3v6"/>
    <g stroke="currentColor" stroke-width="1.35">${engravings[id]}</g>
  </svg>`
}
