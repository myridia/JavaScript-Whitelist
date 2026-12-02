(function(){
  var mark = window.mark || function(name, detail){
    var row = document.createElement('tr');
    var cellName = document.createElement('td');
    cellName.textContent = name;
    var cellDetail = document.createElement('td');
    cellDetail.textContent = detail;
    row.appendChild(cellName);
    row.appendChild(cellDetail);
    document.getElementById('results').appendChild(row);
  };

  var status = document.getElementById('status');
  if (status && status.className.indexOf('running') < 0)
  {
    status.className = 'status running';
    status.textContent = 'JavaScript is PARTIALLY running - external test.js loaded (fine-tune allow).';
  }

  if (window.__test_js_loaded)
  {
    mark('external script test.js (second load)', 'executed again');
    return;
  }
  window.__test_js_loaded = true;

  mark('external script test.js', 'loaded and executed');

  window.addEventListener('load', function(){
    mark('window load event', 'fired');
  });

  setTimeout(function(){
    mark('setTimeout (300 ms)', 'fired');
  }, 300);

  document.getElementById('inline-handler').addEventListener('click', function(){
    mark('addEventListener click', 'ran');
  });

  var dynamic = document.createElement('script');
  dynamic.textContent = "mark('dynamic inline script', 'executed')";
  document.body.appendChild(dynamic);

  var second = document.createElement('script');
  second.src = 'test.js?again=1';
  second.onload = function(){
    mark('dynamic script test.js?again=1', 'loaded');
  };
  second.onerror = function(){
    mark('dynamic script test.js?again=1', 'FAILED');
  };
  document.body.appendChild(second);

  fetch(window.location.href, {cache: 'no-store'}).then(function(response){
    mark('fetch(location.href)', 'HTTP ' + response.status);
  }).catch(function(error){
    mark('fetch(location.href)', 'BLOCKED: ' + error);
  });

  var xhr = new XMLHttpRequest();
  xhr.open('GET', window.location.href, true);
  xhr.onload = function(){
    mark('XMLHttpRequest', 'HTTP ' + xhr.status);
  };
  xhr.onerror = function(){
    mark('XMLHttpRequest', 'BLOCKED');
  };
  xhr.send();
})();
