// For buttons of the same role and visual weight, with one icon per label.
module.exports = async function checkPeers(page, selector) {
    const styles = await page.locator(selector).evaluateAll(buttons => buttons.map(btn => {
        const s = getComputedStyle(btn), icon = btn.querySelector('i');
        const i = getComputedStyle(icon), r = icon.getBoundingClientRect();
        const text = btn.innerText.trim();
        return [text === text.toUpperCase(),s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,
            s.letterSpacing,s.columnGap,s.alignItems,s.justifyContent,btn.offsetHeight,
            i.fontSize,i.fontWeight,Math.round(r.width),Math.round(r.height)];
    }));
    if (styles.length < 2 || new Set(styles.map(row=>JSON.stringify(row))).size !== 1)
        throw Error(selector + ': ' + JSON.stringify(styles));
    return styles[0];
};