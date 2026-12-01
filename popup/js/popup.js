'use strict';
var bg = chrome.extension.getBackgroundPage();

function set_host_list()
{
  document.getElementById('list_type').textContent = (bg.main && bg.main.list_type) ? bg.main.list_type : 'whitelist';
  chrome.tabs.query({active: true, currentWindow: true}, function(tabsArr){
    if (!tabsArr || tabsArr.length === 0) return;
    var tid = tabsArr[0].id;
    var tabData = bg.tabs && bg.tabs[tid];
    var scripts = (tabData && tabData.scripts) ? tabData.scripts.slice() : [];
    var tbody = document.getElementById('list');
    var emptyEl = document.getElementById('empty');
    tbody.innerHTML = '';

    if (scripts.length === 0)
    {
      emptyEl.style.display = 'block';
      return;
    }
    emptyEl.style.display = 'none';

    var fineBlocked = (bg.main && bg.main.fine_blocked_urls) ? bg.main.fine_blocked_urls : [];
    var blockedSet = {};
    fineBlocked.forEach(function(u){ blockedSet[u] = true; });

    scripts.forEach(function(srcUrl){
      var tr = document.createElement('tr');
      var tdCheck = document.createElement('td');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !blockedSet[srcUrl];
      cb.addEventListener('change', function(){
        if (cb.checked)
        {
          bg.removeFineBlock(srcUrl);
        }
        else
        {
          bg.addFineBlock(srcUrl);
        }
      });
      tdCheck.appendChild(cb);
      var tdUrl = document.createElement('td');
      tdUrl.textContent = srcUrl;
      tdUrl.title = srcUrl;
      tr.appendChild(tdCheck);
      tr.appendChild(tdUrl);
      tbody.appendChild(tr);
    });
  });
}
document.addEventListener('DOMContentLoaded', set_host_list);