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
  fine_blocks: {},
  fine_blocked_urls: [],
  fine_allowed_urls: [],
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
    main.list_type = (main.whitelist.list_type === 'blacklist') ? 'blacklist' : 'whitelist';
    main.fine_blocks = (db && db.fine_blocks && typeof db.fine_blocks === 'object') ? db.fine_blocks : {};
    if (Array.isArray(db && db.fine_blocked_urls)) {
      main.fine_blocked_urls = db.fine_blocked_urls.slice();
    } else {
      main.fine_blocked_urls = [];
    }
    if (Array.isArray(db && db.fine_allowed_urls)) {
      main.fine_allowed_urls = db.fine_allowed_urls.slice();
    } else {
      main.fine_allowed_urls = [];
    }
    refresh_pages();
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
        set_page_icon(e.tabId, hostname, allowed);
      }
      else if (!(e.tabId in tabs))
      {
        tabs[e.tabId] = {'tab_host': hostname, 'scripts': [], 'whitelist': allowed};
      }

      if (allowed)
      {
        return {};
      }

      let responseHeaders = e.responseHeaders || [];
      responseHeaders.push({
        'name': 'Content-Security-Policy',
        'value': "script-src *; worker-src 'none'"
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

function toggle_host(hostname, tabId)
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
    var allowed = mode === 'whitelist' ? !remove : remove;
    set_icons(allowed);
    if (typeof tabId === 'number')
    {
      if (tabId in tabs)
      {
        tabs[tabId].whitelist = allowed;
      }
      set_page_icon(tabId, hostname, allowed);
    }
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
    toggle_host(hostname_from_url(tab.url), tab.id);
  }
};

function activated_tab(e)
{
  var tab = browser.tabs.get(e.tabId);
  tab.then(set_icon, on_error);
}

function set_icon(t)
{
  var hostname = hostname_from_url(t.url);
  if (!hostname)
  {
    browser.pageAction.hide(t.id);
    return;
  }
  if ((t.id in tabs))
  {
    set_icons(tabs[t.id].whitelist);
    set_page_icon(t.id, hostname, tabs[t.id].whitelist);
  }
  else
  {
    main.wait_ready().then(function()
    {
      set_page_icon(t.id, hostname, main.is_in_whitelist(hostname));
    }, on_error);
  }
}

function icon_paths(path)
{
  return {
    '16': 'data/icons' + path + '/16.png',
    '32': 'data/icons' + path + '/32.png',
    '64': 'data/icons' + path + '/64.png'
  };
}

function set_page_icon(tabId, hostname, allowed)
{
  if (!hostname)
  {
    browser.pageAction.hide(tabId);
    return;
  }
  browser.pageAction.setIcon({tabId: tabId, path: icon_paths(allowed ? '/n' : '')});
  browser.pageAction.setTitle({tabId: tabId, title: allowed ? 'JavaScript is enabled' : 'JavaScript is disabled'});
  browser.pageAction.setPopup({tabId: tabId, popup: '/popup/complete.html'});
  browser.pageAction.show(tabId);
}

function refresh_pages()
{
  browser.tabs.query({}).then(function(allTabs){
    allTabs.forEach(function(t){
      var hostname = hostname_from_url(t.url || '');
      var allowed = main.is_allowed(hostname);
      if (t.id in tabs)
      {
        tabs[t.id].whitelist = allowed;
      }
      set_page_icon(t.id, hostname, allowed);
    });
  }, on_error);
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

function record_request(e)
{
  if (typeof e.tabId !== 'number' || e.tabId < 0)
  {
    return;
  }
  if (!(e.tabId in tabs))
  {
    tabs[e.tabId] = {'tab_host': '', 'scripts': [], 'whitelist': false};
  }
  var scripts = tabs[e.tabId].scripts;
  if (scripts.indexOf(e.url) < 0)
  {
    scripts.push(e.url);
    scripts.sort();
  }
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

function addFineAllow(url)
{
  if (!url) return;
  main.wait_ready().then(function(){
    if (!main.fine_allowed_urls) main.fine_allowed_urls = [];
    if (main.fine_allowed_urls.indexOf(url) < 0)
    {
      main.fine_allowed_urls.push(url);
      browser.storage.local.set({fine_allowed_urls: main.fine_allowed_urls});
    }
  });
}

function removeFineAllow(url)
{
  if (!url) return;
  main.wait_ready().then(function(){
    if (!main.fine_allowed_urls) main.fine_allowed_urls = [];
    main.fine_allowed_urls = main.fine_allowed_urls.filter(function(u){ return u !== url; });
    browser.storage.local.set({fine_allowed_urls: main.fine_allowed_urls});
  });
}

function request_document_allowed(details)
{
  var doc_url = details.documentUrl || details.originUrl || '';
  if (doc_url && main.fine_allowed_urls && main.fine_allowed_urls.indexOf(doc_url) >= 0)
  {
    return true;
  }
  var doc_host = hostname_from_url(doc_url);
  if (doc_host)
  {
    return main.is_allowed(doc_host);
  }
  if (details.tabId >= 0 && (details.tabId in tabs) && tabs[details.tabId].tab_host)
  {
    return main.is_allowed(tabs[details.tabId].tab_host);
  }
  return true;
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
    if (details.type === 'script' || details.type === 'sub_frame')
    {
      record_request(details);
    }
    if (main.fine_blocked_urls && main.fine_blocked_urls.indexOf(details.url) >= 0)
    {
      return {cancel: true};
    }
    if (details.type === 'script' && !request_document_allowed(details))
    {
      if (!(main.fine_allowed_urls && main.fine_allowed_urls.indexOf(details.url) >= 0))
      {
        return {cancel: true};
      }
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
  if (changeInfo.status !== 'loading' && changeInfo.status !== 'complete')
  {
    return;
  }
  main.wait_ready().then(function(){
    var hostname = hostname_from_url(tab.url || '');
    set_page_icon(tabId, hostname, main.is_allowed(hostname));
  }, on_error);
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

main.wait_ready().then(refresh_pages, on_error);
