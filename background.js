'use strict';

var SECOND_LEVEL_TLDS = [
  'ac.uk', 'co.uk', 'gov.uk', 'ltd.uk', 'me.uk', 'net.uk', 'nhs.uk', 'org.uk', 'plc.uk', 'police.uk', 'sch.uk',
  'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au', 'id.au', 'asn.au',
  'co.nz', 'net.nz', 'org.nz', 'govt.nz', 'ac.nz',
  'co.jp', 'ne.jp', 'or.jp', 'ac.jp', 'go.jp', 'ad.jp',
  'co.kr', 'ne.kr', 'or.kr', 'go.kr',
  'com.br', 'net.br', 'org.br', 'gov.br',
  'com.cn', 'net.cn', 'org.cn', 'gov.cn',
  'com.hk', 'net.hk', 'org.hk', 'gov.hk',
  'com.sg', 'net.sg', 'org.sg', 'gov.sg',
  'com.tw', 'net.tw', 'org.tw', 'gov.tw',
  'com.tr', 'com.ua', 'com.pl', 'com.ro', 'com.gr', 'com.hu', 'com.ar', 'com.co', 'com.mx', 'com.pe',
  'co.za', 'org.za', 'net.za', 'co.in', 'net.in', 'org.in', 'co.id', 'co.il', 'co.th'
];

var tabs = [];
var tab_host = '';
var tab_id = false;
var app = {
  title: title => chrome.browserAction.setTitle({
    title: title
  }),
  icon: (path = '') => chrome.browserAction.setIcon({
    path: {
      '32': 'data/icons' + path + '/32.png',
      '64': 'data/icons' + path + '/64.png'
    }
  })
};

function hostname_from_url(url)
{
  try
  {
    var u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:')
    {
      return '';
    }
    return u.hostname.trim();
  }
  catch (err)
  {
    return '';
  }
}

function get_domain(hostname)
{
  hostname = hostname.toLowerCase().replace(/^www\./, '');
  var parts = hostname.split('.');
  if (parts.length <= 2)
  {
    return hostname;
  }
  var lastTwo = parts.slice(-2).join('.');
  var lastThree = parts.slice(-3).join('.');
  if (SECOND_LEVEL_TLDS.indexOf(lastThree) >= 0)
  {
    return lastThree;
  }
  if (SECOND_LEVEL_TLDS.indexOf(lastTwo) >= 0)
  {
    return lastThree;
  }
  return lastTwo;
}

var main = {
  whitelist: {},
  ready: null,
  hostname: '',
  list_type: 'whitelist',
  show_inspect_icon: false,
  fine_blocks: {},
  fine_blocked_urls: [],
  get_whitelist: function()
  {
    let db = browser.storage.local.get();
    main.ready = db.then(main.set_whitelist);
    return main.ready;
  },
  wait_ready: function()
  {
    if (main.ready)
    {
      return main.ready;
    }
    return main.get_whitelist();
  },
  set_whitelist: function(db)
  {
    main.whitelist = db || {};
    if (main.whitelist.list_type)
    {
      main.list_type = main.whitelist.list_type;
    }
    main.show_inspect_icon = db && db.show_inspect_icon === true;
    main.fine_blocks = (db && db.fine_blocks && typeof db.fine_blocks === 'object') ? db.fine_blocks : {};
    if (Array.isArray(db && db.fine_blocked_urls)) {
      main.fine_blocked_urls = db.fine_blocked_urls.slice();
    } else {
      main.fine_blocked_urls = [];
    }
    try {
      browser.tabs.query({}).then(function(allTabs){
        allTabs.forEach(function(t){
          if (main.show_inspect_icon)
          {
            browser.pageAction.show(t.id);
            browser.pageAction.setPopup({tabId: t.id, popup: '/popup/complete.html'});
          }
          else
          {
            browser.pageAction.hide(t.id);
          }
        });
      });
    } catch(e) {}
    return main.whitelist;
  },
  is_allowed: function(hostname)
  {
    var mode = main.whitelist.list_type || main.list_type;
    var allowed = mode !== 'blacklist';
    if (!hostname)
    {
      return allowed;
    }
    if (main.whitelist.hasOwnProperty(hostname))
    {
      return allowed;
    }
    if (is_wildcard(hostname))
    {
      return allowed;
    }
    return !allowed;
  },
  is_in_whitelist: function(hostname)
  {
    var allowed = main.is_allowed(hostname);
    set_icons(allowed);
    return allowed;
  },
  listen: function(e)
  {
    return main.wait_ready().then(function()
    {
      var hostname = hostname_from_url(e.url);
      var allowed = main.is_allowed(hostname);

      if (e.type === 'main_frame')
      {
        tab_host = hostname;
        main.hostname = hostname;
        tabs[e.tabId] = {'tab_host': hostname, 'scripts': [], 'whitelist': allowed};
        set_icons(allowed);
      }
      else if (!(e.tabId in tabs))
      {
        tabs[e.tabId] = {'tab_host': hostname, 'scripts': [], 'whitelist': allowed};
      }
      if (main.show_inspect_icon)
      {
        browser.pageAction.show(e.tabId);
        browser.pageAction.setPopup({tabId: e.tabId, popup: '/popup/complete.html'});
      }
      else
      {
        browser.pageAction.hide(e.tabId);
      }

      tabs[e.tabId].scripts.push(e.url);
      tabs[e.tabId].scripts = tabs[e.tabId].scripts.filter((v, i) => tabs[e.tabId].scripts.indexOf(v) === i);
      tabs[e.tabId].scripts.sort();

      if (allowed)
      {
        return false;
      }

      let responseHeaders = e.responseHeaders || [];
      responseHeaders.push({
        'name': 'Content-Security-Policy',
        'value': 'script-src \'none\''
      });
      return {responseHeaders};
    }, on_error);
  }
};

function is_wildcard(hostname)
{
  var base_domain = get_domain(hostname);
  if (!base_domain || base_domain === hostname)
  {
    return false;
  }
  var entry = main.whitelist[base_domain];
  return !!(entry && entry.wild == 1);
}

function on_error(error)
{
}

function db_updated()
{
  return main.get_whitelist().then(function()
  {
    if (main.whitelist.auto_reload === false)
    {
      return;
    }
    return browser.tabs.reload({bypassCache: true});
  }, on_error);
}

function toggle_host(hostname)
{
  if (!hostname)
  {
    return;
  }
  main.wait_ready().then(function()
  {
    var mode = main.whitelist.list_type || main.list_type;
    var present = main.whitelist.hasOwnProperty(hostname);
    var remove = mode === 'whitelist' ? present : !present;
    var db = {};
    db[hostname] = {'wild': 0};
    var op = remove ? browser.storage.local.remove(hostname) : browser.storage.local.set(db);
    set_icons(mode === 'whitelist' ? !remove : remove);
    return op.then(db_updated);
  }, on_error);
}

var tab_click = {
  get_tabs: function(tabs)
  {
    if (tabs.length > 0)
    {
      let active_tab = browser.tabs.get(tabs[0].id);
      active_tab.then(tab_click.process, on_error);
    }
  },
  process: function(tab)
  {
    toggle_host(hostname_from_url(tab.url));
  }
};

function activated_tab(e)
{
  var tab = browser.tabs.get(e.tabId);
  tab.then(function(t){
    set_icon(t);
    if (main.show_inspect_icon)
    {
      browser.pageAction.show(e.tabId);
      browser.pageAction.setPopup({tabId: e.tabId, popup: '/popup/complete.html'});
    }
    else
    {
      browser.pageAction.hide(e.tabId);
    }
  }, on_error);
}

function set_icon(e)
{
  var hostname = hostname_from_url(e.url);
  if ((e.id in tabs))
  {
    set_icons(tabs[e.id].whitelist);
  }
  else if (hostname)
  {
    main.wait_ready().then(function()
    {
      main.is_in_whitelist(hostname);
    }, on_error);
  }
}

function set_icons(e)
{
  if (e === true)
  {
    app.icon('/n');
    app.title('JavaScript is enabled');
    return true;
  }
  app.icon();
  app.title('JavaScript is disabled');
  return false;
}

function addFineBlock(url)
{
  if (!url) return;
  main.wait_ready().then(function(){
    if (!main.fine_blocked_urls) main.fine_blocked_urls = [];
    if (main.fine_blocked_urls.indexOf(url) < 0)
    {
      main.fine_blocked_urls.push(url);
      browser.storage.local.set({fine_blocked_urls: main.fine_blocked_urls});
    }
  });
}

function removeFineBlock(url)
{
  if (!url) return;
  main.wait_ready().then(function(){
    if (!main.fine_blocked_urls) main.fine_blocked_urls = [];
    main.fine_blocked_urls = main.fine_blocked_urls.filter(function(u){ return u !== url; });
    browser.storage.local.set({fine_blocked_urls: main.fine_blocked_urls});
  });
}

browser.webRequest.onHeadersReceived.addListener(
  main.listen,
  {
    'urls': ['<all_urls>'],
    'types': ['main_frame', 'sub_frame']
  },
  ['blocking', 'responseHeaders']
);

browser.webRequest.onBeforeRequest.addListener(
  function(details){
    if (main.fine_blocked_urls && main.fine_blocked_urls.indexOf(details.url) >= 0)
    {
      return {cancel: true};
    }
    return {};
  },
  {urls: ['<all_urls>'], types: ['script', 'xmlhttprequest', 'sub_frame']},
  ['blocking']
);

browser.browserAction.onClicked.addListener((e) => {
  var querying = browser.tabs.query({currentWindow: true, active: true});
  querying.then(tab_click.get_tabs, on_error);
});

browser.tabs.onActivated.addListener(activated_tab);

browser.tabs.onUpdated.addListener(function(tabId, changeInfo, tab){
  if (changeInfo.status === 'loading' || changeInfo.status === 'complete')
  {
    main.wait_ready().then(function(){
      if (main.show_inspect_icon)
      {
        browser.pageAction.show(tabId);
        browser.pageAction.setPopup({tabId: tabId, popup: '/popup/complete.html'});
      }
      else
      {
        browser.pageAction.hide(tabId);
      }
    });
  }
});

browser.runtime.onInstalled.addListener(() => {
  browser.contextMenus.removeAll().then(() => {
    browser.contextMenus.create({
      id: 'open-settings',
      title: 'Settings',
      contexts: ['browser_action']
    });
  });
});

browser.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === 'open-settings')
  {
    browser.runtime.openOptionsPage();
  }
});

try
{
  browser.contextMenus.create({
    id: 'open-settings',
    title: 'Settings',
    contexts: ['browser_action']
  });
}
catch (e)
{
}

main.wait_ready().then(function(){
  try {
    browser.tabs.query({}).then(function(allTabs){
      allTabs.forEach(function(t){
        if (main.show_inspect_icon && t.url && (t.url.startsWith('http://') || t.url.startsWith('https://')))
        {
          browser.pageAction.show(t.id);
          browser.pageAction.setPopup({tabId: t.id, popup: '/popup/complete.html'});
        }
        else
        {
          browser.pageAction.hide(t.id);
        }
      });
    });
  } catch(e) {}
});
