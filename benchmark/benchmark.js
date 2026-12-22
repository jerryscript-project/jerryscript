///////////////////////////////////////////
// helper functions
///////////////////////////////////////////

Array.prototype.clone = function() {
  return this.slice(0);
};

Array.prototype.sum = function() {
  return this.reduce(function(a, b) { return a + b; });
};

Array.prototype.max = function() {
  return this.reduce(function(a, b) { return Math.max(a, b); });
};

Date.prototype.toFormattedString = function() {
  var yyyy = this.getFullYear().toString();
  var mm = (this.getMonth() + 1).toString();
  var dd = this.getDate().toString();
  mm = mm[1] ? mm : '0' + mm;
  dd = dd[1] ? dd : '0' + dd;
  return yyyy + '-' + mm + '-' + dd;
};

Object.values = function(obj) {
  return Object.keys(obj).map(function(key) { return obj[key]; });
};

Object.sum = function(obj) {
  return Object.values(obj).sum();
};

Object.maxKey = function(obj) {
  var key, val = -Infinity;
  for (var p in obj) {
    if (val < obj[p]) {
      key = p;
      val = obj[p];
    }
  }
  return key;
};

function wrapTooltip(content) {
  return '<div style="padding: 0.5em; font-family: consolas; line-height: 1.5em;">' + content + '</div>';
}

function wrapHyperlink(address, text) {
  return '<a href="' + address + '" target="_blank">' + text + '</a>'
}

///////////////////////////////////////////
// main module
///////////////////////////////////////////

var isSum = true;

var benchmarks = ['sunspider-1.0.2', 'ubench'];
var measureTypes = ['memory', 'performance'];
var measureUnits = {'memory': 'kb', 'performance': 's'};
var engines = ['jerryscript', 'jerryscript-snapshot', 'jerryscript_cbc', 'duktape'];
var link_main = {
  'jerryscript':     'http://www.jerryscript.net',
  'jerryscript_cbc': 'http://www.jerryscript.net',
  'duktape':         'http://duktape.org'
};
var link_code = {
  'jerryscript':     'https://github.com/Samsung/jerryscript/commit/',
  'jerryscript_cbc': 'https://github.com/Samsung/jerryscript/commit/',
  'duktape':         'https://github.com/svaarala/duktape/commit/'
};
var beginDate = new Date('2015-07-11');

var benchmarkData = {};

// bounded request batch: the amount of work no longer grows without limit
// as the browser clock advances, and charts render as data arrives.
var MAX_REQUESTS = 400;        // hard cap on total requests per view
var MAX_CONCURRENT = 8;        // cap on requests in flight
var MAX_MISSES = 30;           // stop early after this many consecutive missing dates
var REQUEST_TIMEOUT = 10000;   // per-request deadline in ms
var BATCH_DEADLINE = 30000;    // overall deadline for the whole batch in ms

google.load('visualization', '1', {packages: ['corechart', 'line']});
google.setOnLoadCallback(main);

function scheduleDraw() {
  if (scheduleDraw.timer) {
    clearTimeout(scheduleDraw.timer);
  }
  scheduleDraw.timer = setTimeout(drawCharts, 250);
}

function reportPartial() {
  var status = document.getElementById('status');
  if (!status) {
    status = document.createElement('p');
    status.id = 'status';
    status.style.fontWeight = 'bold';
    status.style.color = 'blue';
    document.body.insertBefore(status, document.body.firstChild);
  }
  status.textContent = 'partial results: some benchmark data did not arrive in time';
}

function main() {
  // get params
  var data_src = getParameterByName('src') || 'data';
  var show = getParameterByName('show') || 'sum';

  isSum = show === 'sum';

  // build the bounded list of dates to fetch
  var today = new Date();
  var dates = [];
  for (var d = beginDate; d <= today && dates.length < MAX_REQUESTS; d.setDate(d.getDate() + 1)) {
    dates.push((new Date(d)).toFormattedString());
  }

  var state = { nextDate: 0, active: 0, misses: 0, finished: false };
  var batchRequests = [];

  function finish(partial) {
    if (state.finished) {
      return;
    }
    state.finished = true;
    clearTimeout(batchDeadline);
    batchRequests.forEach(function(request) { request.abort(); });
    if (partial) {
      reportPartial();
    }
    drawCharts();
  }

  var batchDeadline = setTimeout(function() {
    finish(true);
  }, BATCH_DEADLINE);

  function pump() {
    while (!state.finished && state.active < MAX_CONCURRENT && state.nextDate < dates.length) {
      fetchDate(dates[state.nextDate++]);
    }
    if (!state.finished && state.active === 0 && state.nextDate >= dates.length) {
      finish(false);
    }
  }

  function fetchDate(curDate) {
    state.active++;
    var request = $.ajax({
      _date: curDate,
      url: data_src + '/' + curDate + '.json',
      dataType: 'json',
      timeout: REQUEST_TIMEOUT,
      success: function(data) {
        state.misses = 0;
        benchmarkData[this._date] = data;
        scheduleDraw();
      },
      error: function(request, status, error) {
        state.misses++;
      },
      complete: function() {
        // count each request exactly once, even if abort re-fires complete
        if (request.handled) {
          return;
        }
        request.handled = true;
        state.active--;
        if (state.misses >= MAX_MISSES) {
          // the dataset ends here; remaining missing dates are skipped
          finish(false);
          return;
        }
        pump();
      }
    });
    batchRequests.push(request);
  }

  pump();
}

function drawCharts() {
  benchmarks.forEach(function(benchmark) {
  measureTypes.forEach(function(measureType) {
    // transform data for internal use
    var transData = {}, transInfo = {};
    $.each(benchmarkData, function(date, element) {
      transData[date] = [];
      transInfo[date] = element['info'];
      engines.forEach(function(engine, index) {
        var sum = undefined;   // default value
        var max = undefined;   // default value
        var maxTest = '';      // default value
        var numTests = 0;
        var benchmark_obj = element[benchmark];
        var metric_obj = benchmark_obj ? benchmark_obj[measureType] : undefined;
        if (metric_obj) {
          var record = metric_obj[engine];
          if (record && Object.keys(record).length > 0) {
            sum = Object.sum(record);
            maxTest = Object.maxKey(record);
            max = record[maxTest];
            numTests = Object.values(record).length;
          }
        }
        transData[date][index] = {
          tests: numTests,
          sum: sum,
          max: max,
          maxTest: maxTest,
          score: isSum ? sum : max
        };
      });
    });

    // transform data for google charts
    var data = new google.visualization.DataTable();
    data.addColumn('date', 'Date');
    engines.forEach(function(engine) {
      data.addColumn('number', engine);
      data.addColumn({type: 'string', role: 'tooltip', 'p': {'html': true}});
    });
    var arrayData = Object.keys(transData).sort().map(function(date) {
      // data
      var row = Object.values(transData[date]);
      // tooltip
      var tooltips = row.clone().map(function(value, index) {
        var engine = engines[index];
        var engine_pure = engine.split('-')[0];
        var info = transInfo[date] ? transInfo[date][engine_pure] : undefined;
        var score = value.score ? value.score.toFixed(2) + measureUnits[measureType] : '';
        var tests = value.tests || 0;
        var max_test = value.maxTest || '';

        var info_text = '';
        if (info && info.version)
          info_text = wrapHyperlink(link_code[engine_pure] + info.version, info.version);
        var engine_text = wrapHyperlink(link_main[engine_pure], engine);
        var score_text = score;
        if (isSum) {
          score_text += ' (' + tests + ' subtests)';
        }
        else {
          score_text += ' (' + max_test + ')';
        }
        score_text += ' ' + wrapHyperlink('details.html?' + $.param({date: date, engine: engine, benchmark:benchmark}), 'details');

        var textData = [
            ['source&nbsp; ', engine_text],
            ['version ', info_text],
            ['date&nbsp;&nbsp;&nbsp; ', date],
            ['score&nbsp;&nbsp; ', score_text]];

        return wrapTooltip(textData.map(function(v) { return v.join(': '); }).join('<br />'));
      });

      // zip data and tooltips
      // so the array will be like [data, tooltip, data, tooltip, ...]
      row = row.map(function (v, i) {
        return [v.score, tooltips[i]];
      }).reduce(function(a, b) {
        return a.concat(b)
      });
      return [new Date(date)].concat(row);
    });
    data.addRows(arrayData);

    // chart options
    var options = {
      title: measureType,
      titleTextStyle: {
        fontSize: 20,
        bold: true
      },
      legend: { position: 'bottom', alignment: 'vertical' },
      backgroundColor: '#f8f8f8',
      hAxis: {
        title: 'Date',
        textStyle: {
          fontSize: 12,
          bold: false
        },
        titleTextStyle: {
          fontSize: 16,
          bold: true
        },
        format: 'yyyy-MM-dd'
      },
      vAxis: {
        minValue: 0,
        title: measureType + ' (' + measureUnits[measureType] + ')',
        textStyle: {
          fontSize: 12,
          bold: false
        },
        titleTextStyle: {
          fontSize: 16,
          bold: true
        }
      },
      tooltip: {
        isHtml: true,
        trigger: 'both'
      }
    };

    // draw chart
    var divObj = document.getElementById(
        ['chart', benchmark, measureType].join('_'));
    if (divObj) {
      var chart = new google.visualization.LineChart(divObj);
      chart.draw(data, options);
    }
  });
  });
}
