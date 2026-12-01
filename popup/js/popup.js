'use strict';
var bg = chrome.extension.getBackgroundPage();

function set_host_list()
{
  var txt = document.createTextNode(bg.main.list_type || 'whitelist');
  document.getElementById('list_type').appendChild(txt);
  chrome.tabs.query({active: true, currentWindow: true}, function(tabsArr){
    if (!tabsArr || tabsArr.length === 0) return;
    var tid = tabsArr[0].id;
    if (bg.tabs && tid in bg.tabs)
    {
      let s = bg.tabs[tid]['scripts'] || [];
      let e = document.getElementById('list');
      for (var i in s)
      {
        var li  = document.createElement("li");
        var t = document.createTextNode(s[i]);
        li.appendChild(t);
        e.appendChild(li);
      }
    }
  });
}
document.addEventListener('DOMContentLoaded', set_host_list); 


