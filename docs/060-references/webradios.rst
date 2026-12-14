Webradios
=========

myMPD uses the community-driven and curated `WebradioDB <https://jcorporation.github.io/webradiodb/>`__ project as primary source for webradios.

You can use a `script <https://github.com/jcorporation/mympd-scripts/tree/main/Radiobrowser>`__ to query the more popular `RadioBrowser Project <https://www.radio-browser.info/>`__.

MPD loads the webradios and the favorites with the curl plugin, myMPD calculates the correct http uri. If the automatic calculation fails, you can set the correct url with the ``mympd_uri`` configuration option.
