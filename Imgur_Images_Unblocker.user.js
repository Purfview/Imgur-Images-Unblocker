// ==UserScript==
//
// @name         Imgur Images Unblocker
// @version      2.8
// @namespace    https://github.com/Purfview/Imgur-Images-Unblocker
// @description  Loads images from Imgur/PIXhost in the blocked countries
// @icon         https://proxy.duckduckgo.com/iu/?u=https://imgur.com/favicon.ico
// @license      MIT
//
// @updateURL    https://greasyfork.org/scripts/558123-imgur-images-unblocker/code/Imgur%20Images%20Unblocker.meta.js
// @downloadURL  https://greasyfork.org/scripts/558123-imgur-images-unblocker/code/Imgur%20Images%20Unblocker.user.js
// @homepage     https://github.com/Purfview/Imgur-Images-Unblocker
// @supportURL   https://github.com/Purfview/Imgur-Images-Unblocker/issues
//
// @match        *://*/*
// @run-at       document-start
// @noframes
//
// ==/UserScript==
/*=========================  Version History  ==================================

2.8 -    Added support for pixho.st domain

2.7 -    Allow MutationObserver if Imgur/PIXhost images not found in a site's source code.
         Prevent running on iframes.

2.6 -    Fixed: Race condition issue in Chromium-based browsers.

2.5 -    Convert thumbnailed PIXhost "/show/" links to direct links. [not in styles]

2.4 -    Added support for the direct links

2.3 -    Fixed bug with onTimeout var logic. [removed it]

2.2 -    Refactor onTimeout var.

2.1 -    Changed the script initialization method.
         Using document.onreadystatechange = function() is unsafe because it conflicts with other userscripts that use the same event.

2.0 -    Reworked unblock() because PIXhost has few hundreds subdomain variations.

1.11 -   Fixed: Nested proxy URLs in styles [loop replacement on mutation]

1.10 -   Added support for PIXhost thumbnails.

1.9 -    Handle background images that are set via CSS
         Support any TLD for PIXhost

1.8 -    Added unblocking for PIXhost images too.

1.7 -    Performance: Removed jQuery dependency.

1.6 -    Fix: On some sites Violentmonkey failed with "$(...) is null" error.

1.5 -    Fix: The script sometimes didn't execute.

1.4 -    Prevent code running if Imgur images not found in a site's source code.
         [Note: Some dynamic site would need an option disabling that]

1.3 -    Mitigate multiple unblock() executions

1.2 -    Fix: Wasn't working on doom9.

1.1 -    Added support for http links.

1.0 -    First public release.

==============================================================================*/

(function() {
  'use strict';
  const proxy = 'https://proxy.duckduckgo.com/iu/?u=';

  function proxyUrl(url) {
    if (url.startsWith('https://i.imgur.com')) {
      return proxy + 'https://i.imgur.com' + url.slice('https://i.imgur.com'.length);

    } else if (url.startsWith('http://i.imgur.com')) {
        return proxy + 'https://i.imgur.com' + url.slice('http://i.imgur.com'.length);

    } else if (url.match(/^https:\/\/pixhost\.[a-z.]+\/show\//)) {
        const [, m] = url.match(/^https:\/\/pixhost\.[a-z.]+\/show\/(.+)$/);
        const thumb = document.querySelector(`img[src*="thumbs/${m}"]`);
        if (!thumb) return false;
        const server = thumb.src.match(/t(\d+)\.pixhost\./);
        if (!server) return false;
        return proxy + `https://img${server[1]}.pixhost.to/images/${m}`;

    } else if (url.match(/^https:\/\/pixho\.st\/show\//)) {
        const [, m] = url.match(/^https:\/\/pixho\.st\/show\/(.+)$/);
        const thumb = document.querySelector(`img[src*="thumbs/${m}"]`);
        if (!thumb) return false;
        const server = thumb.src.match(/t(\d+)\.pixho\.st/);
        if (!server) return false;
        return proxy + `https://img${server[1]}.pixhost.to/images/${m}`;

    } else if (url.match(/^https:\/\/(?:[a-z]+\d*\.)?pixhost\./)) {
        return url.replace(/^https:\/\/(?:[a-z]+\d*\.)?pixhost\./, m => proxy + m);

    } else if (url.match(/^https:\/\/(?:[a-z]+\d*\.)?pixho\.st/)) {
        return url.replace(/^https:\/\/(?:[a-z]+\d*\.)?pixho\.st/, m => proxy + m);

    } else {
        return false;
    }
  }

  function unblock() {
    if (
        document.documentElement.innerHTML.includes("//i.imgur.com") ||
        document.documentElement.innerHTML.includes(".pixhost.") ||
        document.documentElement.innerHTML.includes(".pixho.st")
    ) {
      console.log("Imgur Images Unblocker: Mutation. unblock() is executed!");

      const $$ = document.querySelectorAll.bind(document);
      $$('img, a').forEach(el => {
        ['src', 'href'].forEach(attr => {
          const v = el[attr];
          if (v) {
            const u = proxyUrl(v);
            if (u) {
              el[attr] = u;
            }
          }
        });
      });

      $$('[style*="i.imgur.com"], [style*=".pixhost."], [style*=".pixho.st"]').forEach(el => {
        const bg = el.style.backgroundImage;
        if (bg && !bg.includes('proxy.duckduckgo')) {
          el.style.backgroundImage = bg.replace(/https:\/\/(?:[a-z]+\d*\.)?pixhost\.[^)"']+/g, m => proxy + m)
                                       .replace(/https:\/\/(?:[a-z]+\d*\.)?pixho\.st[^)"']+/g, m => proxy + m)
                                       .replace(/https?:\/\/i\.imgur\.com[^)"']+/g, m => proxy + m);
        }
      });
    } else {
        // console.log("Imgur Images Unblocker: Mutation. Imgur/PIXhost images not found!");
    }
  }

  function startObserver() {
    let timer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        unblock();
      }, 100); // debounce: time to wait after last mutation before calling unblock()
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function mainFunc() {
    if (
        !document.documentElement.innerHTML.includes("//i.imgur.com") &&
        !document.documentElement.innerHTML.includes(".pixhost.") &&
        !document.documentElement.innerHTML.includes(".pixho.st")
       ) {
      console.log("Imgur Images Unblocker: Imgur/PIXhost images not found in page source. Starting MutationObserver!");
      startObserver();
    } else {
      console.log("Imgur Images Unblocker: DOMContentLoaded unblock() is executed!");
      unblock();
      startObserver();
    }
  }

  const x = location.href;
  if (x.endsWith(".png") || x.endsWith(".jpg") || x.endsWith(".jpeg") || x.endsWith(".gif") || x.endsWith(".webp") || x.endsWith(".avif")) {
    if (!x.startsWith("https://proxy") && (x.includes("//i.imgur.com") || x.includes(".pixhost.") || x.includes(".pixho.st"))) {
      window.location.assign(proxy + x);
      return;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mainFunc, { once: true });
  } else {
      mainFunc();
  }
})();

