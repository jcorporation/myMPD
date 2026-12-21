"use strict";
/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

results.appendChild(
    elCreateText('h4', {}, 'Locale')
);
const ts = getTimestamp();
for (const key in i18n) {
    if (key !== 'default') {
        results.appendChild(
            elCreateText('p', {}, key + ': ' + fmtDate(ts))
        );
    }
}
