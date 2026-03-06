var chartOptions = {
  chart: {
    height: 400,
    type: "line",
    fontFamily: "Helvetica, Arial, sans-serif",
    foreColor: "#6E729B",
    toolbar: {
      show: false,
    },
  },
  stroke: {
    curve: "smooth",
    width: 2,
  },
  yaxis: {
  labels: {
    formatter: (val) => `$${val.toLocaleString()}`,
  },
},

tooltip: {
  theme: "dark",
  y: {
    formatter: (val) => `$${val.toLocaleString()}`,
  },
},

  series: [
    {
      name: "1H",
      data: [62000, 61850, 62100, 61900, 62300, 62500, 62700, 62900, 63050, 63200, 63150, 63300, 63400],
    },
    {
      name: "24H",
      data: [61500, 61800, 62000, 62250, 62400, 62600, 62800, 62950, 63100, 63250, 63400, 63500, 63600],
    },
    {
      name: "7D",
      data: [61000, 61200, 61550, 61800, 62000, 62350, 62500, 62750, 62900, 63100, 63250, 63400, 63550],
    },
  ],
  
  title: {
    align: "left",
    offsetY: 25,
    offsetX: 5,
    style: {
      fontSize: "14px",
      fontWeight: "bold",
      color: "#9c0d0b",
    },
  },
  markers: {
    size: 5,
    strokeWidth: 0,
    hover: {
      size: 9,
    },
  },
  grid: {
    show: false,
    padding: {
      bottom: 0,
    },
  },
  labels: [
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '12', '13',
  ],
  xaxis: {
    tooltip: {
        enabled: false,
    },
  },
legend: {
    position: 'top',
    horizontalAlign: 'right',
    offsetY: -10,
    label: {
     colors: '#9c0d0z',   
    },
},


};
var lineChart = new ApexCharts(document.querySelector('#line-chart'), chartOptions);

lineChart.render()