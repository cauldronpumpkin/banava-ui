  // A picture at the start of a row in place of the icon.
  const pictureStyle = `
ui-row[src]:not([src=""])>[data-ui="icon"]{width:46px;height:46px;margin-right:14px;border-radius:${look.small};background:${look.slot} var(--_picture) center/cover no-repeat;-webkit-mask:none;mask:none}
ui-row>[data-start]{grid-area:1/1;margin-right:14px}
ui-row:has(>[data-start])>[data-ui="icon"]{display:none!important}
ui-row [data-ui="label"]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow-wrap:break-word}
ui-row>[data-ui="value"]{min-width:0;overflow:hidden;text-overflow:ellipsis;padding-block:.25em;margin-block:-.25em}
/* A long list's rows are all one height. */
ui-long-list ui-row [data-ui="label"]{display:block;white-space:nowrap}`;
