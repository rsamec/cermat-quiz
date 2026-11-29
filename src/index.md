---
toc: true
style: /assets/css/main.css
---
<div class="hero">
  <h1>Banka úloh</h1>
  <h2>Databanka úloh a postupů řešení</h2>
  <a href="/blog/2026-february/">Novinky</a>

  <video src="./assets/databanka.mp4" autoplay playsinline muted controls style="width: 100%;"></video>
</a>
</div>

```js
import { quizes } from './utils/quiz-utils.js';
import { formatShortCode,formatShortCodeAlt, formatSubject, formatPeriod, parseCode, baseMediaPublic, formatNumber,groupBySchoolYear } from './utils/quiz-string-utils.js';

const mathMetricsData = await FileAttachment("./cermat/math-metrics.json").json();
const mathMetricsFlatData = mathMetricsData.flatMap(d => {
  const category = parseCode(d.key).period
  return [
  { key: d.key, type: "Výrazy a rovnice", value: d.expression?.count ?? 0, category},
  { key: d.key, type: "Konstrukční úlohy", value: d.geometry?.count ?? 0, category},
  { key: d.key, type: "Slovní úlohy", value: d.wordProblem?.count ?? 0, category },
]}
);

const mathMetricsCount = mathMetricsData.reduce((out,d) => {
  out.wordProblem.count+= d.wordProblem?.count ?? 0
  out.wordProblem.steps+= d.wordProblem?.steps ?? 0
  out.geometry.count+= d.geometry?.count ?? 0
  out.geometry.steps+= d.geometry?.steps ?? 0
  out.expression.count+= d.expression?.count ?? 0
  out.expression.steps+= d.expression?.steps ?? 0
  return out;
},{wordProblem:{count: 0, steps:0}, geometry:{count:0, steps:0}, expression:{count:0, steps:0}});

const metricsCtEduData = await FileAttachment("./ctedu/math-metrics.json").json();
const metricsFlatCtEduData = metricsCtEduData.flatMap(d => {
  return [
  { key: d.key, type: "Slovní úlohy", value: d.wordProblem?.count ?? 0},
]}
);

const metricsCtEduCount = metricsCtEduData.reduce((out,d) => {
  out.wordProblem.count+= d.wordProblem?.count ?? 0
  out.wordProblem.steps+= d.wordProblem?.steps ?? 0
  out.questions.count+= d.questions?.count ?? 0  
  return out;
},{wordProblem:{count: 0, steps:0}, questions: {count: 0}});


const cermatFolders = await FileAttachment("./cermat/folders.json").json();
const parsedCermatFolders = Object.entries(Object.groupBy(cermatFolders.map(d => parseCode(d)), d => d.subject)).map(([subject, codes]) => {
  const periods = Object.groupBy(codes, d => d.period);
  const tasks = Object.entries(periods).reduce((out, [period, codes]) => {
    const tasksRate = quizes.find(q => q.period == period && q.subject == subject).tasksRate;
    out+= tasksRate * codes.length;
    return out;
  }, 0);
  return [subject, {total: codes.length, tasks, periods: Object.keys(periods)}]
});

const ctEduFolders = await FileAttachment("./ctedu/folders.json").json();
const parsedCtEduFolders = Object.entries(groupBySchoolYear(ctEduFolders)).map(([year, codes]) => {
  const tasks = metricsCtEduData.reduce((out,d) => {
    if (codes.includes(d.key)){
      out += d.questions?.count ?? 0
    }
    return out;
  },0)
  return [year, {total: codes.length, tasks, periods: []}]
});


function plotCermatWaffle(rawData){
    const data = rawData.map((d) => ({code:d.key,period: parseCode(d.key).period,...d}));
  const tasksPerPeriod = quizes.filter(d => d.subject == "math")
    .reduce((out,d) => {
      out[d.period] = d.tasksRate;
      return out;
    },{})

  
  const groupedData = [...d3.rollup(data, v => ({totalPoints:d3.sum(v, d => d.value), maxTasks: v.map(d => d.code).filter((value, index, array) => array.indexOf(value) === index).length}), d => d.period)].map(([period,value]) => ({...value, maxTotalPoints: value.maxTasks * tasksPerPeriod[period], period})).sort((f,s) => f.maxTotalPoints - s.maxTotalPoints);
  return plotWaffle(groupedData)
}
function plotWaffle(groupedData) {
  return Plot.plot({
    grid: true,
    axis: null,
    label: null,
    width,
    height: 260,
    marginTop: 50,
    marginBottom: 70,
    marks: [
      Plot.axisFx({
        lineWidth: 10,
        anchor: "bottom",
        dy: 30,
        fontSize: 16,
        text: (d) => formatPeriod(d),
      }),
      Plot.waffleY(groupedData, { y: "maxTotalPoints", fx:"period", fillOpacity: 0.4, rx: "100%" }),
      Plot.waffleY(groupedData, {
        fx: "period",
        y: "totalPoints",
        rx: "100%",
        fill: "orange",
        sort: { fx: "y", reverse: true }
      }),
      Plot.text(groupedData, {
        fx: "period",
        text: (d) =>
          (d.totalPoints / d.maxTotalPoints).toLocaleString("en-US", {
            style: "percent"
          }),
        frameAnchor: "bottom",
        lineAnchor: "top",
        dy: 6,
        fill: "orange",
        fontSize: 30,
        fontWeight: "bold"
      }),
      Plot.text(groupedData, {
        fx: "period",
        text: (d) => `${d.totalPoints}`,
        frameAnchor: "top",
        lineAnchor: "bottom",
        dy: -25,
        fill: "orange",
        fontSize: 30,
        fontWeight: "bold"
      }),
      Plot.text(groupedData, {
        fx: "period",
        text: (d) => `(${d.maxTotalPoints})`,
        frameAnchor: "top",
        lineAnchor: "bottom",
        dy: -5,
        fontSize: 16,
        fontWeight: "bold"
      }),
      
    ]
  })
}

```
## Cermat úlohy

### Zadání úloh

<div class="grid grid-cols-4" style="grid-auto-rows: auto;">
 ${parsedCermatFolders.map(([subject, data]) => html`<div class="card">
    <h2><strong>${formatSubject(subject)}</strong></h2>
    <div class="v-stack v-stack--s">
      <div class="h-stack h-stack--l">
        <div>
          <span class="big">${data.tasks}</span>
          <span>úloh</span>
        </div>
        <div>
          <span class="big">${data.total}</span>
          <span>testů</span>
        </div>
      </div>
      <div class="h-stack h-stack--m h-stack--wrap">
      ${data.periods.map(period => html`<a class="h-stack h-stack--xs" href="./cermat/picker-${subject}-${period}">${formatPeriod(period)}<span><span></a>
        `)}
      </div>
    </div>
  </div>`)}
</div>

Balíček **všech zadání úloh** ve formátu markdown členěno dle **granularity** až na úroveň
<ul>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/cermat/questions.zip" ><i class="fa fa-brands fa-markdown"></i><span>jednotlivých testů</span></a>
</li>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/cermat/question.zip" ><i class="fa fa-brands fa-markdown"></i><span>jednotlivých úloh</span></a>
</li>
</ul>

### Řešení úloh

<div class="tip" label="Matematika je strukturální">
  Jakmile přestanete slovní úlohy vnímat jako příběhy a začnete je číst jako schémata, přestanete hádat, jakou operaci použít, a začnete systematicky odvozovat řešení. 
</div>

<div class="grid grid-cols-4" style="grid-auto-rows: auto;">
  <div class="card">
    <h2><strong>Vyřešené slovní úlohy</strong></h2>
    <div class="v-stack v-stack--s">
      <div class="h-stack h-stack--l">
        <div>
          <span class="big">${mathMetricsCount.wordProblem.count}</span>
          <span>úloh</span>
        </div>
        <div>
          <span class="big">${formatNumber(mathMetricsCount.wordProblem.steps)}</span>
          <span>kroků řešení</span>
        </div>
      </div>
      <a class="h-stack h-stack--xs" href="./word-problems-summary">Slovní úlohy<span><span></a>
    </div>
  </div>
  <div class="card">
    <h2><strong>Vyřešené konstrukční úlohy</strong></h2>
    <div class="v-stack v-stack--s">
      <div class="h-stack h-stack--l">
        <div>
          <span class="big">${mathMetricsCount.geometry.count}</span>
          <span>úloh</span>
        </div>
        <div>
          <span class="big">${formatNumber(mathMetricsCount.geometry.steps)}</span>
          <span>kroků řešení</span>
        </div>
      </div>
      <a class="h-stack h-stack--xs" href="./math">Konstrukční úlohy<span><span></a>
    </div>
  </div>
  <div class="card">
    <h2><strong>Vyřešené výrazy a rovnice</strong></h2>
    <div class="v-stack v-stack--s">
    <div class="h-stack h-stack--l">
        <div>
          <span class="big">${mathMetricsCount.expression.count}</span>
          <span>úloh</span>
        </div>
        <div>
          <span class="big">${formatNumber(mathMetricsCount.expression.steps)}</span>
          <span>kroků řešení</span>
        </div>
      </div>
      <a class="h-stack h-stack--xs" href="./math">Výrazy a rovnice<span><span></a>
    </div>
  </div>

</div>

Balíček **úloh s postupy řešení** ve formátu markdown (generováno heslovitě) s členěním dle **granularity** až na úroveň
<ul>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/cermat/word-problems.zip"><i class="fa fa-brands fa-markdown"></i><span>jednotlivých testů</span></a>
</li>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/cermat/word-problem.zip"><i class="fa fa-brands fa-markdown"></i><span>jednotlivých úloh</span></a>
</li>
</ul>

### Aktuální stav vyřešených úloh ze všech úloh z matematiky.

${
  plotCermatWaffle(mathMetricsFlatData)
}

<details>
<summary>Přehled za jednotlivé testy</summary>
${
  Plot.plot({
  marginLeft: 120,
  grid:true,
  color: { legend: true },
  x:{
    label:'Úlohy'    
  },
  y:{
    label: null,
    tickFormat: d => formatShortCodeAlt(d)
  },
  marks: [
    Plot.waffleX(
      mathMetricsFlatData,
      Plot.groupY(
        { x: "sum" },
        {
          fill: "type",
          y: "key",
          x: "value",
        }
      )
    )
  ]
})
}
</details>

---

## ČT EDU úlohy

### Zadání úloh

<div class="grid grid-cols-4" style="grid-auto-rows: auto;">
 ${parsedCtEduFolders.map(([year, data]) => html`<div class="card">
    <h2><strong>${year}</strong></h2>
    <div class="v-stack v-stack--s">
      <div class="h-stack h-stack--l">
        <div>
          <span class="big">${data.tasks}</span>
          <span>úloh</span>
        </div>
        <div>
          <span class="big">${data.total}</span>
          <span>testů</span>
        </div>
      </div>
      <div class="h-stack h-stack--m h-stack--wrap">
        <a class="h-stack h-stack--xs" href="./ctedu/picker">čtyřleté<span><span></a>      
      </div>
    </div>
  </div>`)}
</div>

Balíček **všech zadání úloh** ve formátu markdown členěno dle **granularity** až na úroveň
<ul>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/ctedu/questions.zip" ><i class="fa fa-brands fa-markdown"></i><span>jednotlivých testů</span></a>
</li>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/ctedu/question.zip" ><i class="fa fa-brands fa-markdown"></i><span>jednotlivých úloh</span></a>
</li>
</ul>

### Řešení úloh

<div class="grid grid-cols-4" style="grid-auto-rows: auto;">
  <div class="card">
    <h2><strong>Vyřešené slovní úlohy</strong></h2>
    <div class="v-stack v-stack--s">
      <div class="h-stack h-stack--l">
        <div>
          <span class="big">${metricsCtEduCount.wordProblem.count}</span>
          <span>úloh</span>
        </div>
        <div>
          <span class="big">${formatNumber(metricsCtEduCount.wordProblem.steps)}</span>
          <span>kroků řešení</span>
        </div>
      </div>
      <a class="h-stack h-stack--xs" href="./word-problems-summary">Slovní úlohy<span><span></a>
    </div>
  </div>
</div>

Balíček **úloh s postupy řešení** ve formátu markdown (generováno heslovitě) s členěním dle **granularity** až na úroveň
<ul>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/cermat/word-problems.zip"><i class="fa fa-brands fa-markdown"></i><span>jednotlivých testů</span></a>
</li>
<li><a download class="h-stack h-stack--s  h-stack-items--center" href="/cermat/word-problem.zip"><i class="fa fa-brands fa-markdown"></i><span>jednotlivých úloh</span></a>
</li>
</ul>

### Aktuální stav vyřešených úloh ze všech úloh.

${
  plotWaffle([{totalPoints: metricsCtEduCount.wordProblem.count, maxTotalPoints: metricsCtEduCount.questions.count, period: '4'}])
}

<details>
<summary>Přehled za jednotlivé testy</summary>
${
  Plot.plot({
  marginLeft: 120,
  grid:true,
  color: { legend: true },
  x:{
    label:'Úlohy'    
  },
  y:{
    label: null,
    tickFormat: d => d
  },
  marks: [
    Plot.waffleX(
      metricsFlatCtEduData,
      Plot.groupY(
        { x: "sum" },
        {
          fill: "type",
          y: "key",
          x: "value",
        }
      )
    )
  ]
})
}
</details>

---

## O projektu

Jde o **neziskový produkt**, kde hlavním **smyslem** je **zdarma** poskytnout [strukturovaná data](/inputs) pro tvorbu vlastních výukových materiálů (video, audia, pracovní listy, kvízů, kartiček, html stránek, vlastních aplikací,...). 

<div class="tip" label="Tvorba výukových materiálu">
    
  Nejjednodušší způsob jak vytvořit **vyukové materiály na míru** na pár kliků je stáhnout **balíčky zadání a řešení úloh** ve formátu markdown <a href="/#cermat-ulohy"><i class="fa fa-brands fa-markdown"></i> zde<a> a použít v AI nástrojích, např. nahrát do aplikace <a href="https://notebooklm.google.com/" target="_blank">Gemini Notebook</a>.

  Případně prozkoumejte další možnosti integrace <a href="/embedding">více informací</a>.
</div>

## Co nabízíme

<div class="grid grid-cols-4" style="grid-auto-rows: auto;"> 
  <div class="card grow">
    <h1><strong>Strukturovná data</strong></h1>
    <div class="v-stack v-stack--m">
      <span>Databanka úloh výchází z oficiálních cermat úloh. Strukturovaná data zadání a řešení.</span>
      <a href="/inputs">Více informací</a>
    </div>
  </div>
  <div class="card grow">
    <h1><strong>Tisk</strong></h1>
     <div class="v-stack v-stack--m">
      <span>Tužka a papír pomáhá přemýšlení, učení a zapamatování. Psaní rukou není rozhodně jen pro milovníky historie. Podrhávejte, používejte zvýrazňovače, rýsujte a počítejte na papír. Papír nebo technologie?</span>
      <a href="/print">Více informací</a>
    </div>
  </div>
  <div class="card grow">
    <h1><strong>Rozbory úloh, vizualizace, videa</strong></h1>
     <div class="v-stack v-stack--m">
      <span>Rozbory řešení na úroveň jednotlivých kroků, strukturované myšlení pomocí dedukčních stromů. Jeden obrázek vydá za tisíc slov. Dobrá vizualizace usnadňuje pochopení úlohy.</span>
      <a href="/math-deduction">Více informací</a>
    </div>
  </div> 
  <div class="card grow">
    <h1><strong>Integrace</strong></h1>
    <div class="v-stack v-stack--m">
      <span>Možnost vložit do vlastních školních stránek. Vytvořit si vlastní grafickou podobu testu. Stavět vlastní aplikace.</span>
      <a href="/embedding">Více informací</a>
    </div>
  </div>
  <!-- <div class="card grow">
    <h1><strong>AI a automatizace</strong></h1>
     <div class="v-stack v-stack--m">
      <span>AI jako nástroj né jako řešení. V případě nouze použij ChatGTP tlačítko. Automatické řešení úloh pomocí AI.</span>
      <a href="/ai">Více informací</a>
    </div>
  </div> 
  <div class="card grow">
    <h1><strong>Vlastní sestavení testu</strong></h1>
     <div class="v-stack v-stack--m">
      <span>Naklikej si vlastní porci úloh. Výsledek si vytiskni nebo využij na online trénování.</span>
      <a href="/builder">Více informací</a>
    </div>
  </div> -->
</div>


## Další kroky

Zde je několik nápadů, co byste mohli vyzkoušet…

<div class="grid grid-cols-4">
  <div class="card">
    Podívat se na oficiální cermat úlohy <a href="https://prijimacky.cermat.cz/">příjmačky</a> a <a href="https://maturita.cermat.cz/">maturita</a>.
  </div>
  <div class="card">
    Trénovací PWA aplikace <a href="https://www.eforms.cz/">eforms</a> s podporou práce offline. Případně oficiální trénovací aplikace <a href="https://tau.cermat.cz/">TAU</a>.
  </div>
  <div class="card">
    Jak dopadla AI při řešení testů? Podívejte se na <a href="./ai">výsledky </a> všech úloh z databanky.
  </div>
  <div class="card">
     Mrkněte na <a href="https://github.com/rsamec/cermat-quiz">zdrojové kódy</a> k aplikaci. Databanka úloh výchází z oficiálních cermat úloh. Použité <a href="./inputs">formáty dat</a> k testovým úlohám.
  </div> 
</div>

<style>

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-family: var(--sans-serif);
  margin: 4rem 0 8rem;
  text-wrap: balance;
  text-align: center;
}

.hero h1 {
  margin: 1rem 0;
  padding: 1rem 0;
  max-width: none;
  font-size: 14vw;
  font-weight: 900;
  line-height: 1;
  background: linear-gradient(30deg, var(--theme-foreground-focus), currentColor);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.hero h2 {
  margin: 0;
  max-width: 34em;
  font-size: 20px;
  font-style: initial;
  font-weight: 500;
  line-height: 1.5;
  color: var(--theme-foreground-muted);
}

@media (min-width: 640px) {
  .hero h1 {
    font-size: 90px;
  }
}

</style>


